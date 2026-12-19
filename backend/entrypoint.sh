#!/bin/sh
set -e

python manage.py migrate --noinput
python manage.py createmoderator
python manage.py seed_questions

exec python manage.py runserver 0.0.0.0:8000
