from django.db import models
from django.conf import settings


class EstadoEvaluacion(models.TextChoices):
    BORRADOR = "BORRADOR", "Borrador"
    COMPLETADA = "COMPLETADA", "Completada"


class Evaluacion(models.Model):
    """Evaluación de desempeño tradicional."""

    id = models.BigAutoField(primary_key=True)
    
    # Multitenancy explícito
    empresa_id = models.UUIDField()

    empleado = models.ForeignKey(
        "hr.Empleado",
        on_delete=models.CASCADE,
        related_name="evaluaciones_recibidas",
    )

    evaluador = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name="evaluaciones_realizadas",
    )

    periodo = models.CharField(max_length=20, help_text="Ej: 2026-Q1")
    puntaje_general = models.IntegerField(default=0, help_text="Escala 0-100")
    comentarios = models.TextField(null=True, blank=True)
    
    estado = models.CharField(
        max_length=20,
        choices=EstadoEvaluacion.choices,
        default=EstadoEvaluacion.BORRADOR,
    )

    creado_el = models.DateTimeField(auto_now_add=True)
    actualizado_el = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "hr_evaluacion"
        verbose_name = "Evaluación de Desempeño"
        verbose_name_plural = "Evaluaciones de Desempeño"
        ordering = ["-periodo", "-puntaje_general"]

    def __str__(self):
        return f"Evaluación {self.empleado.get_nombre_completo()} - {self.periodo}"
