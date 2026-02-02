import uuid
from django.db import models

class Hito(models.Model):
    """
    Hitos o Milestones de un Proyecto.
    Permiten dividir el proyecto en fases clave.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    proyecto = models.ForeignKey(
        'hr.Proyecto', 
        on_delete=models.CASCADE, 
        related_name='hitos'
    )
    
    nombre = models.CharField(max_length=255)
    descripcion = models.TextField(blank=True, null=True)
    
    fecha_entrega = models.DateField()
    completado = models.BooleanField(default=False)
    
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['fecha_entrega']
        verbose_name = "Hito"
        verbose_name_plural = "Hitos"

    def __str__(self):
        return f"{self.nombre} - {self.proyecto.nombre}"
