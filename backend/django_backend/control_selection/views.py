import logging
import os

import requests
from django.contrib.auth.models import User
from rest_framework import status
from rest_framework.decorators import api_view, authentication_classes
from rest_framework.response import Response

from .models import MatchingTemplate

logger = logging.getLogger(__name__)

# R backend endpoint; docker-compose sets R_BACKEND_URL=http://r-backend:3420
ip_address = os.environ.get("R_BACKEND_URL", "http://127.0.0.1:3420").removeprefix("http://")

# (connect, read) timeout so a hanging R backend surfaces as upstream.unavailable instead
# of an endless Django request; the read budget matches nginx's proxy_read_timeout.
R_REQUEST_TIMEOUT = (10, 300)

# Views that only forward to the R backend are public (@authentication_classes([])) so a stale/unknown token cannot turn them into 401s.

# ---------------------------------------------------------------------------
# Stable message-contract helpers: success responses keep their existing data
# shapes and gain a stable `code` where prose used to be; errors are
# `{"code": "area.reason", "params": {...}}` with params omitted when empty.
# Parameters are limited to fixed vocabulary names — never raw values, dataset
# contents or backend diagnostics (those are logged server-side only).
# ---------------------------------------------------------------------------


def error_response(code, http_status, params=None):
    body = {'code': code}
    if params:
        body['params'] = params
    return Response(body, status=http_status)


# Legacy German query/body keys. Requests carrying them are rejected with a
# privacy-safe warning listing the offending key names — no conversion, no
# fallback, no redirect.
LEGACY_MATCHING_QUERY_KEYS = (
    'groupindicator',
    'controllvariables',
    'mmethod',
    'mdistance',
    'mreplace',
    'mratio',
    'mcaliper',
    'mcalipervariables',
)

LEGACY_TEMPLATE_BODY_KEYS = (
    'groupindicator',
    'controllvariables',
    'mmethod',
    'mdistance',
    'mscoremethod',
    'mreplace',
    'mratio',
    'mcaliper',
    'mcalipervariables',
    'dataset_json',
)

# Domain query keys forwarded to the R backend; the R adapter derives MatchIt's
# method and glm/mahalanobis distance from these (no distance metric on the wire).
MATCHING_QUERY_KEYS = (
    'group_indicator',
    'matching_method',
    'algorithm',
    'covariates',
    'matching_variables',
    'replace',
    'ratio',
    'caliper',
    'matching_tolerances',
)

MATCHING_METHOD_CODES = {'propensity_score', 'variable_matching'}
SCORE_METHOD_CODES = {'logistic_regression', 'machine_learning'}
ALGORITHM_CODES = {'nearest', 'optimal'}


def reject_legacy_query_keys(request):
    present = [key for key in LEGACY_MATCHING_QUERY_KEYS if key in request.query_params]
    if present:
        return error_response('matching.invalid_input', status.HTTP_400_BAD_REQUEST, {'keys': present})
    return None


def forward_query_params(request, keys):
    """Collect the whitelisted non-empty query parameters for the R backend."""
    params = {}
    for key in keys:
        value = request.query_params.get(key)
        if value not in (None, ''):
            params[key] = value
    return params


def call_r_backend(endpoint, body, params):
    """POST to the R backend and classify its response into the message contract.

    R validation/unsatisfiable requests (400/422) map to ``matching.invalid_input``,
    unavailability (connection errors, timeouts, 502/503) to ``upstream.unavailable``,
    and unexpected R failures or malformed bodies to ``matching.failed`` with 502.
    Raw R diagnostics are only ever written to the server log, never to the client.
    """
    base_url = "http://" + ip_address + endpoint
    try:
        r_response = requests.post(
            base_url,
            json=body,
            params=params,
            timeout=R_REQUEST_TIMEOUT,
            proxies={'http': '', 'https': ''},
        )
    except requests.exceptions.ConnectionError:
        logger.warning('R backend %s is unreachable.', endpoint)
        return error_response('upstream.unavailable', status.HTTP_502_BAD_GATEWAY)
    except requests.exceptions.Timeout:
        logger.warning('R backend %s timed out.', endpoint)
        return error_response('upstream.unavailable', status.HTTP_503_SERVICE_UNAVAILABLE)

    if r_response.status_code in (400, 422):
        logger.info(
            'R backend %s rejected the request with %s: %.2000s',
            endpoint, r_response.status_code, r_response.text,
        )
        return error_response('matching.invalid_input', r_response.status_code)
    if r_response.status_code in (502, 503):
        logger.error(
            'R backend %s is unavailable (%s): %.2000s',
            endpoint, r_response.status_code, r_response.text,
        )
        return error_response('upstream.unavailable', r_response.status_code)
    if not 200 <= r_response.status_code < 300:
        logger.error(
            'R backend %s failed unexpectedly (%s): %.2000s',
            endpoint, r_response.status_code, r_response.text,
        )
        return error_response('matching.failed', status.HTTP_502_BAD_GATEWAY)

    try:
        data = r_response.json()
    except ValueError:
        logger.error(
            'R backend %s returned a malformed body (%s): %.2000s',
            endpoint, r_response.status_code, r_response.text,
        )
        return error_response('matching.failed', status.HTTP_502_BAD_GATEWAY)

    # Success responses pass through unchanged (bare lists/datasets keep their shape).
    return Response(data)


@api_view(['POST'])
@authentication_classes([])
def boolean_columns(request):
    return call_r_backend('/boolean_columns', request.data, {})


@api_view(['POST'])
@authentication_classes([])
def numeric_columns(request):
    return call_r_backend('/numeric_columns', request.data, {})


@api_view(['POST'])
@authentication_classes([])
def summary(request):
    legacy_rejection = reject_legacy_query_keys(request)
    if legacy_rejection is not None:
        return legacy_rejection
    params = forward_query_params(request, MATCHING_QUERY_KEYS + ('balance_threshold',))
    return call_r_backend('/summary', request.data, params)


@api_view(['POST'])
@authentication_classes([])
def result_data(request):
    legacy_rejection = reject_legacy_query_keys(request)
    if legacy_rejection is not None:
        return legacy_rejection
    params = forward_query_params(request, MATCHING_QUERY_KEYS)
    return call_r_backend('/result_data', request.data, params)


# ---------------------------------------------------------------------------
# Matching templates (saved matching configurations)
# ---------------------------------------------------------------------------


def validate_template_payload(data):
    """Validate a save payload against the English contract.

    Returns ``(fields, None)`` with cleaned model fields, or ``(None, params)``
    where ``params`` names the offending fixed-vocabulary keys only. Old German
    body keys and invalid types/codes are rejected — never converted.
    """
    legacy = [key for key in LEGACY_TEMPLATE_BODY_KEYS if key in data]
    if legacy:
        return None, {'keys': legacy}

    errors = {}

    def string_or_none(key):
        value = data.get(key)
        if value is None:
            return None
        if not isinstance(value, str):
            errors[key] = 'expected a string or null'
            return None
        return value

    def name_list_or_none(key):
        value = data.get(key)
        if value is None:
            return None
        if not isinstance(value, list) or not all(isinstance(item, str) for item in value):
            errors[key] = 'expected a list of strings or null'
            return None
        return value

    def code_or_none(key, allowed):
        value = data.get(key)
        if value is None:
            return None
        if value not in allowed:
            errors[key] = 'unknown code'
            return None
        return value

    def boolean_or_none(key):
        value = data.get(key)
        if value is None:
            return None
        if not isinstance(value, bool):
            errors[key] = 'expected a boolean or null'
            return None
        return value

    def integer_or_none(key):
        value = data.get(key)
        if value is None:
            return None
        if isinstance(value, bool) or not isinstance(value, int):
            errors[key] = 'expected an integer or null'
            return None
        return value

    def number_or_none(key):
        value = data.get(key)
        if value is None:
            return None
        if isinstance(value, bool) or not isinstance(value, (int, float)):
            errors[key] = 'expected a number or null'
            return None
        return value

    def tolerances_or_none(key):
        value = data.get(key)
        if value is None:
            return None
        if not isinstance(value, dict) or not all(
            isinstance(name, str) and name
            and isinstance(tolerance, (int, float)) and not isinstance(tolerance, bool)
            for name, tolerance in value.items()
        ):
            errors[key] = 'expected unique column names mapping to numeric tolerances or null'
            return None
        return value

    fields = {
        'group_indicator': string_or_none('group_indicator'),
        'covariates': name_list_or_none('covariates'),
        'matching_variables': name_list_or_none('matching_variables'),
        'matching_method': code_or_none('matching_method', MATCHING_METHOD_CODES),
        'score_method': code_or_none('score_method', SCORE_METHOD_CODES),
        'algorithm': code_or_none('algorithm', ALGORITHM_CODES),
        'replace': boolean_or_none('replace'),
        'ratio': integer_or_none('ratio'),
        'caliper': number_or_none('caliper'),
        'matching_tolerances': tolerances_or_none('matching_tolerances'),
    }

    result_dataset_json = data.get('result_dataset_json', '')
    if not isinstance(result_dataset_json, str):
        errors['result_dataset_json'] = 'expected a string'
    else:
        fields['result_dataset_json'] = result_dataset_json

    if errors:
        return None, errors
    return fields, None


def serialize_template(template, include_dataset=False):
    data = {
        'id': template.id,
        'created_at': template.created_at,
        'group_indicator': template.group_indicator,
        'covariates': template.covariates,
        'matching_variables': template.matching_variables,
        'matching_method': template.matching_method,
        'score_method': template.score_method,
        'algorithm': template.algorithm,
        'replace': template.replace,
        'ratio': template.ratio,
        'caliper': template.caliper,
        'matching_tolerances': template.matching_tolerances,
    }
    if include_dataset:
        data['result_dataset_json'] = template.result_dataset_json
    return data


@api_view(['POST', 'GET'])
def save_and_list_templates(request):
    """``POST`` creates a matching template; ``GET`` lists the visible ones."""
    if request.method == 'POST':
        return _create_template(request)
    return _list_templates(request)


def _create_template(request):
    """Create a matching template for the requesting (or explicitly named) user.

    The owner resolution keeps the pre-existing semantics — an explicit ``user_id``
    wins, else the authenticated account, else the shared anonymous account — because
    changing the anonymous-save authorization is a separate tracked issue.
    """
    try:
        data = request.data
    except Exception:
        return error_response('matching_template.invalid', status.HTTP_400_BAD_REQUEST)
    if not isinstance(data, dict):
        return error_response('matching_template.invalid', status.HTTP_400_BAD_REQUEST)

    fields, error_params = validate_template_payload(data)
    if fields is None:
        return error_response('matching_template.invalid', status.HTTP_400_BAD_REQUEST, error_params)

    user = None
    user_id = data.get('user_id')
    if user_id:
        user = User.objects.filter(id=user_id).first()

    if user is None:
        if hasattr(request, 'user') and request.user.is_authenticated:
            user = request.user
        else:
            user, created = User.objects.get_or_create(
                username='anonymous',
                defaults={'password': 'anonymous123'}
            )

    try:
        template = MatchingTemplate.objects.create(user=user, **fields)
    except Exception:
        logger.exception('Saving a matching template failed.')
        return error_response('matching_template.save_failed', status.HTTP_500_INTERNAL_SERVER_ERROR)

    return Response(
        {'code': 'matching_template.saved', 'id': template.id},
        status=status.HTTP_201_CREATED,
    )


def _templates_visible_to(request):
    """Ownership scope for list/get/delete, preserved from the pre-cutover behavior."""
    if hasattr(request, 'user') and request.user.is_authenticated:
        return MatchingTemplate.objects.filter(user=request.user)
    user_id = request.GET.get('user_id')
    if user_id:
        owner = User.objects.filter(id=user_id).first()
        if owner is None:
            return MatchingTemplate.objects.none()
        return MatchingTemplate.objects.filter(user=owner)
    return MatchingTemplate.objects.filter(user__username='anonymous')


def _list_templates(request):
    saved = _templates_visible_to(request).order_by('-created_at')
    return Response([serialize_template(template) for template in saved])


def _get_template(request, template_id):
    try:
        if hasattr(request, 'user') and request.user.is_authenticated:
            template = MatchingTemplate.objects.get(id=template_id, user=request.user)
        else:
            template = MatchingTemplate.objects.get(id=template_id)
    except MatchingTemplate.DoesNotExist:
        return error_response('matching_template.not_found', status.HTTP_404_NOT_FOUND)
    return Response(serialize_template(template, include_dataset=True))


@api_view(['GET', 'DELETE'])
def template_detail(request, template_id):
    """``GET`` returns one template with its result dataset; ``DELETE`` removes it."""
    if request.method == 'DELETE':
        return _delete_template(request, template_id)
    return _get_template(request, template_id)


def _delete_template(request, template_id):
    try:
        if hasattr(request, 'user') and request.user.is_authenticated:
            template = MatchingTemplate.objects.get(id=template_id, user=request.user)
        else:
            template = MatchingTemplate.objects.get(id=template_id)
    except MatchingTemplate.DoesNotExist:
        return error_response('matching_template.not_found', status.HTTP_404_NOT_FOUND)

    template.delete()
    return Response({'code': 'matching_template.deleted'}, status=status.HTTP_200_OK)
