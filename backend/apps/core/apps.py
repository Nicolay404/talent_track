from django.apps import AppConfig


class CoreConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'apps.core'

    def ready(self):  # pragma: no cover - configuración de arranque
        # Importar señales para que se registren al iniciar la app
        from . import signals  # noqa: F401