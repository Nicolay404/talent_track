from django.db import models
from django.utils import timezone
import uuid


class FormatoReporte(models.TextChoices):
    CSV = "CSV", "CSV"
    EXCEL = "EXCEL", "Excel"
    PDF = "PDF", "PDF"
    JSON = "JSON", "JSON"


class TipoReporte(models.TextChoices):
    ASISTENCIA = "ASISTENCIA", "Asistencia"
    AUSENCIAS = "AUSENCIAS", "Ausencias y Permisos"
    KPI = "KPI", "KPIs y Desempeño"
    NOMINA = "NOMINA", "Nómina"
    EMPLEADOS = "EMPLEADOS", "Empleados"
    CONTRATOS = "CONTRATOS", "Contratos"
    CUSTOM = "CUSTOM", "Personalizado"


class EstadoReporte(models.TextChoices):
    PENDIENTE = "PENDIENTE", "Pendiente"
    GENERANDO = "GENERANDO", "Generando"
    COMPLETADO = "COMPLETADO", "Completado"
    ERROR = "ERROR", "Error"
    CANCELADO = "CANCELADO", "Cancelado"


class ReporteProgramado(models.Model):
    """Configuración de reportes programados con generación automática."""
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    empresa = models.ForeignKey(
        'companies.Empresa',
        on_delete=models.CASCADE,
        related_name='reportes_programados',
        db_column='empresa_id'
    )
    nombre = models.CharField(max_length=150, db_column='nombre')
    descripcion = models.TextField(blank=True, null=True, db_column='descripcion')
    tipo = models.CharField(max_length=30, choices=TipoReporte.choices, db_column='tipo')
    formato = models.CharField(max_length=20, choices=FormatoReporte.choices, db_column='formato')
    
    # Configuración de filtros y parámetros
    parametros = models.JSONField(
        default=dict,
        db_column='parametros',
        help_text="Filtros: fechas, departamentos, empleados específicos, etc."
    )
    
    # Programación
    frecuencia_cron = models.CharField(
        max_length=100,
        db_column='frecuencia_cron',
        help_text="Expresión CRON para programación (ej: '0 9 * * 1' = Lunes 9am)"
    )
    zona_horaria = models.CharField(max_length=50, default='UTC', db_column='zona_horaria')
    
    # Destinatarios
    destinatarios = models.JSONField(
        default=list,
        db_column='destinatarios',
        help_text="Lista de emails: ['user@example.com', ...]"
    )
    incluir_admin = models.BooleanField(default=True, db_column='incluir_admin')
    
    # Control de ejecución
    activo = models.BooleanField(default=True, db_column='activo')
    ultima_ejecucion = models.DateTimeField(null=True, blank=True, db_column='ultima_ejecucion')
    proxima_ejecucion = models.DateTimeField(null=True, blank=True, db_column='proxima_ejecucion')
    total_ejecuciones = models.IntegerField(default=0, db_column='total_ejecuciones')
    
    creado_por = models.ForeignKey(
        'users.User',
        on_delete=models.SET_NULL,
        null=True,
        related_name='reportes_creados',
        db_column='creado_por_id'
    )
    creado_el = models.DateTimeField(default=timezone.now, editable=False, db_column='creado_el')
    actualizado_el = models.DateTimeField(auto_now=True, db_column='actualizado_el')
    
    class Meta:
        db_table = 'reporte_programado'
        indexes = [
            models.Index(fields=['empresa', 'activo'], name='idx_reporte_prog_emp_activo'),
            models.Index(fields=['proxima_ejecucion'], name='idx_reporte_prog_proxima'),
        ]
        ordering = ['-creado_el']
        verbose_name = 'Reporte Programado'
        verbose_name_plural = 'Reportes Programados'
    
    def __str__(self):
        return f"{self.nombre} - {self.get_tipo_display()}"


class EjecucionReporte(models.Model):
    """Historial de ejecuciones de reportes programados."""
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    reporte = models.ForeignKey(
        ReporteProgramado,
        on_delete=models.CASCADE,
        related_name='ejecuciones',
        db_column='reporte_id'
    )
    estado = models.CharField(max_length=20, choices=EstadoReporte.choices, db_column='estado')
    archivo_url = models.CharField(max_length=512, blank=True, null=True, db_column='archivo_url')
    archivo_nombre = models.CharField(max_length=255, blank=True, null=True, db_column='archivo_nombre')
    archivo_tamano_bytes = models.BigIntegerField(null=True, blank=True, db_column='archivo_tamano_bytes')
    
    # Resultados
    registros_procesados = models.IntegerField(default=0, db_column='registros_procesados')
    tiempo_generacion_segundos = models.IntegerField(null=True, blank=True, db_column='tiempo_generacion_segundos')
    
    # Errores
    error = models.TextField(blank=True, null=True, db_column='error')
    
    # Metadatos
    inicio_el = models.DateTimeField(default=timezone.now, db_column='inicio_el')
    finalizado_el = models.DateTimeField(null=True, blank=True, db_column='finalizado_el')
    
    class Meta:
        db_table = 'ejecucion_reporte'
        indexes = [
            models.Index(fields=['reporte', 'estado'], name='idx_ejec_reporte_estado'),
            models.Index(fields=['inicio_el'], name='idx_ejec_inicio'),
        ]
        ordering = ['-inicio_el']
        verbose_name = 'Ejecución de Reporte'
        verbose_name_plural = 'Ejecuciones de Reportes'
    
    def __str__(self):
        return f"{self.reporte.nombre} - {self.inicio_el} - {self.estado}"


class ExportacionNomina(models.Model):
    """Exportación consolidada de nómina por período."""
    
    ESTADO_CHOICES = [
        ('generando', 'Generando'),
        ('completado', 'Completado'),
        ('error', 'Error'),
        ('enviado_erp', 'Enviado a ERP'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    empresa = models.ForeignKey(
        'companies.Empresa',
        on_delete=models.CASCADE,
        related_name='exportaciones_nomina',
        db_column='empresa_id'
    )
    
    # Período
    periodo = models.CharField(
        max_length=20,
        db_column='periodo',
        help_text="Formato: YYYY-MM (2024-01) o YYYY-S1/S2 (semestre)"
    )
    fecha_inicio = models.DateField(db_column='fecha_inicio')
    fecha_fin = models.DateField(db_column='fecha_fin')
    
    # Totales consolidados
    total_empleados = models.IntegerField(default=0, db_column='total_empleados')
    total_horas = models.DecimalField(max_digits=12, decimal_places=2, default=0, db_column='total_horas')
    total_horas_extras = models.DecimalField(max_digits=12, decimal_places=2, default=0, db_column='total_horas_extras')
    total_dias_ausencia = models.IntegerField(default=0, db_column='total_dias_ausencia')
    total_dias_vacaciones = models.IntegerField(default=0, db_column='total_dias_vacaciones')
    
    # Montos (opcional si se calcula salario)
    total_salario_base = models.DecimalField(
        max_digits=15,
        decimal_places=2,
        null=True,
        blank=True,
        db_column='total_salario_base'
    )
    total_horas_extras_pago = models.DecimalField(
        max_digits=15,
        decimal_places=2,
        null=True,
        blank=True,
        db_column='total_horas_extras_pago'
    )
    total_descuentos = models.DecimalField(
        max_digits=15,
        decimal_places=2,
        null=True,
        blank=True,
        db_column='total_descuentos'
    )
    total_neto = models.DecimalField(
        max_digits=15,
        decimal_places=2,
        null=True,
        blank=True,
        db_column='total_neto'
    )
    
    # Detalle por empleado
    detalle = models.JSONField(
        default=list,
        db_column='detalle',
        help_text="Lista de objetos con datos por empleado"
    )
    
    # Archivo generado
    archivo_url = models.CharField(max_length=512, blank=True, null=True, db_column='archivo_url')
    formato = models.CharField(max_length=20, default='EXCEL', db_column='formato')
    
    # Estado y control
    estado = models.CharField(max_length=30, choices=ESTADO_CHOICES, default='generando', db_column='estado')
    observaciones = models.TextField(blank=True, null=True, db_column='observaciones')
    error = models.TextField(blank=True, null=True, db_column='error')
    
    # Integración ERP
    integracion = models.ForeignKey(
        'rrhh.IntegracionAPI',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='exportaciones_nomina',
        db_column='integracion_id'
    )
    enviado_erp_el = models.DateTimeField(null=True, blank=True, db_column='enviado_erp_el')
    
    # Auditoría
    generado_por = models.ForeignKey(
        'users.User',
        on_delete=models.SET_NULL,
        null=True,
        related_name='exportaciones_generadas',
        db_column='generado_por_id'
    )
    generado_el = models.DateTimeField(default=timezone.now, editable=False, db_column='generado_el')
    
    class Meta:
        db_table = 'exportacion_nomina'
        unique_together = ['empresa', 'periodo']
        indexes = [
            models.Index(fields=['empresa', 'periodo'], name='idx_exp_nomina_emp_per'),
            models.Index(fields=['estado'], name='idx_exp_nomina_estado'),
        ]
        ordering = ['-generado_el']
        verbose_name = 'Exportación de Nómina'
        verbose_name_plural = 'Exportaciones de Nómina'
    
    def __str__(self):
        return f"Nómina {self.periodo} - {self.empresa.razon_social}"


class DetalleNominaEmpleado(models.Model):
    """Detalle de nómina por empleado para un período."""
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    exportacion = models.ForeignKey(
        ExportacionNomina,
        on_delete=models.CASCADE,
        related_name='detalles_empleados',
        db_column='exportacion_id'
    )
    empleado = models.ForeignKey(
        'hr.Empleado',
        on_delete=models.PROTECT,
        related_name='detalles_nomina',
        db_column='empleado_id'
    )
    
    # Datos laborales
    codigo_empleado = models.CharField(max_length=50, db_column='codigo_empleado')
    nombres_completos = models.CharField(max_length=300, db_column='nombres_completos')
    puesto = models.CharField(max_length=150, db_column='puesto')
    sucursal = models.CharField(max_length=150, db_column='sucursal')
    
    # Asistencia
    dias_trabajados = models.IntegerField(default=0, db_column='dias_trabajados')
    horas_trabajadas = models.DecimalField(max_digits=10, decimal_places=2, default=0, db_column='horas_trabajadas')
    horas_extras = models.DecimalField(max_digits=10, decimal_places=2, default=0, db_column='horas_extras')
    minutos_tardanza = models.IntegerField(default=0, db_column='minutos_tardanza')
    
    # Ausencias
    dias_ausencia = models.IntegerField(default=0, db_column='dias_ausencia')
    dias_vacaciones = models.IntegerField(default=0, db_column='dias_vacaciones')
    dias_permisos_pagados = models.IntegerField(default=0, db_column='dias_permisos_pagados')
    dias_permisos_no_pagados = models.IntegerField(default=0, db_column='dias_permisos_no_pagados')
    
    # Montos (opcional)
    salario_base = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True, db_column='salario_base')
    horas_extras_pago = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True, db_column='horas_extras_pago')
    bonos = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True, db_column='bonos')
    descuentos = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True, db_column='descuentos')
    total_neto = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True, db_column='total_neto')
    
    # Metadatos adicionales
    observaciones = models.TextField(blank=True, null=True, db_column='observaciones')
    datos_extra = models.JSONField(default=dict, db_column='datos_extra')
    
    class Meta:
        db_table = 'detalle_nomina_empleado'
        unique_together = ['exportacion', 'empleado']
        indexes = [
            models.Index(fields=['exportacion', 'empleado'], name='idx_det_nomina_exp_emp'),
        ]
        ordering = ['codigo_empleado']
        verbose_name = 'Detalle de Nómina de Empleado'
        verbose_name_plural = 'Detalles de Nómina de Empleados'
    
    def __str__(self):
        return f"{self.codigo_empleado} - {self.nombres_completos}"
