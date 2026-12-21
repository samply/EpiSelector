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
    use the message contract's stable codes; per the language-switch decision the
    frontend treats read/write failures as non-blocking warnings. Missing credentials
    return ``auth.not_authenticated``.

    TODO(contract): normalize DRF-generated 401 bodies to the ``{code, params}`` error shape
    project-wide; until then requests with an invalid token fail with DRF's generated 401 body.
    TODO(contract): the account field and its schema-only migration land with the storage
    replacement (see accounts/language_preference.py); until then storage raises
    PreferenceStorageUnavailable and both operations report the contract's failure codes.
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
    """Registrierung nur mit Username und Passwort"""
    try:
        username = request.data.get("username")
        password = request.data.get("password")

        if not username or not password:
            return Response({"error": "Username und Passwort sind erforderlich."}, status=400)

        if User.objects.filter(username=username).exists():
            return Response({"error": "Benutzername existiert bereits."}, status=400)

        user = User.objects.create_user(
            username=username, 
            password=password
        )
        
        token, _ = Token.objects.get_or_create(user=user)
        
        return Response({
            "message": "Benutzer erfolgreich registriert.",
            "token": token.key,
            "user": {
                "id": user.id,
                "username": user.username,
                "created_at": user.date_joined.isoformat()
            }
        }, status=201)
    except Exception as e:
        return Response({"error": f"Registrierung fehlgeschlagen: {str(e)}"}, status=500)


@api_view(['POST'])
@permission_classes([AllowAny])
def login_view(request):
    """Login nur mit Username und Passwort"""
    try:
        username = request.data.get("username")
        password = request.data.get("password")

        user = authenticate(username=username, password=password)

        if user is not None:
            token, _ = Token.objects.get_or_create(user=user)
            return Response({
                "message": "Anmeldung erfolgreich.",
                "token": token.key,
                "user": {
                    "id": user.id,
                    "username": user.username,
                    "created_at": user.date_joined.isoformat()
                }
            })
        else:
            return Response({"error": "Ungültige Anmeldedaten."}, status=401)
    except Exception as e:
        return Response({"error": f"Anmeldung fehlgeschlagen: {str(e)}"}, status=500)


# Alte Class-based Views als Backup
@method_decorator(csrf_exempt, name='dispatch')
class RegisterView(APIView):
    permission_classes = [AllowAny]  # Explizit keine Authentifizierung erforderlich
    
    def post(self, request):
        username = request.data.get("username")
        password = request.data.get("password")

        if not username or not password:
            return Response({"error": "Username und Passwort sind erforderlich."}, status=400)

        if User.objects.filter(username=username).exists():
            return Response({"error": "Benutzername existiert bereits."}, status=400)

        user = User.objects.create_user(
            username=username, 
            password=password
        )
        
        token, _ = Token.objects.get_or_create(user=user)
        
        return Response({
            "message": "Benutzer erfolgreich registriert.",
            "token": token.key,
            "user": {
                "id": user.id,
                "username": user.username,
                "created_at": user.date_joined.isoformat()
            }
        }, status=201)


@method_decorator(csrf_exempt, name='dispatch')
class LoginView(APIView):
    permission_classes = [AllowAny]  # Explizit keine Authentifizierung erforderlich
    
    def post(self, request):
        username = request.data.get("username")
        password = request.data.get("password")

        user = authenticate(username=username, password=password)

        if user is not None:
            token, _ = Token.objects.get_or_create(user=user)
            return Response({
                "message": "Anmeldung erfolgreich.",
                "token": token.key,
                "user": {
                    "id": user.id,
                    "username": user.username,
                    "created_at": user.date_joined.isoformat()
                }
            })
        else:
            return Response({"error": "Ungültige Anmeldedaten."}, status=401)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def logout_view(request):
    """Logout user by deleting their token"""
    try:
        token = Token.objects.get(user=request.user)
        token.delete()
        return Response({"message": "Erfolgreich abgemeldet."}, status=200)
    except Token.DoesNotExist:
        return Response({"message": "Erfolgreich abgemeldet."}, status=200)


