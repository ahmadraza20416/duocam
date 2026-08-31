"""
Camera app configuration.
"""
from django.apps import AppConfig


class CameraConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "apps.camera"
    verbose_name = "Camera"

    def ready(self):
        """Import signals or perform startup tasks."""
        pass
