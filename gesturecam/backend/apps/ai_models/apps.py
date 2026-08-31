"""
AI Models app configuration.
Initializes the ModelRegistry singleton at startup.
"""
import logging
from django.apps import AppConfig

logger = logging.getLogger(__name__)


class AIModelsConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "apps.ai_models"
    verbose_name = "AI Models"

    def ready(self):
        """Initialize AI model registry on Django startup."""
        try:
            from .registry import ModelRegistry

            ModelRegistry.initialize()
            logger.info("AI ModelRegistry initialized successfully")
        except Exception as e:
            logger.warning(f"AI ModelRegistry initialization failed: {e}")
            logger.warning("AI features will be unavailable")
