import uuid
from django.db import models


class EstadoSolicitud(models.TextChoices):
    PENDIENTE = "PENDIENTE", "Pendiente"
    APROBADO = "APROBADO", "Aprobado"
    RECHAZADO = "RECHAZADO", "Rechazado"
    CANCELADO = "CANCELADO", "Cancelado"


class TipoAusencia(models.Model):
    """Catálogo de ausencias (Refactorizado a UUID)."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    empresa_id = models.UUIDField(null=True, blank=True)
    nombre = models.CharField(max_length=150)
    afcta_sueldo = models.BooleanField(default=True, db_column="afecta_sueldo")
    requiere_soporte = models.BooleanField(default=False)
    activo = models.BooleanField(default=True)

    class Meta:
        db_table = "tipo_ausencia"
        indexes = [
            models.Index(fields=["empresa_id", "nombre"], name="idx_tipoausencia_emp_nombre"),
        ]

    def __str__(self) -> str:  # pragma: no cover
        return self.nombre


class FlujoAprobacion(models.TextChoices):
    MANAGER = "MANAGER", "Manager Directo"
    RRHH = "RRHH", "Admin RRHH"


class SolicitudAusencia(models.Model):
    """Petición de ausencia (Unificación total de permisos y ausencias)."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    empresa_id = models.UUIDField()

    empleado = models.ForeignKey(
        "hr.Empleado",
        on_delete=models.CASCADE,
        related_name="solicitudes_ausencia",
    )
    tipo_ausencia = models.ForeignKey(
        "hr.TipoAusencia",
        on_delete=models.PROTECT,
        related_name="solicitudes",
    )

    fecha_inicio = models.DateField()
    fecha_fin = models.DateField()
    dias_habiles = models.IntegerField(default=0)
    motivo = models.TextField(null=True, blank=True)
    estado = models.CharField(
        max_length=20, 
        choices=EstadoSolicitud.choices, 
        default=EstadoSolicitud.PENDIENTE
    )
    adjunto_url = models.CharField(max_length=255, null=True, blank=True)
    
    # Flujo Multinivel
    flujo_actual = models.CharField(
        max_length=20,
        choices=FlujoAprobacion.choices,
        default=FlujoAprobacion.MANAGER
    )
    escalada = models.BooleanField(default=False)

    aprobado_por = models.ForeignKey(
        "users.User",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="solicitudes_gestionadas"
    )
    comentarios_gestion = models.TextField(null=True, blank=True)
    fecha_respuesta = models.DateTimeField(null=True, blank=True)
    creado_el = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "solicitud_ausencia"
        indexes = [
            models.Index(fields=["empresa_id", "empleado"], name="idx_sol_aus_emp_empleado"),
        ]

    def save(self, *args, **kwargs):
        is_new = self.id is None
        # Lógica de flujo inicial
        if is_new:  # Creación
            # Si el solicitante es Manager, salta directo a RRHH
            is_manager = self.empleado.subordinados.exists()
            if is_manager:
                self.flujo_actual = FlujoAprobacion.RRHH
            else:
                self.flujo_actual = FlujoAprobacion.MANAGER
        
        super().save(*args, **kwargs)

        # Logging de auditoría
        try:
            from apps.core.models import LogAuditoria
            LogAuditoria.objects.create(
                empresa_id=self.empresa_id,
                usuario_id=None,
                accion="CREACION" if is_new else "ACTUALIZACION",
                entidad="SolicitudAusencia",
                entidad_id=str(self.id),
                detalles={
                    "modulo": "HR_AUSENCIAS",
                    "info": f"Solicitud {self.tipo_ausencia.nombre} - Estado: {self.estado} - Flujo: {self.flujo_actual}",
                    "legacy_user": f"empleado_{self.empleado_id}"
                }
            )
        except Exception as e:
            print(f"Error logging auditoría: {e}")

    # Métodos de dominio simples
    def calcular_dias_habiles(self) -> int:
        """Calcula y almacena el número de días hábiles (simplificado)."""
        dias = (self.fecha_fin - self.fecha_inicio).days + 1
        self.dias_habiles = dias
        return dias

    def esta_pendiente(self) -> bool:
        return self.estado == EstadoSolicitud.PENDIENTE



class AccionAprobacion(models.TextChoices):
    APROBAR = "APROBAR", "Aprobar"
    RECHAZAR = "RECHAZAR", "Rechazar"


class AprobacionAusencia(models.Model):
    """Historial de aprobaciones/rechazos de solicitudes de ausencia.
    
    Registra cada paso del flujo de aprobación multinivel, permitiendo
    trazabilidad completa de quién aprobó o rechazó una solicitud y por qué.
    """

    id = models.BigAutoField(primary_key=True)
    empresa_id = models.BigIntegerField()
    
    solicitud = models.ForeignKey(
        SolicitudAusencia,
        on_delete=models.CASCADE,
        related_name='aprobaciones',
    )
    
    aprobador = models.ForeignKey(
        'users.User',
        on_delete=models.PROTECT,
        related_name='aprobaciones_realizadas',
    )
    
    accion = models.CharField(max_length=20, choices=AccionAprobacion.choices)
    comentario = models.TextField(null=True, blank=True)
    nivel = models.IntegerField(
        default=1,
        help_text="Nivel de aprobación: 1=Manager, 2=RRHH, 3=Director, etc."
    )
    fecha = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "aprobacion_ausencia"
        indexes = [
            models.Index(fields=["solicitud_id", "nivel"], name="idx_aprob_aus_sol_nivel"),
        ]
        ordering = ['fecha']
    
    def __str__(self) -> str:
        return f"{self.solicitud} - {self.get_accion_display()} por {self.aprobador}"


class SaldoVacaciones(models.Model):
    """Control anual de días de vacaciones por empleado."""

    id = models.BigAutoField(primary_key=True)
    empresa_id = models.UUIDField(null=True, blank=True)

    empleado = models.ForeignKey(
        "hr.Empleado",
        on_delete=models.PROTECT,
        related_name="saldos_vacaciones",
    )
    periodo = models.CharField(max_length=10)
    dias_asignados = models.DecimalField(max_digits=5, decimal_places=2)
    dias_tomados = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    dias_disponibles = models.DecimalField(max_digits=5, decimal_places=2, default=0)

    class Meta:
        db_table = "saldo_vacaciones"
        indexes = [
            models.Index(fields=["empresa_id", "empleado_id", "periodo"], name="idx_saldo_vacaciones"),
        ]

    def recalcular_saldo(self):
        self.dias_disponibles = self.dias_asignados - self.dias_tomados

    def descontar_dias(self, dias):
        self.dias_tomados += dias
        self.recalcular_saldo()

    def __str__(self) -> str:  # pragma: no cover
        return f"Saldo {self.periodo} - {self.empleado}"
