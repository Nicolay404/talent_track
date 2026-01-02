from django.db import models
from django.utils import timezone
import uuid


class MotivoMovimiento(models.TextChoices):
    PROMOCION = "PROMOCION", "Promoción"
    TRANSFERENCIA = "TRANSFERENCIA", "Transferencia"
    REESTRUCTURACION = "REESTRUCTURACION", "Reestructuración"
    DEGRADACION = "DEGRADACION", "Degradación"
    ROTACION = "ROTACION", "Rotación"
    CAMBIO_FUNCIONES = "CAMBIO_FUNCIONES", "Cambio de Funciones"
    OTRO = "OTRO", "Otro"


class HistorialPuesto(models.Model):
    """Registro histórico de cambios de puesto de un empleado.
    
    Permite rastrear toda la trayectoria laboral del empleado dentro
    de la empresa, incluyendo promociones, transferencias y cambios
    de área.
    """
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    empresa_id = models.BigIntegerField()
    
    empleado = models.ForeignKey(
        'hr.Empleado',
        on_delete=models.CASCADE,
        related_name='historial_puestos',
    )
    
    puesto_anterior = models.ForeignKey(
        'hr.Puesto',
        on_delete=models.PROTECT,
        related_name='historiales_salida',
        null=True,
        blank=True,
        db_column='puesto_anterior_id'
    )
    
    puesto_nuevo = models.ForeignKey(
        'hr.Puesto',
        on_delete=models.PROTECT,
        related_name='historiales_entrada',
        db_column='puesto_nuevo_id'
    )
    
    sucursal_anterior = models.ForeignKey(
        'companies.Sucursal',
        on_delete=models.PROTECT,
        related_name='historiales_salida',
        null=True,
        blank=True,
        db_column='sucursal_anterior_id'
    )
    
    sucursal_nueva = models.ForeignKey(
        'companies.Sucursal',
        on_delete=models.PROTECT,
        related_name='historiales_entrada',
        db_column='sucursal_nueva_id'
    )
    
    fecha_cambio = models.DateField()
    fecha_efectiva = models.DateField(
        help_text="Fecha en que el cambio se hace efectivo (puede ser futura)"
    )
    
    motivo = models.CharField(max_length=30, choices=MotivoMovimiento.choices)
    descripcion = models.TextField(blank=True, null=True)
    
    salario_anterior = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        null=True,
        blank=True
    )
    salario_nuevo = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        null=True,
        blank=True
    )
    
    aprobado_por = models.ForeignKey(
        'users.User',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='movimientos_aprobados',
        db_column='aprobado_por_id'
    )
    
    documento_soporte = models.CharField(
        max_length=512,
        blank=True,
        null=True,
        help_text="URL del documento de respaldo (memorando, acta, etc.)"
    )
    
    activo = models.BooleanField(
        default=True,
        help_text="False si el movimiento fue cancelado o revertido"
    )
    
    creado_por = models.ForeignKey(
        'users.User',
        on_delete=models.SET_NULL,
        null=True,
        related_name='movimientos_creados',
        db_column='creado_por_id'
    )
    creado_el = models.DateTimeField(default=timezone.now, editable=False)
    
    class Meta:
        db_table = "historial_puesto"
        indexes = [
            models.Index(fields=["empresa_id", "empleado_id"], name="idx_hist_puesto_emp"),
            models.Index(fields=["fecha_cambio"], name="idx_hist_puesto_fecha"),
        ]
        ordering = ['-fecha_cambio']
        verbose_name = "Historial de Puesto"
        verbose_name_plural = "Historiales de Puestos"
    
    def __str__(self) -> str:
        if self.puesto_anterior:
            return f"{self.empleado} - {self.puesto_anterior.nombre} → {self.puesto_nuevo.nombre}"
        return f"{self.empleado} - Nuevo: {self.puesto_nuevo.nombre}"
