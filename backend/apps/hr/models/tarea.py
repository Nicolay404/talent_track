import uuid
from django.db import models
from django.utils import timezone

class Tarea(models.Model):
    """
    Modelo de tareas refactorizado.
    Soporta tareas independientes o vinculadas a Proyectos.
    """
    PRIORIDAD_BAJA = 'baja'
    PRIORIDAD_MEDIA = 'media'
    PRIORIDAD_ALTA = 'alta'
    
    PRIORIDAD_CHOICES = [
        (PRIORIDAD_BAJA, 'Baja'),
        (PRIORIDAD_MEDIA, 'Media'),
        (PRIORIDAD_ALTA, 'Alta'),
    ]
    
    ESTADO_PENDIENTE = 'pendiente'
    ESTADO_EN_PROGRESO = 'en_progreso'
    ESTADO_COMPLETADA = 'completada'
    ESTADO_CANCELADA = 'cancelada'
    
    ESTADO_CHOICES = [
        (ESTADO_PENDIENTE, 'Pendiente'),
        (ESTADO_EN_PROGRESO, 'En Progreso'),
        (ESTADO_COMPLETADA, 'Completada'),
        (ESTADO_CANCELADA, 'Cancelada'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    empresa = models.ForeignKey(
        'companies.Empresa',
        on_delete=models.CASCADE,
        related_name='tareas_hr',
        db_column='empresa_id'
    )
    
    # Vinculación opcional a Proyecto (Requerimiento 3)
    proyecto = models.ForeignKey(
        'hr.Proyecto', 
        on_delete=models.CASCADE, 
        null=True, 
        blank=True, 
        related_name='tareas'
    )
    
    titulo = models.CharField(max_length=255, default='Sin título')
    descripcion = models.TextField(blank=True, null=True)
    
    # [NOTA ARCHITECT] Se recomienda Empleado, pero se mantiene User para compatibilidad si es necesario.
    # Aquí usamos User como en el modelo original de rrhh.
    asignado_a = models.ForeignKey(
        'users.User',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='tareas_asignadas_hr',
        db_column='asignado_a_id'
    )
    creado_por = models.ForeignKey(
        'users.User',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='tareas_creadas_hr',
        db_column='creado_por_id'
    )
    
    prioridad = models.CharField(
        max_length=20, 
        choices=PRIORIDAD_CHOICES, 
        default=PRIORIDAD_MEDIA
    )
    estado = models.CharField(
        max_length=20, 
        choices=ESTADO_CHOICES, 
        default=ESTADO_PENDIENTE
    )
    
    progreso = models.IntegerField(default=0)
    fecha_vencimiento = models.DateField(null=True, blank=True)
    
    creado_el = models.DateTimeField(default=timezone.now, editable=False)
    actualizado_el = models.DateTimeField(auto_now=True)

    # [COMPATIBILIDAD FRONTEND]
    @property
    def title(self):
        return self.titulo
    
    @property
    def description(self):
        return self.descripcion
    
    @property
    def assignedTo(self):
        return self.asignado_a
    
    @property
    def createdBy(self):
        return self.creado_por
    
    @property
    def priority(self):
        return self.prioridad
    
    @property
    def status(self):
        return self.estado
    
    @property
    def dueDate(self):
        return self.fecha_vencimiento

    class Meta:
        db_table = 'tarea_hr'  # Cambiado para evitar conflicto con la tabla legacy mientras se migra
        verbose_name = 'Tarea'
        verbose_name_plural = 'Tareas'
        indexes = [
            models.Index(fields=['empresa', 'estado'], name='idx_tarea_hr_emp_est'),
        ]

    def __str__(self):
        return self.titulo
