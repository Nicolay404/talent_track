import uuid
from django.db import models
from django.conf import settings

class SupportTicket(models.Model):
    PRIORIDAD_CHOICES = [
        ('baja', 'Baja'),
        ('media', 'Media'),
        ('alta', 'Alta'),
    ]
    
    ESTADO_CHOICES = [
        ('abierto', 'Abierto'),
        ('en_progreso', 'En Progreso'),
        ('cerrado', 'Cerrado'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    # Multitenancy
    empresa = models.ForeignKey(
        'companies.Empresa',
        on_delete=models.CASCADE,
        related_name='tickets_soporte'
    )
    
    titulo = models.CharField(max_length=255)
    descripcion = models.TextField()
    
    prioridad = models.CharField(
        max_length=20, 
        choices=PRIORIDAD_CHOICES, 
        default='media'
    )
    
    estado = models.CharField(
        max_length=20, 
        choices=ESTADO_CHOICES, 
        default='abierto'
    )
    
    solicitante = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='tickets_creados'
    )
    
    fecha_creacion = models.DateTimeField(auto_now_add=True)
    fecha_actualizacion = models.DateTimeField(auto_now=True)

    # Campos adicionales para resolución de tickets
    adjunto_url = models.URLField(max_length=500, null=True, blank=True)
    observaciones = models.TextField(null=True, blank=True)

    class Meta:
        db_table = 'support_ticket'
        ordering = ['-fecha_creacion']

    def __str__(self):
        return f"#{self.id} - {self.titulo}"
