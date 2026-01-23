import uuid
from django.db import models
from django.utils import timezone

class EstadoProyecto(models.TextChoices):
    PLANIFICADO = "PLANIFICADO", "Planificado"
    EN_CURSO = "EN_CURSO", "En Curso"
    FINALIZADO = "FINALIZADO", "Finalizado"

class Proyecto(models.Model):
    """
    Modelo de Gestión de Proyectos.
    Aislado por empresa y con equipos asignados.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    nombre = models.CharField(max_length=255)
    descripcion = models.TextField(blank=True, null=True)
    
    fecha_inicio = models.DateField()
    fecha_fin = models.DateField(blank=True, null=True)
    
    estado = models.CharField(
        max_length=20, 
        choices=EstadoProyecto.choices, 
        default=EstadoProyecto.PLANIFICADO
    )
    
    # Multitenancy estricto
    empresa = models.ForeignKey(
        'companies.Empresa', 
        on_delete=models.CASCADE, 
        related_name='proyectos'
    )
    
    # Gestión de Equipos
    lider = models.ForeignKey(
        'hr.Empleado', 
        on_delete=models.SET_NULL, 
        null=True, 
        related_name='proyectos_liderados'
    )
    
    miembros = models.ManyToManyField(
        'hr.Empleado', 
        related_name='proyectos_participacion',
        blank=True
    )

    creado_el = models.DateTimeField(auto_now_add=True)
    actualizado_el = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'proyecto'
        verbose_name = 'Proyecto'
        verbose_name_plural = 'Proyectos'
        ordering = ['-fecha_inicio']

    def __str__(self):
        return f"{self.nombre} ({self.empresa.razon_social})"
