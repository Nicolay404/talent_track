"""Signals de la app HR.

Implementa un ejemplo del patron de diseno *Observer* usando
las seniales de Django. Cuando una instancia de ``SolicitudAusencia``
actualiza su estado a APROBADO o RECHAZADO, se registra automaticamente
un evento en ``LogAuditoria`` sin que la vista tenga que llamar
explicitamente a la logica de auditoria.
"""
from django.db.models.signals import post_save
from django.dispatch import receiver

from .models import SolicitudAusencia, EstadoSolicitud
from apps.core.models import LogAuditoria


@receiver(post_save, sender=SolicitudAusencia)
def registrar_cambio_estado_solicitud(sender, instance, created, **kwargs):
    """Registra en auditoria los cambios de estado relevantes.

    Solo se registra cuando:
  - La instancia ya existia (``created`` es False), y
  - El campo ``estado`` se incluyo explicitamente en ``update_fields``
      (por ejemplo, desde las acciones "aprobar" o "rechazar" del
      ``SolicitudAusenciaViewSet``), y
    - El nuevo estado es APROBADO o RECHAZADO.

  Este flujo ejemplifica el patron *Observer*:
  - ``SolicitudAusencia`` actua como *Subject*.
  - Esta funcion actua como *Observer* que "se suscribe" a los
    cambios mediante la senial ``post_save``.
    - Cuando el sujeto emite el evento (se guarda la instancia), el
    observer reacciona creando un ``LogAuditoria`` sin modificar la
    logica de la vista.
    """
  # No registrar nada en la creacion inicial
    if created:
        return

    update_fields = kwargs.get("update_fields")

    # Si se paso update_fields y no incluye "estado", no hacemos nada
    if update_fields is not None and "estado" not in update_fields:
        return

    # Solo nos interesan los cambios hacia estados finales
    if instance.estado not in (EstadoSolicitud.APROBADO, EstadoSolicitud.RECHAZADO):
        return

    LogAuditoria.objects.create(
      empresa_id=instance.empresa_id,
      # Desde la senial no tenemos acceso directo al usuario que realizo
      # la accion; por simplicidad dejamos ``usuario_id`` en None.
        usuario_id=None,
        accion="cambio_estado_solicitud_ausencia",
        entidad="SolicitudAusencia",
        entidad_id=str(instance.id),
        detalles={
            "estado_nuevo": instance.estado,
            "empleado_id": instance.empleado_id,
            "tipo_ausencia_id": instance.tipo_ausencia_id,
        },
        ip=None,
    )


@receiver(post_save, sender="hr.Empleado")
def crear_proceso_onboarding_automatico(sender, instance, created, **kwargs):
    """
    Crea un proceso de onboarding automáticamente cuando se crea un nuevo empleado activo.
    Copia las tareas del template maestro.
    """
    from .models.onboarding import OnboardingProceso, OnboardingTarea, OnboardingTemplate, EstadoOnboarding
    
    if created:
        # 1. Crear el proceso
        proceso = OnboardingProceso.objects.create(
            empleado=instance,
            empresa_id=instance.empresa_id,
            estado=EstadoOnboarding.PENDIENTE
        )
        
        # 2. Copiar tareas del template activo
        tareas_maestras = OnboardingTemplate.objects.filter(es_activo=True)
        
        tareas_crear = []
        for tm in tareas_maestras:
            tareas_crear.append(OnboardingTarea(
                proceso=proceso,
                template=tm,
                titulo=tm.titulo,
                descripcion=tm.descripcion,
                rol_responsable=tm.rol_responsable,
                dia_esperado=tm.dia_sugerido
            ))
            
        if tareas_crear:
            OnboardingTarea.objects.bulk_create(tareas_crear)
            
        # 3. Inicializar progreso
        proceso.recalcular_progreso()
