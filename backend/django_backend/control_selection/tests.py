from django.test import SimpleTestCase
from django.urls import resolve, Resolver404

from . import views


class MatchingRoutesTest(SimpleTestCase):
    def test_active_matching_and_template_routes(self):
        expected = {
            '/control_selection/result_data': views.result_data,
            '/control_selection/summary': views.summary,
            '/control_selection/save-request/': views.save_request,
            '/control_selection/list-requests/': views.list_requests,
            '/control_selection/get-request/1/': views.get_request,
            '/control_selection/delete-request/1/': views.delete_request,
        }
        for path, view in expected.items():
            with self.subTest(path=path):
                self.assertIs(resolve(path).func, view)

    def test_removed_routes_do_not_resolve(self):
        for prefix in ('/control_selection/', '/api/'):
            for path in ('histogram', 'boxplot', 'pie_chart', 'vote',
                         '1/results/', 'api/saved-processes/1/',
                         'api/save-process/', 'api/download-results/1/'):
                with self.subTest(path=prefix + path):
                    with self.assertRaises(Resolver404):
                        resolve(prefix + path)
