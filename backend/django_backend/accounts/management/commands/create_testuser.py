from django.conf import settings
from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from rest_framework.authtoken.models import Token


class Command(BaseCommand):
    help = 'Create a test user for development purposes'

    def handle(self, *args, **options):
        # Safety net: demo credentials only in demo/dev environments (DEMO_MODE in local_settings.py);
        # warning instead of hard error so container startup never fails in production.
        if not getattr(settings, 'DEMO_MODE', False):
            self.stdout.write(self.style.WARNING(
                'DEMO_MODE is not enabled - skipping demo user creation.'
            ))
            return
        username = 'testuser'
        email = 'demo@example.org'
        password = '123123'
        first_name = 'Admin'
        last_name = 'User'

        user, created = User.objects.get_or_create(
            username=username,
            defaults={
                'email': email,
                'first_name': first_name,
                'last_name': last_name,
            },
        )
        # An existing demo user can have an outdated password in a preserved volume.
        # Repair only its password; leave its identity, saved templates and token intact.
        if created or not user.check_password(password):
            user.set_password(password)
            user.save(update_fields=['password'])

        Token.objects.get_or_create(user=user)
        self.stdout.write(self.style.SUCCESS('Demo user ready.'))
