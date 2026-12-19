import os

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand


class Command(BaseCommand):
    help = "Create the first moderator from MODERATOR_* env vars (skips if not set or already exists)."

    def handle(self, *args, **options):
        username = os.environ.get("MODERATOR_USERNAME")
        email = os.environ.get("MODERATOR_EMAIL")
        password = os.environ.get("MODERATOR_PASSWORD")

        if not (username and email and password):
            self.stdout.write("MODERATOR_* env vars not set, skipping.")
            return

        User = get_user_model()
        if User.objects.filter(username=username).exists():
            self.stdout.write(f"Moderator '{username}' already exists.")
            return

        User.objects.create_user(
            username=username,
            email=email,
            password=password,
            role=User.Role.MODERATOR,
            is_staff=True,
        )
        self.stdout.write(self.style.SUCCESS(f"Moderator '{username}' created."))
