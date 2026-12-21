import json
from io import StringIO
from unittest import mock

from django.contrib.auth.models import User
from django.core.management import call_command
from django.test import TestCase, override_settings
from rest_framework.authtoken.models import Token

from .models import Profile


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

    def test_invalid_token_fails_authentication_with_normalized_body(self):
        response = self.client.get(self.url, HTTP_AUTHORIZATION=f'Token {self.token.key}-invalidated')

        self.assertEqual(response.status_code, 401)
        self.assertEqual(response.json(), {'code': 'auth.not_authenticated'})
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
            side_effect=RuntimeError('storage unavailable'),
        ):
            response = self.client.get(self.url, **self.auth())

        self.assertEqual(response.status_code, 500)
        self.assertEqual(response.json(), {'code': 'language.preference_read_failed'})

    def test_write_reports_storage_failure(self):
        with mock.patch(
            'accounts.views.set_preference',
            side_effect=RuntimeError('storage unavailable'),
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


class ProfileLanguagePreferenceStorageTest(TestCase):
    """The real Profile-backed storage integrated with the coordinated contract schema."""

    def setUp(self):
        self.user = User.objects.create_user(username='tester', password='tester-pass')
        self.token = Token.objects.create(user=self.user)
        self.auth_headers = {'HTTP_AUTHORIZATION': f'Token {self.token.key}'}
        self.url = '/api/language-preference/'

    def test_preference_is_unset_by_default(self):
        response = self.client.get(self.url, **self.auth_headers)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {'language': None})

    def test_explicit_choice_round_trips(self):
        for language in ('de', 'en'):
            with self.subTest(language=language):
                written = self.client.put(
                    self.url, data=json.dumps({'language': language}),
                    content_type='application/json', **self.auth_headers,
                )
                self.assertEqual(written.status_code, 200)
                self.assertEqual(written.json(), {'code': 'language.preference_updated', 'language': language})

                read = self.client.get(self.url, **self.auth_headers)
                self.assertEqual(read.json(), {'language': language})

    def test_write_updates_the_existing_profile_row_instead_of_duplicating(self):
        self.client.put(
            self.url, data=json.dumps({'language': 'de'}),
            content_type='application/json', **self.auth_headers,
        )
        self.client.put(
            self.url, data=json.dumps({'language': 'en'}),
            content_type='application/json', **self.auth_headers,
        )

        self.assertEqual(Profile.objects.filter(user=self.user).count(), 1)
        self.assertEqual(Profile.objects.get(user=self.user).language_preference, 'en')


class AuthMessageContractTest(TestCase):
    """Auth endpoints answer with stable codes instead of human-language prose."""

    def register(self, payload):
        return self.client.post(
            '/api/register/', data=json.dumps(payload), content_type='application/json'
        )

    def login(self, payload):
        return self.client.post(
            '/api/login/', data=json.dumps(payload), content_type='application/json'
        )

    def test_registration_success_keeps_data_shape_and_adds_code(self):
        response = self.register({'username': 'newcomer', 'password': 'long-password'})

        self.assertEqual(response.status_code, 201)
        body = response.json()
        self.assertEqual(body['code'], 'auth.registered')
        self.assertIn('token', body)
        self.assertEqual(body['user']['username'], 'newcomer')
        self.assertNotIn('message', body)

    def test_registration_failures_share_one_non_enumerating_code(self):
        self.register({'username': 'taken', 'password': 'long-password'})
        invalid_payloads = [
            {'username': '', 'password': 'long-password'},
            {'username': 'nouser', 'password': ''},
            {'username': 'taken', 'password': 'long-password'},
        ]
        for payload in invalid_payloads:
            with self.subTest(payload=payload):
                response = self.register(payload)
                self.assertEqual(response.status_code, 400)
                self.assertEqual(response.json(), {'code': 'auth.registration_failed'})
                self.assertNotIn('message', response.json())

    def test_login_success_keeps_data_shape_and_adds_code(self):
        User.objects.create_user(username='known', password='long-password')

        response = self.login({'username': 'known', 'password': 'long-password'})

        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertEqual(body['code'], 'auth.logged_in')
        self.assertIn('token', body)
        self.assertNotIn('message', body)

    def test_login_failure_is_indistinguishable_and_unauthorized(self):
        response = self.login({'username': 'known', 'password': 'wrong'})

        self.assertEqual(response.status_code, 401)
        self.assertEqual(response.json(), {'code': 'auth.invalid_credentials'})

    def test_logout_returns_stable_code(self):
        user = User.objects.create_user(username='known', password='long-password')
        token = Token.objects.create(user=user)

        response = self.client.post(
            '/api/logout/', HTTP_AUTHORIZATION=f'Token {token.key}'
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {'code': 'auth.logged_out'})

    def test_logout_with_vanished_token_is_handled_by_authentication(self):
        user = User.objects.create_user(username='known', password='long-password')
        token = Token.objects.create(user=user)

        first = self.client.post('/api/logout/', HTTP_AUTHORIZATION=f'Token {token.key}')
        # The token was deleted by the first call, so the retry fails authentication
        # (normalized body) instead of surfacing the view's defensive DoesNotExist branch.
        second = self.client.post('/api/logout/', HTTP_AUTHORIZATION=f'Token {token.key}')

        self.assertEqual(first.status_code, 200)
        self.assertEqual(second.status_code, 401)
        self.assertEqual(second.json(), {'code': 'auth.not_authenticated'})
