from django.urls import path

from . import views

urlpatterns = [
    path('boolean_columns', views.boolean_columns),
    path('numeric_columns', views.numeric_columns),
    path('summary', views.summary),
    path('result_data', views.result_data),
    path('matching-templates/', views.save_and_list_templates, name='matching-templates'),
    path('matching-templates/<int:template_id>/', views.template_detail, name='matching-template-detail'),]
