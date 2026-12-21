from django.urls import path

from . import views
from .views import delete_request

urlpatterns = [
    path('boolean_columns', views.boolean_columns),
    path('numeric_columns', views.numeric_columns),
    path('summary', views.summary),
    path('result_data', views.result_data),
    path('save-request/', views.save_request, name='save-request'),
    path('list-requests/', views.list_requests, name='list-requests'),
    path('get-request/<int:request_id>/', views.get_request, name='get-request'),
    path('delete-request/<int:pk>/', delete_request, name='delete-request'),
    
]