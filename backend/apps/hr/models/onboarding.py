from django.db import models
from django.utils import timezone


class EstadoOnboarding(models.TextChoices):
    PENDIENTE = "PENDIENTE", "Pendiente"
    EN_PROGRESO = "EN_PROGRESO", "En Progreso"
    COMPLETADO = "COMPLETADO", "Completado"


class OnboardingProceso(models.Model):
    """Proceso de inducción y onboarding de un empleado."""

    id = models.BigAutoField(primary_key=True)
    
    # Multitenancy explícito
    empresa_id = models.UUIDField()

    empleado = models.ForeignKey(
        "hr.Empleado",
        on_delete=models.CASCADE,
        related_name="procesos_onboarding",
    )

    estado = models.CharField(
        max_length=20,
        choices=EstadoOnboarding.choices,
        default=EstadoOnboarding.PENDIENTE,
    )

    progreso = models.IntegerField(default=0, help_text="Porcentaje de progreso (0-100)")
    
    tareas_completadas = models.IntegerField(default=0)
    total_tareas = models.IntegerField(default=0)

    fecha_inicio = models.DateField(default=timezone.now)
    fecha_fin = models.DateField(null=True, blank=True)

    creado_el = models.DateTimeField(auto_now_add=True)
    actualizado_el = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "hr_onboarding_proceso"
        verbose_name = "Proceso de Onboarding"
        verbose_name_plural = "Procesos de Onboarding"
        ordering = ["-creado_el"]

    def __str__(self):
        return f"Onboarding - {self.empleado.get_nombre_completo()}"

    def save(self, *args, **kwargs):
        # Asegurar que el empresa_id sea el mismo que el del empleado
        if not self.empresa_id and self.empleado:
            self.empresa_id = self.empleado.empresa_id
        
        # Recalcular progreso si hay tareas definidas
        if self.total_tareas > 0:
            self.progreso = int((self.tareas_completadas / self.total_tareas) * 100)
        
        # Actualizar estado si el progreso llega al 100%
        if self.progreso == 100 and self.estado != EstadoOnboarding.COMPLETADO:
            self.estado = EstadoOnboarding.COMPLETADO
            if not self.fecha_fin:
                self.fecha_fin = timezone.now().date()
        
        super().save(*args, **kwargs)
