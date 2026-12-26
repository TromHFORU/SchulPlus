#!/usr/bin/env bash
set -o errexit

pip install -r requirements.txt
python manage.py collectstatic --no-input
python manage.py migrate
python manage.py shell -c "
import os
from django.contrib.auth import get_user_model
User = get_user_model()
name = os.environ.get('ADMIN_USERNAME')
password = os.environ.get('ADMIN_PASSWORD')
if name and password and not User.objects.filter(username=name).exists():
    User.objects.create_superuser(username=name, password=password, role='principal')
    print('Principal account created')
"