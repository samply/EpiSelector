# Django overrides for docker-compose.yml (local development); mounted to /app/django_backend/local_settings.py and imported at the end of settings.py.

DEBUG = True
ALLOWED_HOSTS = ['*']

# Seeds demo credentials (testuser) on container start; never use in production.
DEMO_MODE = True
# Advertised on GET /api/runtime-config/ while the account verifies ready; must match the seeded account.
DEMO_USERNAME = 'testuser'
DEMO_PASSWORD = '123123'
