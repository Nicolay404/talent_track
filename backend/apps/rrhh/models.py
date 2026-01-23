from django.db import models
from django.utils import timezone
import uuid


class Empleado(models.Model):
    """Modelo de empleado para gestión de RRHH (LEGACY - usar hr.Empleado).
    Mantenido temporalmente para compatibilidad con datos históricos.
    """
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    # Relación obligatoria con el usuario de sistema
    usuario = models.OneToOneField(
        'users.User',
        on_delete=models.CASCADE,
        related_name='empleado_legacy',
        db_column='usuario_id'
    )
    # Empresa a la que pertenece el empleado
    empresa = models.ForeignKey(
        'companies.Empresa',
        on_delete=models.CASCADE,
        related_name='empleados_legacy',
        db_column='empresa_id'
    )
    nombres = models.CharField(max_length=150, db_column='nombres')
    apellidos = models.CharField(max_length=150, db_column='apellidos')
    telefono = models.CharField(max_length=20, blank=True, null=True, db_column='telefono')
    direccion = models.TextField(blank=True, null=True, db_column='direccion')
    fecha_nacimiento = models.DateField(blank=True, null=True, db_column='fecha_nacimiento')
    fecha_contratacion = models.DateField(blank=True, null=True, db_column='fecha_contratacion')
    salario = models.DecimalField(max_digits=12, decimal_places=2, blank=True, null=True, db_column='salario')
    # Puesto o cargo asociado (opcional en legacy)
    puesto = models.ForeignKey(
        'hr.Puesto',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='empleados_legacy',
        db_column='puesto_id'
    )
    estado = models.CharField(max_length=20, default='activo', db_column='estado')
    creado_el = models.DateTimeField(default=timezone.now, editable=False, db_column='creado_el')

    class Meta:
        db_table = 'empleado_legacy'
        # indexes = [
        #     models.Index(fields=['empresa'], name='idx_empleado_empresa'),
        # ]

    def __str__(self):
        return f"{self.nombres} {self.apellidos}"


class RegistroAsistencia(models.Model):
    """Modelo de registro de asistencia (Check-in / Check-out)."""
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    # Empleado al que pertenece el registro
    empleado = models.ForeignKey(
        'hr.Empleado',
        on_delete=models.CASCADE,
        related_name='asistencias_legacy',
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


class SolicitudAusencia(models.Model):
    """Modelo de solicitud de permisos o vacaciones (LEGACY)."""
    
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
        'hr.Empleado',
        on_delete=models.CASCADE,
        related_name='solicitudes_legacy',
        db_column='empleado_id'
    )
    tipo_solicitud = models.CharField(max_length=50, choices=TIPO_CHOICES, db_column='tipo_solicitud')
    fecha_solicitud = models.DateField(default=timezone.now, db_column='fecha_solicitud')
    fecha_inicio = models.DateField(db_column='fecha_inicio')
    fecha_fin = models.DateField(db_column='fecha_fin')
    dias_solicitados = models.IntegerField(db_column='dias_solicitados')
    razon = models.TextField(db_column='razon')
    estado = models.CharField(max_length=20, choices=ESTADO_CHOICES, default='pendiente', db_column='estado')
    # Usuario que aprobó o rechazó la solicitud (Supervisor/RH)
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
    """
    Modelo de tareas.
    
    [CLEAN CODE - Semana 11] 
    Nombres de campos en español para consistencia con el resto del proyecto.
    Los db_column mantienen compatibilidad con la base de datos.
    """
    
    # [CLEAN CODE] Constantes para valores, evita 'magic strings'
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
        related_name='tareas',
        db_column='empresa_id'
    )
    # [CLEAN CODE] Campos renombrados a español
    titulo = models.CharField(max_length=255, default='Sin título', db_column='titulo')
    descripcion = models.TextField(blank=True, null=True, db_column='descripcion')
    asignado_a = models.ForeignKey(
        'users.User',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='tareas_asignadas',
        db_column='asignado_a_id'
    )
    creado_por = models.ForeignKey(
        'users.User',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='tareas_creadas',
        db_column='creado_por_id'
    )
    prioridad = models.CharField(
        max_length=20, 
        choices=PRIORIDAD_CHOICES, 
        default=PRIORIDAD_MEDIA, 
        db_column='prioridad'
    )
    estado = models.CharField(
        max_length=20, 
        choices=ESTADO_CHOICES, 
        default=ESTADO_PENDIENTE, 
        db_column='estado'
    )
    progreso = models.IntegerField(default=0, db_column='progreso')
    fecha_vencimiento = models.DateField(null=True, blank=True, db_column='fecha_vencimiento')
    creado_el = models.DateTimeField(default=timezone.now, editable=False, db_column='creado_el')
    actualizado_el = models.DateTimeField(auto_now=True, db_column='actualizado_el')
    
    # Propiedades para mantener compatibilidad temporal con código existente
    # TODO: Remover estas propiedades después de actualizar el frontend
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
        db_table = 'tarea'
        indexes = [
            models.Index(fields=['empresa', 'estado'], name='idx_tarea_emp_estado'),
            models.Index(fields=['asignado_a'], name='idx_tarea_asignado'),
        ]
        # [CLEAN CODE] Nombre legible en el admin
        verbose_name = 'Tarea'
        verbose_name_plural = 'Tareas'

    def __str__(self):
        return self.titulo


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
        'hr.Empleado',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='documentos_legacy',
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


"""Modelos legacy de RRHH.

Los modelos extendidos asociados (TipoAusencia, CalendarioLaboral, etc.)
ya no forman parte del dominio actual y se han desactivado.
"""

# Importar modelos extendidos para que Django los reconozca
# NOTA: Empleado, Contrato, TipoAusencia están en hr.models, NO importar desde aquí
from .models_extended import (
    CalendarioLaboral, FeriadoInstitucional, 
    IndicadorDesempeno, KPIEmpleado, PlantillaContrato,
    ValidacionFichaje, IntegracionAPI, DocumentoInstitucional,
    VersionDocumento, PoliticaDepartamento, AceptacionDocumento,
    CumplimientoDocumental, SincronizacionLog, ErrorIntegracion
)

__all__ = [
    'Empleado', 'RegistroAsistencia', 'SolicitudAusencia', 'Tarea', 'Documento',
    'CalendarioLaboral', 'FeriadoInstitucional', 
    'IndicadorDesempeno', 'KPIEmpleado', 'PlantillaContrato',
    'ValidacionFichaje', 'IntegracionAPI', 'DocumentoInstitucional',
    'VersionDocumento', 'PoliticaDepartamento', 'AceptacionDocumento',
    'CumplimientoDocumental', 'SincronizacionLog', 'ErrorIntegracion'
]
