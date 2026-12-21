import logging

from django.conf import settings
from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from rest_framework.authtoken.models import Token

logger = logging.getLogger(__name__)


class Command(BaseCommand):
    help = 'Seed the demo user for demo/dev environments (DEMO_MODE in local_settings.py)'

    def handle(self, *args, **options):
        # Safety net: demo credentials only in demo/dev environments (DEMO_MODE in local_settings.py);
        # warning instead of hard error so container startup never fails in production.
        if not getattr(settings, 'DEMO_MODE', False):
            self.stdout.write(self.style.WARNING(
                'DEMO_MODE is not enabled - skipping demo user creation.'
            ))
            return

        username = getattr(settings, 'DEMO_USERNAME', '')
        password = getattr(settings, 'DEMO_PASSWORD', '')
        if not username or not password:
            self.stdout.write(self.style.ERROR(
                'DEMO_MODE is enabled but DEMO_USERNAME/DEMO_PASSWORD are not both configured; '
                'set both in local_settings.py. No demo account was created or changed.'
            ))
            return

        try:
            self._seed(username, password)
        except Exception:
            # Seeding must never block startup; the runtime config withholds credentials until it succeeds.
            logger.exception(
                'Demo user seeding failed; backend startup continues without guaranteed demo credentials.'
            )
            self.stdout.write(self.style.ERROR(
                'Demo user seeding failed (see the application log for the traceback); startup continues.'
            ))

    def _seed(self, username, password):
        user = User.objects.filter(username=username).first()
        if user is None:
            user = User.objects.create_user(
                username=username,
                email='demo@example.org',
                first_name='Admin',
                last_name='User',
                password=password,
            )
            Token.objects.get_or_create(user=user)
            self.stdout.write(self.style.SUCCESS('Demo user ready.'))
            return

        # An existing account may hold real data: never overwrite or repair it; credentials stay
        # unadvertised until it matches DEMO_PASSWORD.
        if not user.check_password(password):
            self.stdout.write(self.style.ERROR(
                f'A user named "{username}" already exists with a different password; it was left '
                'untouched. Demo credentials stay unadvertised until the account matches '
                'DEMO_PASSWORD or is removed manually.'
            ))
            return
        if not user.is_active:
            self.stdout.write(self.style.ERROR(
                f'The existing user "{username}" is inactive; it was left untouched. Demo '
                'credentials stay unadvertised until the account is activated manually.'
            ))
            return

        Token.objects.get_or_create(user=user)
        self.stdout.write(self.style.SUCCESS('Demo user ready.'))
