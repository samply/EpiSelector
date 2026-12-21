import json
from unittest import mock
from urllib.parse import urlencode

import requests
from django.contrib.auth.models import User
from django.core.management import call_command
from django.db import connection
from django.test import SimpleTestCase, TestCase, TransactionTestCase
from django.urls import resolve, Resolver404
from rest_framework.authtoken.models import Token

from . import views
from .models import MatchingTemplate


class MatchingRoutesTest(SimpleTestCase):
    def test_active_matching_and_template_routes(self):
        expected = {
            '/control_selection/result_data': views.result_data,
            '/control_selection/summary': views.summary,
            '/control_selection/matching-templates/': views.save_and_list_templates,
            '/control_selection/matching-templates/1/': views.template_detail,
        }
        for path, view in expected.items():
            with self.subTest(path=path):
                self.assertIs(resolve(path).func, view)

    def test_removed_routes_do_not_resolve(self):
        for prefix in ('/control_selection/', '/api/'):
            for path in ('histogram', 'boxplot', 'pie_chart', 'vote',
                         '1/results/', 'api/saved-processes/1/',
                         'api/save-process/', 'api/download-results/1/',
                         'save-request/', 'list-requests/', 'get-request/1/',
                         'delete-request/1/'):
                with self.subTest(path=prefix + path):
                    with self.assertRaises(Resolver404):
                        resolve(prefix + path)

    def test_api_mirror_of_matching_endpoints_is_removed(self):
        # The operator-approved single-prefix contract: /api/ serves accounts only.
        for path in ('/api/summary', '/api/result_data', '/api/matching-templates/'):
            with self.subTest(path=path):
                with self.assertRaises(Resolver404):
                    resolve(path)


class MatchingTemplateApiTest(TestCase):
    """Fresh-template save/get/view contract for both matching methods."""

    def setUp(self):
        self.user = User.objects.create_user(username='tester', password='tester-pass')
        self.token = Token.objects.create(user=self.user)
        self.auth = {'HTTP_AUTHORIZATION': f'Token {self.token.key}'}
        self.list_url = '/control_selection/matching-templates/'

    def propensity_score_payload(self, **overrides):
        payload = {
            'group_indicator': 'icu_mort',
            'covariates': ['age', 'sex'],
            'matching_variables': None,
            'matching_method': 'propensity_score',
            'score_method': 'logistic_regression',
            'algorithm': 'nearest',
            'replace': False,
            'ratio': 1,
            'caliper': 0.2,
            'matching_tolerances': None,
            'result_dataset_json': json.dumps([{'icu_mort': 1, 'Matching weight': 1.0}]),
        }
        payload.update(overrides)
        return payload

    def variable_matching_payload(self, **overrides):
        payload = {
            'group_indicator': 'site',
            'covariates': None,
            'matching_variables': ['age', 'sex'],
            'matching_method': 'variable_matching',
            'score_method': None,
            'algorithm': None,
            'replace': False,
            'ratio': 1,
            'caliper': None,
            'matching_tolerances': {'age': 2.0, 'sex': 0.0},
            'result_dataset_json': json.dumps([{'site': 'a', 'MatchingID': 1}]),
        }
        payload.update(overrides)
        return payload

    def save_template(self, payload, **extra):
        return self.client.post(
            self.list_url, data=json.dumps(payload),
            content_type='application/json', **extra,
        )

    def test_save_propensity_score_template_returns_stable_code_and_id(self):
        response = self.save_template(self.propensity_score_payload(), **self.auth)

        self.assertEqual(response.status_code, 201)
        body = response.json()
        self.assertEqual(body['code'], 'matching_template.saved')
        self.assertIsInstance(body['id'], int)

    def test_saved_propensity_score_template_round_trips_with_stable_keys(self):
        template_id = self.save_template(self.propensity_score_payload(), **self.auth).json()['id']

        detail = self.client.get(f'{self.list_url}{template_id}/', **self.auth)
        self.assertEqual(detail.status_code, 200)
        body = detail.json()
        self.assertEqual(body['matching_method'], 'propensity_score')
        self.assertEqual(body['group_indicator'], 'icu_mort')
        self.assertEqual(body['covariates'], ['age', 'sex'])
        self.assertEqual(body['algorithm'], 'nearest')
        self.assertEqual(body['score_method'], 'logistic_regression')
        self.assertEqual(body['caliper'], 0.2)
        self.assertIsNone(body['matching_variables'])
        self.assertIsNone(body['matching_tolerances'])
        self.assertIn('Matching weight', json.loads(body['result_dataset_json'])[0])
        self.assertNotIn('mdistance', body)
        self.assertNotIn('dataset_json', body)

    def test_saved_variable_matching_template_keeps_tolerance_column_association(self):
        template_id = self.save_template(self.variable_matching_payload(), **self.auth).json()['id']

        detail = self.client.get(f'{self.list_url}{template_id}/', **self.auth)
        self.assertEqual(detail.status_code, 200)
        body = detail.json()
        self.assertEqual(body['matching_method'], 'variable_matching')
        self.assertEqual(body['matching_variables'], ['age', 'sex'])
        # Each tolerance is persisted against its own unique column name.
        self.assertEqual(body['matching_tolerances'], {'age': 2.0, 'sex': 0.0})
        self.assertIsNone(body['algorithm'])
        self.assertIsNone(body['caliper'])
        self.assertIsNone(body['score_method'])

    def test_list_returns_renamed_keys_for_both_methods_and_null_for_missing(self):
        self.save_template(self.propensity_score_payload(), **self.auth)
        self.save_template(self.variable_matching_payload(), **self.auth)

        listing = self.client.get(self.list_url, **self.auth)
        self.assertEqual(listing.status_code, 200)
        rows = listing.json()
        self.assertEqual(len(rows), 2)
        expected_keys = {
            'id', 'created_at', 'group_indicator', 'covariates', 'matching_variables',
            'matching_method', 'score_method', 'algorithm', 'replace', 'ratio',
            'caliper', 'matching_tolerances',
        }
        for row in rows:
            self.assertEqual(set(row), expected_keys)
        self.assertNotIn('result_dataset_json', rows[0])
        methods = {row['matching_method'] for row in rows}
        self.assertEqual(methods, {'propensity_score', 'variable_matching'})

    def test_delete_returns_stable_code_and_subsequent_get_is_not_found(self):
        template_id = self.save_template(self.propensity_score_payload(), **self.auth).json()['id']

        deleted = self.client.delete(f'{self.list_url}{template_id}/', **self.auth)
        self.assertEqual(deleted.status_code, 200)
        self.assertEqual(deleted.json(), {'code': 'matching_template.deleted'})

        missing = self.client.get(f'{self.list_url}{template_id}/', **self.auth)
        self.assertEqual(missing.status_code, 404)
        self.assertEqual(missing.json(), {'code': 'matching_template.not_found'})

    def test_get_unknown_template_is_an_indistinguishable_not_found(self):
        response = self.client.get(f'{self.list_url}999999/', **self.auth)

        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.json(), {'code': 'matching_template.not_found'})

    def test_anonymous_save_still_uses_the_shared_anonymous_account(self):
        # Pre-cutover authorization semantics are deliberately unchanged; the
        # anonymous-save access-control fix is a separate tracked issue.
        anonymous, _ = User.objects.get_or_create(username='anonymous')

        response = self.save_template(self.propensity_score_payload())

        self.assertEqual(response.status_code, 201)
        template = MatchingTemplate.objects.get(id=response.json()['id'])
        self.assertEqual(template.user, anonymous)

    def test_legacy_body_keys_are_rejected_without_conversion(self):
        legacy_payload = self.propensity_score_payload(
            mmethod='nearest', mcaliper=0.2, dataset_json='[]',
        )
        # Mixed old/new keys must not be partially accepted either.
        response = self.save_template(legacy_payload, **self.auth)

        self.assertEqual(response.status_code, 400)
        body = response.json()
        self.assertEqual(body['code'], 'matching_template.invalid')
        for key in ('mmethod', 'mcaliper', 'dataset_json'):
            self.assertIn(key, body['params']['keys'])
        self.assertEqual(MatchingTemplate.objects.count(), 0)

    def test_invalid_enum_codes_and_types_are_rejected(self):
        invalid_payloads = [
            self.propensity_score_payload(matching_method='exact'),
            self.propensity_score_payload(algorithm='Optimal Matching'),
            self.propensity_score_payload(score_method='Logistische Regression'),
            self.propensity_score_payload(ratio='1'),
            self.propensity_score_payload(caliper='0.2'),
            self.propensity_score_payload(replace='FALSE'),
            self.propensity_score_payload(covariates='age,sex'),
            self.propensity_score_payload(matching_tolerances={'age': 'high'}),
            self.propensity_score_payload(result_dataset_json=None),
        ]
        for payload in invalid_payloads:
            with self.subTest(payload=payload):
                response = self.save_template(payload, **self.auth)
                self.assertEqual(response.status_code, 400)
                self.assertEqual(response.json()['code'], 'matching_template.invalid')
        self.assertEqual(MatchingTemplate.objects.count(), 0)

    def test_malformed_json_body_is_rejected_with_stable_code(self):
        response = self.client.post(
            self.list_url, data='not json', content_type='application/json', **self.auth
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.json(), {'code': 'matching_template.invalid'})

    def test_save_database_failure_reports_stable_code(self):
        with mock.patch.object(
            MatchingTemplate.objects, 'create', side_effect=RuntimeError('db down')
        ):
            response = self.save_template(self.propensity_score_payload(), **self.auth)

        self.assertEqual(response.status_code, 500)
        self.assertEqual(response.json(), {'code': 'matching_template.save_failed'})

    def test_invalid_token_yields_normalized_auth_error(self):
        response = self.client.get(
            self.list_url, HTTP_AUTHORIZATION=f'Token {self.token.key}-invalidated'
        )

        self.assertEqual(response.status_code, 401)
        self.assertEqual(response.json(), {'code': 'auth.not_authenticated'})
        self.assertNotIn(self.token.key, response.content.decode())


class MatchingDataEndpointTest(TestCase):
    """Wire contract of the dataset/matching endpoints that proxy the R backend."""

    def setUp(self):
        self.summary_url = '/control_selection/summary'
        self.result_url = '/control_selection/result_data'
        self.body = {'some_column': [1, 2], 'other_column': [3, 4]}

    def matching_query(self):
        return {
            'group_indicator': 'icu_mort',
            'matching_method': 'propensity_score',
            'algorithm': 'nearest',
            'covariates': '["age","sex"]',
            'replace': 'false',
            'ratio': '1',
            'caliper': '0.2',
        }

    def test_summary_forwards_domain_keys_and_balance_threshold(self):
        query = urlencode({**self.matching_query(), 'balance_threshold': '0.11'})
        with mock.patch.object(views.requests, 'post') as post_mock:
            post_mock.return_value.status_code = 200
            post_mock.return_value.json.return_value = [{'row_names': 'age'}]

            response = self.client.post(
                f'{self.summary_url}?{query}',
                data=json.dumps(self.body), content_type='application/json',
            )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), [{'row_names': 'age'}])
        url, kwargs = post_mock.call_args.args[0], post_mock.call_args.kwargs
        self.assertEqual(url, 'http://127.0.0.1:3420/summary')
        sent = kwargs['params']
        self.assertEqual(sent['group_indicator'], 'icu_mort')
        self.assertEqual(sent['matching_method'], 'propensity_score')
        self.assertEqual(sent['algorithm'], 'nearest')
        self.assertEqual(sent['covariates'], '["age","sex"]')
        self.assertEqual(sent['replace'], 'false')
        self.assertEqual(sent['ratio'], '1')
        self.assertEqual(sent['caliper'], '0.2')
        self.assertEqual(sent['balance_threshold'], '0.11')

    def test_legacy_query_keys_are_rejected_on_both_matching_endpoints(self):
        for url in (self.summary_url, self.result_url):
            with self.subTest(url=url):
                response = self.client.post(
                    f'{url}?mmethod=nearest&mcaliper=0.2',
                    data=json.dumps(self.body), content_type='application/json',
                )
                self.assertEqual(response.status_code, 400)
                body = response.json()
                self.assertEqual(body['code'], 'matching.invalid_input')
                self.assertEqual(sorted(body['params']['keys']), ['mcaliper', 'mmethod'])

    def test_result_data_forwards_domain_keys(self):
        query = urlencode({
            'matching_method': 'variable_matching',
            'matching_variables': '["age","sex"]',
            'matching_tolerances': '{"age":2}',
        })
        with mock.patch.object(views.requests, 'post') as post_mock:
            post_mock.return_value.status_code = 200
            post_mock.return_value.json.return_value = [{'Matching weight': 1.0}]

            response = self.client.post(
                f'{self.result_url}?{query}',
                data=json.dumps(self.body), content_type='application/json',
            )

        self.assertEqual(response.status_code, 200)
        sent = post_mock.call_args.kwargs['params']
        self.assertEqual(sent['matching_method'], 'variable_matching')
        self.assertEqual(sent['matching_variables'], '["age","sex"]')
        self.assertEqual(sent['matching_tolerances'], '{"age":2}')
        self.assertNotIn('caliper', sent)
        self.assertNotIn('algorithm', sent)

    def classify_r_response(self, status_code, text='', payload=None):
        with mock.patch.object(views.requests, 'post') as post_mock:
            post_mock.return_value.status_code = status_code
            post_mock.return_value.text = text
            post_mock.return_value.json.return_value = payload
            response = self.client.post(
                self.result_url, data=json.dumps(self.body),
                content_type='application/json', QUERY_STRING='ratio=1',
            )
        return response

    def test_r_validation_and_unsatisfiable_requests_map_to_invalid_input(self):
        for r_status in (400, 422):
            with self.subTest(r_status=r_status):
                response = self.classify_r_response(r_status, text='caliper too small')
                self.assertEqual(response.status_code, r_status)
                self.assertEqual(response.json(), {'code': 'matching.invalid_input'})
    def test_r_unavailability_maps_to_upstream_unavailable(self):
        for r_status in (502, 503):
            with self.subTest(r_status=r_status):
                response = self.classify_r_response(r_status, text='worker overloaded')
                self.assertEqual(response.status_code, r_status)
                self.assertEqual(response.json(), {'code': 'upstream.unavailable'})

    def test_unexpected_r_failure_maps_to_matching_failed_with_502(self):
        response = self.classify_r_response(500, text='sensitive R stack trace')

        self.assertEqual(response.status_code, 502)
        self.assertEqual(response.json(), {'code': 'matching.failed'})

    def test_malformed_r_body_maps_to_matching_failed_with_502(self):
        with mock.patch.object(views.requests, 'post') as post_mock:
            post_mock.return_value.status_code = 200
            post_mock.return_value.text = '<html>not json</html>'
            post_mock.return_value.json.side_effect = ValueError('no json')
            response = self.client.post(
                self.result_url, data=json.dumps(self.body),
                content_type='application/json', QUERY_STRING='ratio=1',
            )

        self.assertEqual(response.status_code, 502)
        self.assertEqual(response.json(), {'code': 'matching.failed'})

    def test_r_diagnostics_are_redacted_from_responses_but_logged(self):
        with self.assertLogs('control_selection.views', level='ERROR') as logs:
            response = self.classify_r_response(500, text='sensitive R stack trace')

        self.assertNotIn('sensitive R stack trace', response.content.decode())
        self.assertIn('sensitive R stack trace', '\n'.join(logs.output))

    def test_r_connection_error_maps_to_502_upstream_unavailable(self):
        with mock.patch.object(
            views.requests, 'post', side_effect=requests.exceptions.ConnectionError('refused')
        ):
            response = self.client.post(
                self.result_url, data=json.dumps(self.body),
                content_type='application/json', QUERY_STRING='ratio=1',
            )

        self.assertEqual(response.status_code, 502)
        self.assertEqual(response.json(), {'code': 'upstream.unavailable'})

    def test_r_timeout_maps_to_503_upstream_unavailable(self):
        with mock.patch.object(
            views.requests, 'post', side_effect=requests.exceptions.Timeout('slow')
        ):
            response = self.client.post(
                self.summary_url, data=json.dumps(self.body),
                content_type='application/json', QUERY_STRING='ratio=1',
            )

        self.assertEqual(response.status_code, 503)
        self.assertEqual(response.json(), {'code': 'upstream.unavailable'})

    def test_stale_token_does_not_break_public_forwarding_views(self):
        with mock.patch.object(views.requests, 'post') as post_mock:
            post_mock.return_value.status_code = 200
            post_mock.return_value.json.return_value = ['age']
            response = self.client.post(
                '/control_selection/numeric_columns',
                data=json.dumps(self.body), content_type='application/json',
                HTTP_AUTHORIZATION='Token garbage',
            )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), ['age'])


class MigrationPreflightGuardTest(TransactionTestCase):
    """The zero-row preflight guard: legacy rows (anonymous-owned included) abort the
    cutover with an unchanged database; an empty legacy table passes."""

    legacy_table = 'control_selection_savedrrequest'
    new_table = 'control_selection_matchingtemplate'

    def tearDown(self):
        # Restore the schema to the latest migration (and clear legacy rows) so the
        # test runner's flush operates on the model-consistent schema. Assertions
        # about the aborted/changed state have already run by this point.
        with connection.cursor() as cursor:
            if self.legacy_table in self._table_names():
                cursor.execute(f'DELETE FROM {self.legacy_table}')
            if self.new_table in self._table_names():
                cursor.execute(f'DELETE FROM {self.new_table}')
        self._forward_migrate()
        super().tearDown()

    def _reverse_to_legacy_schema(self):
        call_command(
            'migrate', 'control_selection', '0004_savedrrequest_mscoremethod',
            verbosity=0, interactive=False,
        )

    def _forward_migrate(self):
        call_command('migrate', 'control_selection', verbosity=0, interactive=False)

    def _insert_legacy_row(self, user_id):
        with connection.cursor() as cursor:
            cursor.execute(
                f'INSERT INTO {self.legacy_table} (user_id, created_at, mmethod, dataset_json) '
                'VALUES (%s, CURRENT_TIMESTAMP, %s, %s)',
                [user_id, 'Exaktes Matching', json.dumps([{'old': 'data'}])],
            )

    def _table_names(self):
        return set(connection.introspection.table_names())

    def _legacy_row_count(self):
        with connection.cursor() as cursor:
            cursor.execute(f'SELECT COUNT(*) FROM {self.legacy_table}')
            return cursor.fetchone()[0]

    def test_guard_aborts_on_legacy_row_without_changing_the_database(self):
        anonymous, _ = User.objects.get_or_create(username='anonymous')
        self._reverse_to_legacy_schema()
        self._insert_legacy_row(anonymous.id)

        with self.assertRaises(RuntimeError, msg='preflight must abort on legacy rows'):
            self._forward_migrate()

        # Unchanged DB: the legacy table and its rows survive, the new table was not created.
        self.assertIn(self.legacy_table, self._table_names())
        self.assertNotIn(self.new_table, self._table_names())
        self.assertEqual(self._legacy_row_count(), 1)

    def test_guard_aborts_on_authenticated_users_legacy_rows_too(self):
        user = User.objects.create_user(username='owner', password='pass')
        self._reverse_to_legacy_schema()
        self._insert_legacy_row(user.id)

        with self.assertRaises(RuntimeError):
            self._forward_migrate()

        self.assertEqual(self._legacy_row_count(), 1)
        self.assertNotIn(self.new_table, self._table_names())

    def test_empty_legacy_table_passes_and_cuts_over_to_matching_template(self):
        self._reverse_to_legacy_schema()
        self.assertEqual(self._legacy_row_count(), 0)

        self._forward_migrate()

        tables = self._table_names()
        self.assertIn(self.new_table, tables)
        self.assertNotIn(self.legacy_table, tables)
        with connection.cursor() as cursor:
            columns = {column.name for column in connection.introspection.get_table_description(
                cursor, self.new_table
            )}
        for expected in ('group_indicator', 'covariates', 'matching_variables',
                         'matching_method', 'score_method', 'algorithm', 'replace',
                         'ratio', 'caliper', 'matching_tolerances', 'result_dataset_json'):
            self.assertIn(expected, columns)
        for removed in ('groupindicator', 'controllvariables', 'mmethod', 'mdistance',
                        'mscoremethod', 'mreplace', 'mratio', 'mcaliper',
                        'mcalipervariables', 'dataset_json'):
            self.assertNotIn(removed, columns)
