import logging

from django.conf import settings
from django.shortcuts import render
from django.contrib.auth.models import User
from django.contrib.auth import authenticate
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.decorators import api_view, authentication_classes, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from django.views.decorators.csrf import csrf_exempt
from django.utils.decorators import method_decorator
import json

from .language_preference import SUPPORTED_LANGUAGES, get_preference, set_preference

logger = logging.getLogger(__name__)


def contract_error(code, http_status, params=None):
    """Stable message-contract error body: ``{"code": ..., "params": {...}}``."""
    body = {'code': code}
    if params:
        body['params'] = params
    return Response(body, status=http_status)


def _request_payload(request):
    """Defensively read the JSON body; malformed bodies yield ``{}`` so the views
    answer with their own contract codes instead of the REST backend's parse-error prose."""
    try:
        data = request.data
    except Exception:
        return {}
    return data if isinstance(data, dict) else {}


def _ready_demo_credentials():
    """Return the demo credentials dict while the configured demo account verifies ready.

    Ready means: the account exists, is active, authenticates with DEMO_PASSWORD and has its
    API token. Problems are logged for operators (never with credentials) and yield ``None``;
    database and other failures propagate to the caller. Never creates, seeds, repairs or
    overwrites anything.
    """
    username = getattr(settings, 'DEMO_USERNAME', '')
    password = getattr(settings, 'DEMO_PASSWORD', '')
    if not username or not password:
        logger.warning(
            'Runtime config: DEMO_USERNAME/DEMO_PASSWORD are not both configured; '
            'demo credentials withheld.'
        )
        return None
    user = User.objects.filter(username=username).first()
    if user is None:
        logger.warning(
            'Runtime config: the configured demo account does not exist; run create_testuser '
            'and check its log output. Demo credentials withheld.'
        )
        return None
    if not user.is_active:
        logger.warning(
            'Runtime config: the configured demo account exists but is inactive; it was not '
            'modified and demo credentials are withheld.'
        )
        return None
    if not user.check_password(password):
        logger.warning(
            'Runtime config: a different user owns the configured demo account name (password '
            'mismatch); it was not overwritten and demo credentials are withheld.'
        )
        return None
    if not Token.objects.filter(user=user).exists():
        logger.warning(
            'Runtime config: the configured demo account has no API token; demo credentials withheld.'
        )
        return None
    return {'username': username, 'password': password}


@api_view(['GET'])
@authentication_classes([])
@permission_classes([AllowAny])
def runtime_config_view(request):
    """Public read-only runtime configuration for the frontend.

    Authentication is disabled entirely so the config answers for every visitor, even one
    sending a stale Authorization header. Returns ``{"demoMode": false}`` while demo mode is
    off; while on, credentials are advertised only when the account verifies ready on every
    read, and any failure logs an operator-actionable message instead of failing the request.
    Never seeds, repairs or overwrites anything.
    """
    config = {'demoMode': bool(getattr(settings, 'DEMO_MODE', False))}
    if not config['demoMode']:
        return Response(config)

    try:
        credentials = _ready_demo_credentials()
    except Exception:
        logger.exception(
            'Runtime config could not verify the demo account; demo credentials withheld.'
        )
        credentials = None
    if credentials is not None:
        config['demo'] = credentials
    return Response(config)


@api_view(['GET', 'PUT'])
@permission_classes([AllowAny])
def language_preference_view(request):
    """Authenticated read/write access to the account language preference.

    GET returns ``{"language": "de"|"en"|null}`` (null = unset); PUT stores an explicit
    ``de``/``en`` choice and returns the ``language.preference_updated`` code. Failures
    use the message contract's stable codes, which the frontend treats as non-blocking
    warnings. Missing credentials return ``auth.not_authenticated``. Storage is the
    ``accounts.Profile`` row created by this schema-only migration; REST backend error
    bodies are normalized project-wide by ``django_backend.exceptions``.
    """
    if not request.user.is_authenticated:
        return Response({'code': 'auth.not_authenticated'}, status=status.HTTP_401_UNAUTHORIZED)
    user = request.user

    if request.method == 'GET':
        try:
            preference = get_preference(user)
        except Exception:
            logger.exception('Reading the account language preference failed.')
            return Response(
                {'code': 'language.preference_read_failed'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )
        return Response({'language': preference})

    try:
        data = request.data
    except Exception:
        data = {}
    language = data.get('language') if isinstance(data, dict) else None
    if language not in SUPPORTED_LANGUAGES:
        return Response({'code': 'language.unsupported'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        set_preference(user, language)
    except Exception:
        logger.exception('Writing the account language preference failed.')
        return Response(
            {'code': 'language.preference_write_failed'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )
    return Response({'code': 'language.preference_updated', 'language': language})


@api_view(['POST'])
@permission_classes([AllowAny])
def register_view(request):
    """Registration with username and password only.

    Invalid/generic registration failures share one non-enumerating code; raw
    exception text is logged server-side, never returned.
    """
    try:
        data = _request_payload(request)
        username = data.get("username")
        password = data.get("password")

        if not username or not password:
            return contract_error('auth.registration_failed', status.HTTP_400_BAD_REQUEST)

        if User.objects.filter(username=username).exists():
            return contract_error('auth.registration_failed', status.HTTP_400_BAD_REQUEST)

        user = User.objects.create_user(
            username=username,
            password=password
        )

        token, _ = Token.objects.get_or_create(user=user)

        return Response({
            "code": "auth.registered",
            "token": token.key,
            "user": {
                "id": user.id,
                "username": user.username,
                "created_at": user.date_joined.isoformat()
            }
        }, status=status.HTTP_201_CREATED)
    except Exception:
        logger.exception('Registration failed.')
        return contract_error('internal.error', status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['POST'])
@permission_classes([AllowAny])
def login_view(request):
    """Login with username and password; failures are indistinguishable."""
    try:
        data = _request_payload(request)
        username = data.get("username")
        password = data.get("password")

        user = authenticate(username=username, password=password)

        if user is not None:
            token, _ = Token.objects.get_or_create(user=user)
            return Response({
                "code": "auth.logged_in",
                "token": token.key,
                "user": {
                    "id": user.id,
                    "username": user.username,
                    "created_at": user.date_joined.isoformat()
                }
            })
        else:
            return contract_error('auth.invalid_credentials', status.HTTP_401_UNAUTHORIZED)
    except Exception:
        logger.exception('Login failed.')
        return contract_error('internal.error', status.HTTP_500_INTERNAL_SERVER_ERROR)


# Alte Class-based Views als Backup
@method_decorator(csrf_exempt, name='dispatch')
class RegisterView(APIView):
    permission_classes = [AllowAny]  # Explizit keine Authentifizierung erforderlich

    def post(self, request):
        data = _request_payload(request)
        username = data.get("username")
        password = data.get("password")

        if not username or not password:
            return contract_error('auth.registration_failed', status.HTTP_400_BAD_REQUEST)

        if User.objects.filter(username=username).exists():
            return contract_error('auth.registration_failed', status.HTTP_400_BAD_REQUEST)

        user = User.objects.create_user(
            username=username,
            password=password
        )

        token, _ = Token.objects.get_or_create(user=user)

        return Response({
            "code": "auth.registered",
            "token": token.key,
            "user": {
                "id": user.id,
                "username": user.username,
                "created_at": user.date_joined.isoformat()
            }
        }, status=status.HTTP_201_CREATED)


@method_decorator(csrf_exempt, name='dispatch')
class LoginView(APIView):
    permission_classes = [AllowAny]  # Explizit keine Authentifizierung erforderlich

    def post(self, request):
        data = _request_payload(request)
        username = data.get("username")
        password = data.get("password")

        user = authenticate(username=username, password=password)

        if user is not None:
            token, _ = Token.objects.get_or_create(user=user)
            return Response({
                "code": "auth.logged_in",
                "token": token.key,
                "user": {
                    "id": user.id,
                    "username": user.username,
                    "created_at": user.date_joined.isoformat()
                }
            })
        else:
            return contract_error('auth.invalid_credentials', status.HTTP_401_UNAUTHORIZED)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def logout_view(request):
    """Logout by deleting the account's API token; idempotent for missing tokens."""
    try:
        token = Token.objects.get(user=request.user)
        token.delete()
    except Token.DoesNotExist:
        pass
    return Response({"code": "auth.logged_out"}, status=status.HTTP_200_OK)


