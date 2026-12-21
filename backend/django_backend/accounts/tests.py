import json
from io import StringIO
from unittest import mock

from django.contrib.auth.models import User
from django.core.management import call_command
from django.test import TestCase, override_settings
from rest_framework.authtoken.models import Token

from .language_preference import PreferenceStorageUnavailable


class DemoUserSeedingTest(TestCase):
    @override_settings(DEMO_MODE=False)
    def test_seeder_never_modifies_user_outside_demo_mode(self):
        user = User.objects.create_user(username='testuser', password='old-password')

        call_command('create_testuser', stdout=StringIO())
        user.refresh_from_db()

        self.assertTrue(user.check_password('old-password'))
        self.assertFalse(user.check_password('123123'))
        self.assertFalse(Token.objects.filter(user=user).exists())

    @override_settings(DEMO_MODE=True)
    def test_seeding_creates_configured_demo_user_and_token_without_logging_secrets(self):
        output = StringIO()

        call_command('create_testuser', stdout=output)

        user = User.objects.get(username='testuser')
        self.assertTrue(user.check_password('123123'))
        self.assertTrue(Token.objects.filter(user=user).exists())
        self.assertNotIn('123123', output.getvalue())
        self.assertNotIn(Token.objects.get(user=user).key, output.getvalue())

    @override_settings(DEMO_MODE=True, DEMO_USERNAME='demo', DEMO_PASSWORD='demo-pass')
    def test_custom_demo_credentials_are_honored(self):
        call_command('create_testuser', stdout=StringIO())

        user = User.objects.get(username='demo')
        self.assertTrue(user.check_password('demo-pass'))
        self.assertFalse(User.objects.filter(username='testuser').exists())

    @override_settings(DEMO_MODE=True)
    def test_matching_existing_demo_user_is_left_intact_and_keeps_its_token(self):
        user = User.objects.create_user(username='testuser', password='123123')
        token = Token.objects.create(user=user)

        call_command('create_testuser', stdout=StringIO())
        user.refresh_from_db()

        self.assertTrue(user.check_password('123123'))
        self.assertEqual(User.objects.filter(username='testuser').count(), 1)
        self.assertEqual(Token.objects.get(user=user).key, token.key)

    @override_settings(DEMO_MODE=True)
    def test_existing_account_with_other_password_is_never_overwritten(self):
        user = User.objects.create_user(username='testuser', password='old-password')
        output = StringIO()

        call_command('create_testuser', stdout=output)
        user.refresh_from_db()

        self.assertTrue(user.check_password('old-password'))
        self.assertFalse(Token.objects.filter(user=user).exists())
        self.assertNotIn('123123', output.getvalue())

    @override_settings(DEMO_MODE=True)
    def test_existing_inactive_demo_account_is_never_modified(self):
        user = User.objects.create_user(username='testuser', password='123123', is_active=False)
        output = StringIO()

        call_command('create_testuser', stdout=output)
        user.refresh_from_db()

        self.assertFalse(user.is_active)
        self.assertFalse(Token.objects.filter(user=user).exists())
        self.assertNotIn('123123', output.getvalue())

    @override_settings(DEMO_MODE=True, DEMO_USERNAME='', DEMO_PASSWORD='')
    def test_missing_credential_settings_skip_seeding_without_changes(self):
        output = StringIO()

        call_command('create_testuser', stdout=output)

        self.assertEqual(User.objects.count(), 0)
        self.assertIn('DEMO_USERNAME', output.getvalue())

    @override_settings(DEMO_MODE=True)
    def test_seeding_failure_never_blocks_startup(self):
        user = User.objects.create_user(username='testuser', password='123123')

        with mock.patch(
            'rest_framework.authtoken.models.Token.objects.get_or_create',
            side_effect=RuntimeError('database unavailable'),
        ):
            call_command('create_testuser', stdout=StringIO())  # must not raise

        user.refresh_from_db()
        self.assertTrue(user.check_password('123123'))
        self.assertEqual(User.objects.filter(username='testuser').count(), 1)


class RuntimeConfigApiTest(TestCase):
    url = '/api/runtime-config/'

    @override_settings(DEMO_MODE=False)
    def test_demo_mode_off_returns_no_credentials(self):
        user = User.objects.create_user(username='testuser', password='123123')
        Token.objects.create(user=user)

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {'demoMode': False})
        self.assertNotIn('123123', response.content.decode())

    @override_settings(DEMO_MODE=True)
    def test_ready_demo_account_exposes_configured_credentials(self):
        user = User.objects.create_user(username='testuser', password='123123')
        Token.objects.create(user=user)

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {
            'demoMode': True,
            'demo': {'username': 'testuser', 'password': '123123'},
        })

    @override_settings(DEMO_MODE=True)
    def test_missing_demo_account_reports_no_credentials(self):
        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {'demoMode': True})
        self.assertNotIn('123123', response.content.decode())

    @override_settings(DEMO_MODE=True)
    def test_account_with_other_password_reports_no_credentials(self):
        User.objects.create_user(username='testuser', password='other-password')

        response = self.client.get(self.url)

        self.assertEqual(response.json(), {'demoMode': True})
        self.assertNotIn('123123', response.content.decode())

    @override_settings(DEMO_MODE=True)
    def test_inactive_demo_account_reports_no_credentials(self):
        user = User.objects.create_user(username='testuser', password='123123', is_active=False)
        Token.objects.create(user=user)

        response = self.client.get(self.url)

        self.assertEqual(response.json(), {'demoMode': True})
        self.assertNotIn('123123', response.content.decode())

    @override_settings(DEMO_MODE=True)
    def test_demo_account_without_token_reports_no_credentials(self):
        User.objects.create_user(username='testuser', password='123123')

        response = self.client.get(self.url)

        self.assertEqual(response.json(), {'demoMode': True})
        self.assertNotIn('123123', response.content.decode())

    @override_settings(DEMO_MODE=True)
    def test_database_failure_hides_credentials_without_failing_the_request(self):
        with mock.patch(
            'django.contrib.auth.models.User.objects.filter',
            side_effect=RuntimeError('database unavailable'),
        ):
            response = self.client.get(self.url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {'demoMode': True})
        self.assertNotIn('123123', response.content.decode())

    @override_settings(DEMO_MODE=True)
    def test_endpoint_never_seeds_or_repairs_the_demo_account(self):
        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(User.objects.count(), 0)
        self.assertEqual(Token.objects.count(), 0)


class LanguagePreferenceApiTest(TestCase):
    url = '/api/language-preference/'

    def setUp(self):
        self.user = User.objects.create_user(username='tester', password='tester-pass')
        self.token = Token.objects.create(user=self.user)

    def auth(self):
        return {'HTTP_AUTHORIZATION': f'Token {self.token.key}'}

    def test_read_requires_authentication(self):
        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 401)
        self.assertEqual(response.json(), {'code': 'auth.not_authenticated'})

    def test_write_requires_authentication(self):
        response = self.client.put(
            self.url, data=json.dumps({'language': 'de'}), content_type='application/json'
        )

        self.assertEqual(response.status_code, 401)
        self.assertEqual(response.json(), {'code': 'auth.not_authenticated'})

    def test_invalid_token_fails_authentication_without_leaking_the_token(self):
        # TODO(contract): DRF 401 bodies become {code, params} project-wide; pin the status and no token echo.
        response = self.client.get(self.url, HTTP_AUTHORIZATION=f'Token {self.token.key}-invalidated')

        self.assertEqual(response.status_code, 401)
        self.assertNotIn(self.token.key, response.content.decode())

    def test_read_passes_the_authenticated_user_to_storage(self):
        # Pins the view↔seam contract; the account-field implementation replaces the seam's raises.
        with mock.patch('accounts.views.get_preference', return_value=None) as get_mock:
            response = self.client.get(self.url, **self.auth())

        get_mock.assert_called_once_with(self.user)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {'language': None})

    def test_write_passes_the_authenticated_user_and_code_to_storage(self):
        with mock.patch('accounts.views.set_preference', return_value=True) as set_mock:
            response = self.client.put(
                self.url, data=json.dumps({'language': 'en'}),
                content_type='application/json', **self.auth()
            )

        set_mock.assert_called_once_with(self.user, 'en')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {'code': 'language.preference_updated', 'language': 'en'})

    def test_read_reports_storage_failure(self):
        with mock.patch(
            'accounts.views.get_preference',
            side_effect=PreferenceStorageUnavailable('schema pending (contract integration)'),
        ):
            response = self.client.get(self.url, **self.auth())

        self.assertEqual(response.status_code, 500)
        self.assertEqual(response.json(), {'code': 'language.preference_read_failed'})

    def test_write_reports_storage_failure(self):
        with mock.patch(
            'accounts.views.set_preference',
            side_effect=PreferenceStorageUnavailable('schema pending (contract integration)'),
        ):
            response = self.client.put(
                self.url, data=json.dumps({'language': 'de'}),
                content_type='application/json', **self.auth()
            )

        self.assertEqual(response.status_code, 500)
        self.assertEqual(response.json(), {'code': 'language.preference_write_failed'})

    def test_unsupported_languages_are_rejected_without_touching_storage(self):
        payloads = [
            {'language': 'fr'},
            {'language': None},
            {'language': 42},
            {},
            ['de'],
        ]
        for payload in payloads:
            with self.subTest(payload=payload):
                response = self.client.put(
                    self.url,
                    data=json.dumps(payload),
                    content_type='application/json',
                    **self.auth()
                )

                self.assertEqual(response.status_code, 400)
                self.assertEqual(response.json(), {'code': 'language.unsupported'})

    def test_malformed_body_is_reported_as_unsupported_language(self):
        response = self.client.put(self.url, data='not json', content_type='application/json', **self.auth())

        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.json(), {'code': 'language.unsupported'})
