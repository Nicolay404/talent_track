from django.db.models.signals import post_save
from django.dispatch import receiver
from django.utils import timezone

from apps.core.models import LogAuditoria, ConfiguracionSistema


@receiver(post_save, sender=ConfiguracionSistema)
def registrar_cambio_configuracion_sistema(sender, instance: ConfiguracionSistema, created: bool, **kwargs):
    """Registra en LogAuditoria los cambios en ConfiguracionSistema.

    - No elimina ni modifica datos, solo deja traza de la operación.
    - Usa la clave de configuración como entidad lógica.
    - El usuario se establece a partir de ``actualizado_por`` si está definido.
    """

    # Solo nos interesa cuando se actualiza una configuración existente
    # (para creaciones iniciales de claves podría no ser necesario registrar).
    if created:
        return

    user = getattr(instance, "actualizado_por", None)

    LogAuditoria.objects.create(
        empresa_id=getattr(user, "empresa_id", None) if user else None,
        usuario_id=user.id if user else None,
        accion="UPDATE_CONFIG",
        entidad="ConfiguracionSistema",
        entidad_id=str(instance.clave),
        detalles={
            "clave": instance.clave,
            "categoria": instance.categoria,
            "tipo": instance.tipo,
            "es_publico": instance.es_publico,
            "actualizado_el": timezone.now().isoformat(),
        },
        ip=None,
    )
