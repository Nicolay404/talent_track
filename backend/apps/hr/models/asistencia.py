from django.db import models
import uuid


class TipoEventoAsistencia(models.TextChoices):
    CHECK_IN = "CHECK_IN", "Check in"
    CHECK_OUT = "CHECK_OUT", "Check out"
    PAUSA_IN = "PAUSA_IN", "Pausa inicio"
    PAUSA_OUT = "PAUSA_OUT", "Pausa fin"


class FuenteMarcacion(models.TextChoices):
    APP = "APP", "App"
    WEB = "WEB", "Web"
    LECTOR = "LECTOR", "Lector"


class Turno(models.Model):
    """Horario teórico de trabajo.

    Dominio:
    - id: Long, PK
    - empresa_id: UUID
    - nombre: string (ej: "Oficina Mañana")
    - hora_entrada: TimeField
    - hora_salida: TimeField
    - tolerancia_minutos: IntegerField, default=15
    """

    id = models.BigAutoField(primary_key=True)

    empresa_id = models.UUIDField()
    nombre = models.CharField(max_length=100)
    hora_entrada = models.TimeField()
    hora_salida = models.TimeField()
    dias_semana = models.JSONField(default=list)
    tolerancia_minutos = models.IntegerField(default=15)
    requiere_gps = models.BooleanField(default=False)
    requiere_foto = models.BooleanField(default=False)

    class Meta:
        db_table = "turno"
        indexes = [
            models.Index(fields=["empresa_id"], name="idx_turno_empresa"),
        ]

    def duracion_horas(self) -> float:
        """Duración aproximada en horas."""
        from datetime import datetime, date

        inicio_dt = datetime.combine(date.today(), self.hora_entrada)
        fin_dt = datetime.combine(date.today(), self.hora_salida)
        
        # Manejo de turnos que cruzan la medianoche
        if fin_dt < inicio_dt:
            from datetime import timedelta
            fin_dt += timedelta(days=1)
            
        delta = fin_dt - inicio_dt
        return delta.total_seconds() / 3600.0

    def __str__(self) -> str:  # pragma: no cover
        return self.nombre


class EventoAsistencia(models.Model):
    """Registro de marcación.

    Dominio:
    - id: Long, PK
    - fechaHora: datetime, obligatorio
    - tipo: TipoEventoAsistencia, obligatorio
    - fuente: FuenteMarcacion, obligatorio
    - latitud: número, opcional
    - longitud: número, opcional

    Relaciones:
    - empleado: Empleado (N–1, obligatorio)
    """

    id = models.BigAutoField(primary_key=True)

    empresa_id = models.UUIDField()

    empleado = models.ForeignKey(
        "hr.Empleado",
        on_delete=models.PROTECT,
        related_name="eventos_asistencia",
    )

    tipo = models.CharField(max_length=20, choices=TipoEventoAsistencia.choices)
    registrado_el = models.DateTimeField(db_column="fecha_hora")
    fuente = models.CharField(max_length=20, choices=FuenteMarcacion.choices)
    gps_lat = models.DecimalField(
        max_digits=10,
        decimal_places=6,
        null=True,
        blank=True,
        db_column="latitud",
    )
    gps_lng = models.DecimalField(
        max_digits=10,
        decimal_places=6,
        null=True,
        blank=True,
        db_column="longitud",
    )
    dentro_geocerca = models.BooleanField(default=True)
    foto = models.ImageField(upload_to="asistencias/", null=True, blank=True)
    foto_url = models.CharField(max_length=255, null=True, blank=True)
    ip = models.CharField(max_length=64, null=True, blank=True)
    observacion = models.TextField(null=True, blank=True)

    class Meta:
        db_table = "evento_asistencia"
        indexes = [
            models.Index(fields=["empresa_id", "empleado_id"], name="idx_evento_emp_empleado"),
        ]

    def __str__(self) -> str:  # pragma: no cover
        return f"Evento {self.id} - {self.empleado}"


class JornadaCalculada(models.Model):
    """Resultado diario de asistencia.

    Dominio:
    - id: Long, PK
    - fecha: fecha, obligatorio
    - horasTrabajadas: número
    - minutosTardanza: número
    - horasExtra: número

    Relaciones:
    - empleado: Empleado (N–1, obligatorio)

    Restricción:
    - ÚNICA por (empleado, fecha)
    """

    id = models.BigAutoField(primary_key=True)

    empresa_id = models.UUIDField()

    empleado = models.ForeignKey(
        "hr.Empleado",
        on_delete=models.PROTECT,
        related_name="jornadas_calculadas",
    )

    fecha = models.DateField()
    hora_primera_entrada = models.DateTimeField(null=True, blank=True)
    hora_ultimo_salida = models.DateTimeField(null=True, blank=True)
    minutos_trabajados = models.IntegerField(default=0)
    minutos_tardanza = models.IntegerField(default=0)
    minutos_extra = models.IntegerField(default=0)
    estado = models.CharField(max_length=20, default="completo")

    class Meta:
        db_table = "jornada_calculada"
        constraints = [
            models.UniqueConstraint(
                fields=["empleado", "fecha"],
                name="uq_jornada_empleado_fecha",
            )
        ]
        indexes = [
            models.Index(fields=["empresa_id", "empleado_id"], name="idx_jornada_emp_empleado"),
        ]

    @classmethod
    def actualizar_jornada(cls, empleado, fecha):
        """
        Calcula o actualiza la jornada para un empleado y fecha específicos 
        basándose en los EventoAsistencia existentes.
        """
        eventos = EventoAsistencia.objects.filter(
            empleado=empleado,
            registrado_el__date=fecha
        ).order_by('registrado_el')

        if not eventos.exists():
            cls.objects.filter(empleado=empleado, fecha=fecha).delete()
            return None

        primera_entrada = eventos.filter(tipo=TipoEventoAsistencia.CHECK_IN).first()
        ultima_salida = eventos.filter(tipo=TipoEventoAsistencia.CHECK_OUT).last()

        # Si no hay entrada siquiera, no podemos calcular jornada
        if not primera_entrada:
            return None

        # Datos básicos
        minutos_trabajados = 0
        if ultima_salida:
            delta = ultima_salida.registrado_el - primera_entrada.registrado_el
            minutos_trabajados = int(delta.total_seconds() / 60)

        # Cálculo de tardanza (simplificado: primer turno asignado)
        minutos_tardanza = 0
        turno = empleado.turnos.first()
        if turno and primera_entrada.tipo == TipoEventoAsistencia.CHECK_IN:
            from datetime import datetime, time
            from django.utils.timezone import make_aware, get_current_timezone
            hora_esperada = turno.hora_entrada
            
            # Solo si la marcación es posterior a la hora esperada + tolerancia
            dt_esperado = make_aware(datetime.combine(fecha, hora_esperada), get_current_timezone())
            dt_marcado = primera_entrada.registrado_el
            
            # Añadir tolerancia
            from datetime import timedelta
            dt_limite = dt_esperado + timedelta(minutes=turno.tolerancia_minutos)
            
            if dt_marcado > dt_limite:
                delta_tardanza = dt_marcado - dt_esperado
                minutos_tardanza = int(delta_tardanza.total_seconds() / 60)

        jornada, created = cls.objects.update_or_create(
            empleado=empleado,
            fecha=fecha,
            defaults={
                'empresa_id': empleado.empresa_id,
                'hora_primera_entrada': primera_entrada.registrado_el,
                'hora_ultimo_salida': ultima_salida.registrado_el if ultima_salida else None,
                'minutos_trabajados': minutos_trabajados,
                'minutos_tardanza': minutos_tardanza,
                'estado': 'completo' if ultima_salida else 'en_progreso'
            }
        )
        return jornada


class AsignacionTurno(models.Model):
    """Asignación de un turno a un empleado en un rango de fechas."""

    id = models.BigAutoField(primary_key=True)
    empresa_id = models.UUIDField()

    empleado = models.ForeignKey(
        "hr.Empleado",
        on_delete=models.PROTECT,
        related_name="asignaciones_turno",
    )
    turno = models.ForeignKey(
        "hr.Turno",
        on_delete=models.PROTECT,
        related_name="asignaciones",
    )

    fecha_inicio = models.DateField()
    fecha_fin = models.DateField(null=True, blank=True)
    es_rotativo = models.BooleanField(default=False)

    class Meta:
        db_table = "asignacion_turno"
        indexes = [
            models.Index(fields=["empresa_id", "empleado_id"], name="idx_asignacion_turno_emp"),
        ]

    def __str__(self) -> str:  # pragma: no cover
        return f"Asignación {self.turno} - {self.empleado}"


class DispositivoEmpleado(models.Model):
    """Dispositivo autorizado para registrar asistencia."""

    id = models.BigAutoField(primary_key=True)
    empresa_id = models.UUIDField()

    empleado = models.ForeignKey(
        "hr.Empleado",
        on_delete=models.PROTECT,
        related_name="dispositivos",
    )
    tipo = models.CharField(max_length=20)
    device_uid = models.CharField(max_length=120, unique=True)
    ultimo_uso_el = models.DateTimeField(null=True, blank=True)
    activo = models.BooleanField(default=True)

    class Meta:
        db_table = "dispositivo_empleado"
        indexes = [
            models.Index(fields=["empresa_id", "empleado_id"], name="idx_disp_emp_empleado"),
        ]

    def __str__(self) -> str:  # pragma: no cover
        return f"{self.tipo} - {self.device_uid}"
