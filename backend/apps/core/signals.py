from django.contrib.auth.signals import user_logged_in, user_login_failed
from django.db.models.signals import post_save
from django.dispatch import receiver
from django.utils import timezone

from apps.core.models import LogAuditoria, ConfiguracionSistema
from apps.users.models import User


@receiver(user_logged_in)
def log_user_login(sender, request, user, **kwargs):
    """Registra un evento de LOGIN exitoso."""
    LogAuditoria.objects.create(
        empresa_id=user.empresa_id,
        usuario_id=user.id,
        accion="LOGIN",
        entidad="User",
        entidad_id=str(user.id),
        detalles={"email": user.email},
        ip=request.META.get('REMOTE_ADDR') if request else None
    )


@receiver(user_login_failed)
def log_user_login_failed(sender, credentials, request, **kwargs):
    """Registra un evento de LOGIN_FALLIDO."""
    LogAuditoria.objects.create(
        accion="LOGIN_FALLIDO",
        entidad="User",
        detalles={"intentado": credentials},
        ip=request.META.get('REMOTE_ADDR') if request else None
    )


@receiver(post_save, sender=User)
def log_user_save(sender, instance, created, **kwargs):
    """Registra la creación (CREAR) o edición (EDITAR) de un usuario."""
    accion = "CREAR" if created else "EDITAR"
    LogAuditoria.objects.create(
        empresa_id=instance.empresa_id,
        usuario_id=instance.id,
        accion=accion,
        entidad="User",
        entidad_id=str(instance.id),
        detalles={
            "email": instance.email,
            "username": instance.username,
            "estado": instance.estado
        }
    )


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
