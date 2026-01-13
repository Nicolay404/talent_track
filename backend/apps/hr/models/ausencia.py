from django.db import models


class EstadoSolicitud(models.TextChoices):
    PENDIENTE = "PENDIENTE", "Pendiente"
    APROBADO = "APROBADO", "Aprobado"
    RECHAZADO = "RECHAZADO", "Rechazado"
    CANCELADO = "CANCELADO", "Cancelado"


class TipoAusencia(models.Model):
    """Catálogo de ausencias.

    Dominio:
    - id: Long, PK
    - nombre: string
    - afecta_sueldo: boolean (remunerada)
    - requiere_soporte: boolean
    - activo: boolean (para soft-delete lógico)
    """

    id = models.BigAutoField(primary_key=True)

    empresa_id = models.BigIntegerField()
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


class SolicitudAusencia(models.Model):
    """Petición de ausencia.

    Dominio:
    - id: Long, PK
    - fechaInicio: fecha
    - fechaFin: fecha
    - estado: EstadoSolicitud, obligatorio

    Relaciones:
    - empleado: Empleado (N–1, obligatorio)
    - tipoAusencia: TipoAusencia (N–1, obligatorio)

    Reglas:
    - La aprobación se maneja fuera de la entidad.
    """

    id = models.BigAutoField(primary_key=True)

    empresa_id = models.BigIntegerField()

    empleado = models.ForeignKey(
        "hr.Empleado",
        on_delete=models.PROTECT,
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
    estado = models.CharField(max_length=20, choices=EstadoSolicitud.choices)
    adjunto_url = models.CharField(max_length=255, null=True, blank=True)
    flujo_actual = models.IntegerField(default=0)

    class Meta:
        db_table = "solicitud_ausencia"
        indexes = [
            models.Index(fields=["empresa_id", "empleado_id"], name="idx_sol_aus_emp_empleado"),
        ]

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
    empresa_id = models.BigIntegerField()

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
        return f"Solicitud {self.id} - {self.empleado}"
