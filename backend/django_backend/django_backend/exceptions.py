"""Project-wide REST backend error normalization to the ``{code, params}`` message contract.

Every REST backend error body (authentication failures, permission denials, parse
errors, …) becomes the stable shape instead of the framework's default ``{"detail": ...}`` prose.
Application views raise/return their own contract codes; this handler covers
everything that reaches the REST backend unhandled.
"""

from rest_framework import exceptions
from rest_framework.views import exception_handler


def _invalid_input_code(view):
    """Area-specific code for 400-class REST backend errors (parse/validation).

    The matching endpoints' payloads carry datasets, so their parse failures use the
    matching area code; template and auth views handle their own payload errors
    before the REST backend sees them, so this is a defensive fallback.
    """
    module = type(view).__module__ if view is not None else ''
    if 'accounts' in module:
        return 'auth.registration_failed'
    return 'matching.invalid_input'


def contract_exception_handler(exc, context):
    response = exception_handler(exc, context)
    if response is None:
        # Not an API exception: let Django's normal handling apply.
        return None

    if isinstance(exc, (exceptions.AuthenticationFailed, exceptions.NotAuthenticated)):
        code = 'auth.not_authenticated'
    elif isinstance(exc, exceptions.PermissionDenied):
        code = 'auth.access_denied'
    elif isinstance(exc, exceptions.NotFound):
        # Unknown template ids are answered by the views themselves; a REST backend NotFound
        # can only concern template lookups, and stays non-enumerating.
        code = 'matching_template.not_found'
    elif isinstance(exc, (exceptions.ParseError, exceptions.ValidationError)):
        code = _invalid_input_code(context.get('view'))
    else:
        # Includes MethodNotAllowed/Throttled/uncaught APIExceptions: no catalogued
        # code fits, so the localized unknown-code fallback applies client-side.
        code = 'internal.error'

    response.data = {'code': code}
    return response
