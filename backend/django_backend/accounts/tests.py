from io import StringIO

from django.contrib.auth.models import User
from django.core.management import call_command
from django.test import TestCase, override_settings
from rest_framework.authtoken.models import Token


class DemoUserSeedingTest(TestCase):
    @override_settings(DEMO_MODE=True)
    def test_existing_demo_user_is_repaired_without_replacing_account_or_token(self):
        user = User.objects.create_user(username='testuser', password='old-password')
        token = Token.objects.create(user=user)
        output = StringIO()

        call_command('create_testuser', stdout=output)
        user.refresh_from_db()

        self.assertTrue(user.check_password('123123'))
        self.assertEqual(User.objects.filter(username='testuser').count(), 1)
        self.assertEqual(Token.objects.get(user=user).key, token.key)
        self.assertNotIn('123123', output.getvalue())
        self.assertNotIn(token.key, output.getvalue())

    @override_settings(DEMO_MODE=False)
    def test_seeder_never_modifies_user_outside_demo_mode(self):
        user = User.objects.create_user(username='testuser', password='old-password')

        call_command('create_testuser', stdout=StringIO())
        user.refresh_from_db()

        self.assertTrue(user.check_password('old-password'))
        self.assertFalse(user.check_password('123123'))
        self.assertFalse(Token.objects.filter(user=user).exists())
