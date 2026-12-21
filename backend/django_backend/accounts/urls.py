# accounts/urls.py
from django.urls import path
from .views import (
    RegisterView,
    LoginView,
    logout_view,
    register_view,
    login_view,
    runtime_config_view,
    language_preference_view,
)

urlpatterns = [
    # Function-based views (primär)
    path('register/', register_view, name='register_function'),
    path('login/', login_view, name='login_function'),
    path('runtime-config/', runtime_config_view, name='runtime_config'),
    path('language-preference/', language_preference_view, name='language_preference'),
    
    # Class-based views (fallback)
    path('register-class/', RegisterView.as_view(), name='register_class'),
    path('login-class/', LoginView.as_view(), name='login_class'),
    
    path('logout/', logout_view, name='logout'),
]
