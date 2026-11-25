#!/bin/bash

# Warte auf Datenbank
echo "Warte auf PostgreSQL..."
while ! nc -z db 5432; do
  sleep 0.1
done
echo "PostgreSQL ist bereit!"

# Führe Django-Befehle aus
echo "Führe Migrationen aus..."
python manage.py migrate

# Only takes effect when DEMO_MODE is enabled in the mounted local_settings.py; the command itself refuses otherwise.
echo "Seeding demo credentials (no-op unless DEMO_MODE is enabled)..."
python manage.py create_testuser

echo "Sammle statische Dateien..."
python manage.py collectstatic --noinput

# Startbefehl kommt aus CMD (Dockerfile) bzw. "command:" (docker-compose.yml)
echo "Starte Django-Server: $*"
exec "$@"
