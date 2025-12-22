from django.apps import AppConfig


class HrConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "apps.hr"
    label = "hr"

    def ready(self):
        """Registra las signals de la app HR.

        Al importar ``apps.hr.signals`` se conectan los *receivers* que
        implementan el patrn de diseo Observer para ``SolicitudAusencia``.
        """
        from . import signals  # noqa: F401

