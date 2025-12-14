from django.db import models
from django.utils import timezone
import uuid


class Empleado(models.Model):
    """Modelo de empleado para gestión de RRHH."""
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    usuario = models.OneToOneField(
        'users.User',
        on_delete=models.CASCADE,
        related_name='empleado',
        db_column='usuario_id'
    )
    empresa = models.ForeignKey(
        'companies.Empresa',
        on_delete=models.CASCADE,
        related_name='empleados',
        db_column='empresa_id'
    )
    nombres = models.CharField(max_length=150, db_column='nombres')
    apellidos = models.CharField(max_length=150, db_column='apellidos')
    telefono = models.CharField(max_length=20, blank=True, null=True, db_column='telefono')
    direccion = models.TextField(blank=True, null=True, db_column='direccion')
    fecha_nacimiento = models.DateField(blank=True, null=True, db_column='fecha_nacimiento')
    fecha_contratacion = models.DateField(blank=True, null=True, db_column='fecha_contratacion')
    salario = models.DecimalField(max_digits=12, decimal_places=2, blank=True, null=True, db_column='salario')
    puesto = models.ForeignKey(
        'companies.Puesto',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='empleados',
        db_column='puesto_id'
    )
    estado = models.CharField(max_length=20, default='activo', db_column='estado')
    creado_el = models.DateTimeField(default=timezone.now, editable=False, db_column='creado_el')

    class Meta:
        db_table = 'empleado'
        indexes = [
            models.Index(fields=['empresa'], name='idx_empleado_empresa'),
        ]

    def __str__(self):
        return f"{self.nombres} {self.apellidos}"


class RegistroAsistencia(models.Model):
    """Modelo de registro de asistencia."""
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    empleado = models.ForeignKey(
        Empleado,
        on_delete=models.CASCADE,
        related_name='asistencias',
        db_column='empleado_id'
    )
    fecha = models.DateField(db_column='fecha')
    hora_entrada = models.TimeField(blank=True, null=True, db_column='hora_entrada')
    hora_salida = models.TimeField(blank=True, null=True, db_column='hora_salida')
    observaciones = models.TextField(blank=True, null=True, db_column='observaciones')
    creado_el = models.DateTimeField(default=timezone.now, editable=False, db_column='creado_el')

    class Meta:
        db_table = 'registro_asistencia'
        indexes = [
            models.Index(fields=['empleado', 'fecha'], name='idx_asistencia_emp_fecha'),
        ]

    def __str__(self):
        return f"{self.empleado} - {self.fecha}"


class SolicitudPermiso(models.Model):
    """Modelo de solicitud de permisos/vacaciones."""
    
    TIPO_CHOICES = [
        ('vacaciones', 'Vacaciones'),
        ('permiso', 'Permiso'),
        ('licencia_medica', 'Licencia Médica'),
        ('calamidad', 'Calamidad Doméstica'),
    ]
    
    ESTADO_CHOICES = [
        ('pendiente', 'Pendiente'),
        ('aprobado', 'Aprobado'),
        ('rechazado', 'Rechazado'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    empleado = models.ForeignKey(
        Empleado,
        on_delete=models.CASCADE,
        related_name='solicitudes',
        db_column='empleado_id'
    )
    tipo_solicitud = models.CharField(max_length=50, choices=TIPO_CHOICES, db_column='tipo_solicitud')
    fecha_solicitud = models.DateField(default=timezone.now, db_column='fecha_solicitud')
    fecha_inicio = models.DateField(db_column='fecha_inicio')
    fecha_fin = models.DateField(db_column='fecha_fin')
    dias_solicitados = models.IntegerField(db_column='dias_solicitados')
    razon = models.TextField(db_column='razon')
    estado = models.CharField(max_length=20, choices=ESTADO_CHOICES, default='pendiente', db_column='estado')
    aprobado_por = models.ForeignKey(
        'users.User',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='solicitudes_aprobadas',
        db_column='aprobado_por_id'
    )
    fecha_respuesta = models.DateTimeField(blank=True, null=True, db_column='fecha_respuesta')
    creado_el = models.DateTimeField(default=timezone.now, editable=False, db_column='creado_el')

    class Meta:
        db_table = 'solicitud_permiso'
        indexes = [
            models.Index(fields=['empleado', 'estado'], name='idx_solicitud_emp_estado'),
        ]

    def __str__(self):
        return f"{self.empleado} - {self.tipo_solicitud} - {self.estado}"


class Tarea(models.Model):
    """Modelo de tareas."""
    
    PRIORIDAD_CHOICES = [
        ('Low', 'Baja'),
        ('Medium', 'Media'),
        ('High', 'Alta'),
    ]
    
    ESTADO_CHOICES = [
        ('Pending', 'Pendiente'),
        ('In Progress', 'En Progreso'),
        ('Completed', 'Completada'),
        ('Cancelled', 'Cancelada'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    empresa = models.ForeignKey(
        'companies.Empresa',
        on_delete=models.CASCADE,
        related_name='tareas',
        db_column='empresa_id'
    )
    title = models.CharField(max_length=255, db_column='titulo')
    description = models.TextField(blank=True, null=True, db_column='descripcion')
    assignedTo = models.ForeignKey(
        'users.User',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='tareas_asignadas',
        db_column='asignado_a_id'
    )
    createdBy = models.ForeignKey(
        'users.User',
        on_delete=models.CASCADE,
        related_name='tareas_creadas',
        db_column='creado_por_id'
    )
    priority = models.CharField(max_length=20, choices=PRIORIDAD_CHOICES, default='Medium', db_column='prioridad')
    status = models.CharField(max_length=20, choices=ESTADO_CHOICES, default='Pending', db_column='estado')
    dueDate = models.DateField(db_column='fecha_vencimiento')
    createdAt = models.DateTimeField(default=timezone.now, editable=False, db_column='creado_el')
    updatedAt = models.DateTimeField(auto_now=True, db_column='actualizado_el')

    class Meta:
        db_table = 'tarea'
        indexes = [
            models.Index(fields=['empresa', 'status'], name='idx_tarea_emp_estado'),
            models.Index(fields=['assignedTo'], name='idx_tarea_asignado'),
        ]

    def __str__(self):
        return self.title


class Documento(models.Model):
    """Modelo de documentos."""
    
    TIPO_CHOICES = [
        ('contrato', 'Contrato'),
        ('nomina', 'Nómina'),
        ('certificado', 'Certificado'),
        ('politica', 'Política'),
        ('otro', 'Otro'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    empresa = models.ForeignKey(
        'companies.Empresa',
        on_delete=models.CASCADE,
        related_name='documentos',
        db_column='empresa_id'
    )
    empleado = models.ForeignKey(
        Empleado,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='documentos',
        db_column='empleado_id'
    )
    nombre = models.CharField(max_length=255, db_column='nombre')
    tipo = models.CharField(max_length=50, choices=TIPO_CHOICES, db_column='tipo')
    archivo_url = models.CharField(max_length=512, db_column='archivo_url')
    descripcion = models.TextField(blank=True, null=True, db_column='descripcion')
    subido_por = models.ForeignKey(
        'users.User',
        on_delete=models.SET_NULL,
        null=True,
        related_name='documentos_subidos',
        db_column='subido_por_id'
    )
    creado_el = models.DateTimeField(default=timezone.now, editable=False, db_column='creado_el')

    class Meta:
        db_table = 'documento'
        indexes = [
            models.Index(fields=['empresa'], name='idx_documento_empresa'),
            models.Index(fields=['empleado'], name='idx_documento_empleado'),
        ]

    def __str__(self):
        return self.nombre
