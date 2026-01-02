"""
Modelos extendidos para RRHH: catálogos, calendarios, KPIs y contratos.
"""
from django.db import models
from django.utils import timezone
import uuid


class TipoAusencia(models.Model):
    """Catálogo de tipos de ausencias/permisos."""
    
    id = models.AutoField(primary_key=True)
    empresa = models.ForeignKey(
        'companies.Empresa',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='tipos_ausencia',
        db_column='empresa_id'
    )
    codigo = models.CharField(max_length=50, db_column='codigo')
    nombre = models.CharField(max_length=100, db_column='nombre')
    descripcion = models.TextField(blank=True, null=True, db_column='descripcion')
    dias_maximo = models.IntegerField(blank=True, null=True, db_column='dias_maximo')
    requiere_aprobacion = models.BooleanField(default=True, db_column='requiere_aprobacion')
    requiere_documento = models.BooleanField(default=False, db_column='requiere_documento')
    pagado = models.BooleanField(default=True, db_column='pagado')
    porcentaje_pago = models.DecimalField(max_digits=5, decimal_places=2, default=100, db_column='porcentaje_pago')
    color = models.CharField(max_length=20, default='#3B82F6', db_column='color')
    activo = models.BooleanField(default=True, db_column='activo')
    orden = models.IntegerField(default=0, db_column='orden')
    creado_el = models.DateTimeField(default=timezone.now, editable=False, db_column='creado_el')

    class Meta:
        abstract = True  # Usar hr.TipoAusencia en su lugar
        # db_table = 'tipo_ausencia'
        # unique_together = ['empresa', 'codigo']
        ordering = ['orden', 'nombre']
        verbose_name = 'Tipo de Ausencia (Legacy)'
        verbose_name_plural = 'Tipos de Ausencia (Legacy)'

    def __str__(self):
        return self.nombre


class CalendarioLaboral(models.Model):
    """Calendario de días laborables."""
    
    id = models.AutoField(primary_key=True)
    empresa = models.ForeignKey(
        'companies.Empresa',
        on_delete=models.CASCADE,
        related_name='calendarios_laborales',
        db_column='empresa_id'
    )
    nombre = models.CharField(max_length=100, db_column='nombre')
    descripcion = models.TextField(blank=True, null=True, db_column='descripcion')
    ano = models.IntegerField(db_column='ano')
    # Días laborables (1=Lunes, 7=Domingo)
    dias_laborables = models.JSONField(default=list, db_column='dias_laborables')  # [1,2,3,4,5]
    hora_inicio_jornada = models.TimeField(default='08:00', db_column='hora_inicio_jornada')
    hora_fin_jornada = models.TimeField(default='17:00', db_column='hora_fin_jornada')
    horas_jornada = models.DecimalField(max_digits=4, decimal_places=2, default=8, db_column='horas_jornada')
    es_default = models.BooleanField(default=False, db_column='es_default')
    activo = models.BooleanField(default=True, db_column='activo')
    creado_el = models.DateTimeField(default=timezone.now, editable=False, db_column='creado_el')

    class Meta:
        db_table = 'calendario_laboral'
        unique_together = ['empresa', 'ano', 'nombre']
        verbose_name = 'Calendario Laboral'
        verbose_name_plural = 'Calendarios Laborales'

    def __str__(self):
        return f"{self.nombre} ({self.ano})"


class FeriadoInstitucional(models.Model):
    """Feriados institucionales y nacionales."""
    
    TIPO_CHOICES = [
        ('nacional', 'Nacional'),
        ('regional', 'Regional'),
        ('institucional', 'Institucional'),
        ('opcional', 'Opcional'),
    ]

    id = models.AutoField(primary_key=True)
    empresa = models.ForeignKey(
        'companies.Empresa',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='feriados',
        db_column='empresa_id'
    )
    calendario = models.ForeignKey(
        CalendarioLaboral,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='feriados',
        db_column='calendario_id'
    )
    nombre = models.CharField(max_length=150, db_column='nombre')
    fecha = models.DateField(db_column='fecha')
    tipo = models.CharField(max_length=20, choices=TIPO_CHOICES, default='nacional', db_column='tipo')
    recurrente = models.BooleanField(default=False, db_column='recurrente')
    dia_mes = models.IntegerField(blank=True, null=True, db_column='dia_mes')
    mes = models.IntegerField(blank=True, null=True, db_column='mes')
    observaciones = models.TextField(blank=True, null=True, db_column='observaciones')
    activo = models.BooleanField(default=True, db_column='activo')
    creado_el = models.DateTimeField(default=timezone.now, editable=False, db_column='creado_el')

    class Meta:
        db_table = 'feriado_institucional'
        ordering = ['fecha']
        verbose_name = 'Feriado'
        verbose_name_plural = 'Feriados'

    def __str__(self):
        return f"{self.nombre} ({self.fecha})"


class DefinicionKPI(models.Model):
    """Definición de KPIs globales y fórmulas base."""
    
    TIPO_CHOICES = [
        ('numerico', 'Numérico'),
        ('porcentaje', 'Porcentaje'),
        ('moneda', 'Moneda'),
        ('tiempo', 'Tiempo'),
        ('calificacion', 'Calificación'),
    ]
    
    FRECUENCIA_CHOICES = [
        ('diario', 'Diario'),
        ('semanal', 'Semanal'),
        ('mensual', 'Mensual'),
        ('trimestral', 'Trimestral'),
        ('anual', 'Anual'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    empresa = models.ForeignKey(
        'companies.Empresa',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='definiciones_kpi',
        db_column='empresa_id'
    )
    codigo = models.CharField(max_length=50, db_column='codigo')
    nombre = models.CharField(max_length=150, db_column='nombre')
    descripcion = models.TextField(blank=True, null=True, db_column='descripcion')
    tipo = models.CharField(max_length=20, choices=TIPO_CHOICES, default='numerico', db_column='tipo')
    unidad = models.CharField(max_length=20, blank=True, null=True, db_column='unidad')
    formula = models.TextField(blank=True, null=True, db_column='formula')
    variables = models.JSONField(default=list, db_column='variables')
    meta_default = models.DecimalField(max_digits=15, decimal_places=2, blank=True, null=True, db_column='meta_default')
    peso_default = models.DecimalField(max_digits=5, decimal_places=2, default=1.0, db_column='peso_default')
    frecuencia = models.CharField(max_length=20, choices=FRECUENCIA_CHOICES, default='mensual', db_column='frecuencia')
    categoria = models.CharField(max_length=50, blank=True, null=True, db_column='categoria')
    es_global = models.BooleanField(default=False, db_column='es_global')
    aplica_a_puesto = models.ForeignKey(
        'hr.Puesto',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='kpis_definidos',
        db_column='aplica_a_puesto_id'
    )
    activo = models.BooleanField(default=True, db_column='activo')
    creado_el = models.DateTimeField(default=timezone.now, editable=False, db_column='creado_el')
    actualizado_el = models.DateTimeField(auto_now=True, db_column='actualizado_el')

    class Meta:
        db_table = 'definicion_kpi'
        unique_together = ['empresa', 'codigo']
        verbose_name = 'Definición de KPI'
        verbose_name_plural = 'Definiciones de KPIs'

    def __str__(self):
        return f"{self.nombre} ({self.codigo})"


class KPIEmpleado(models.Model):
    """KPIs asignados a empleados con metas específicas."""
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    empleado = models.ForeignKey(
        'hr.Empleado',
        on_delete=models.CASCADE,
        related_name='kpis_rrhh',
        db_column='empleado_id'
    )
    definicion_kpi = models.ForeignKey(
        DefinicionKPI,
        on_delete=models.CASCADE,
        related_name='asignaciones',
        db_column='definicion_kpi_id'
    )
    periodo = models.CharField(max_length=20, db_column='periodo')  # 2024-01, 2024-Q1, etc.
    meta = models.DecimalField(max_digits=15, decimal_places=2, db_column='meta')
    valor_actual = models.DecimalField(max_digits=15, decimal_places=2, default=0, db_column='valor_actual')
    peso = models.DecimalField(max_digits=5, decimal_places=2, default=1.0, db_column='peso')
    cumplimiento = models.DecimalField(max_digits=5, decimal_places=2, default=0, db_column='cumplimiento')
    observaciones = models.TextField(blank=True, null=True, db_column='observaciones')
    actualizado_el = models.DateTimeField(auto_now=True, db_column='actualizado_el')
    creado_el = models.DateTimeField(default=timezone.now, editable=False, db_column='creado_el')

    class Meta:
        db_table = 'kpi_empleado'
        unique_together = ['empleado', 'definicion_kpi', 'periodo']
        verbose_name = 'KPI de Empleado'
        verbose_name_plural = 'KPIs de Empleados'

    def __str__(self):
        return f"{self.empleado} - {self.definicion_kpi.nombre} ({self.periodo})"


class PlantillaContrato(models.Model):
    """Plantillas de contratos laborales."""
    
    TIPO_CHOICES = [
        ('indefinido', 'Contrato Indefinido'),
        ('temporal', 'Contrato Temporal'),
        ('practicas', 'Contrato de Prácticas'),
        ('obra', 'Contrato por Obra'),
        ('servicios', 'Contrato de Servicios'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    empresa = models.ForeignKey(
        'companies.Empresa',
        on_delete=models.CASCADE,
        related_name='plantillas_contrato',
        db_column='empresa_id'
    )
    codigo = models.CharField(max_length=50, db_column='codigo')
    nombre = models.CharField(max_length=150, db_column='nombre')
    tipo = models.CharField(max_length=30, choices=TIPO_CHOICES, db_column='tipo')
    descripcion = models.TextField(blank=True, null=True, db_column='descripcion')
    contenido = models.TextField(db_column='contenido')
    variables = models.JSONField(default=list, db_column='variables')
    requiere_firma_digital = models.BooleanField(default=False, db_column='requiere_firma_digital')
    version = models.CharField(max_length=20, default='1.0', db_column='version')
    activo = models.BooleanField(default=True, db_column='activo')
    creado_el = models.DateTimeField(default=timezone.now, editable=False, db_column='creado_el')
    actualizado_el = models.DateTimeField(auto_now=True, db_column='actualizado_el')

    class Meta:
        db_table = 'plantilla_contrato'
        unique_together = ['empresa', 'codigo']
        verbose_name = 'Plantilla de Contrato'
        verbose_name_plural = 'Plantillas de Contrato'

    def __str__(self):
        return f"{self.nombre} ({self.tipo})"


class Contrato(models.Model):
    """Contratos laborales de empleados."""
    
    ESTADO_CHOICES = [
        ('borrador', 'Borrador'),
        ('pendiente_firma', 'Pendiente de Firma'),
        ('vigente', 'Vigente'),
        ('renovado', 'Renovado'),
        ('terminado', 'Terminado'),
        ('cancelado', 'Cancelado'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    empleado = models.ForeignKey(
        'hr.Empleado',
        on_delete=models.CASCADE,
        related_name='contratos_rrhh',
        db_column='empleado_id'
    )
    plantilla = models.ForeignKey(
        PlantillaContrato,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='contratos_generados',
        db_column='plantilla_id'
    )
    numero_contrato = models.CharField(max_length=50, db_column='numero_contrato')
    tipo = models.CharField(max_length=30, db_column='tipo')
    fecha_inicio = models.DateField(db_column='fecha_inicio')
    fecha_fin = models.DateField(blank=True, null=True, db_column='fecha_fin')
    salario_mensual = models.DecimalField(max_digits=12, decimal_places=2, db_column='salario_mensual')
    moneda = models.CharField(max_length=10, default='USD', db_column='moneda')
    jornada_horas = models.DecimalField(max_digits=4, decimal_places=2, default=8, db_column='jornada_horas')
    contenido_generado = models.TextField(blank=True, null=True, db_column='contenido_generado')
    archivo_url = models.CharField(max_length=512, blank=True, null=True, db_column='archivo_url')
    estado = models.CharField(max_length=20, choices=ESTADO_CHOICES, default='borrador', db_column='estado')
    fecha_firma_empleado = models.DateTimeField(blank=True, null=True, db_column='fecha_firma_empleado')
    fecha_firma_empresa = models.DateTimeField(blank=True, null=True, db_column='fecha_firma_empresa')
    firmado_por = models.ForeignKey(
        'users.User',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='contratos_firmados',
        db_column='firmado_por_id'
    )
    observaciones = models.TextField(blank=True, null=True, db_column='observaciones')
    creado_el = models.DateTimeField(default=timezone.now, editable=False, db_column='creado_el')
    actualizado_el = models.DateTimeField(auto_now=True, db_column='actualizado_el')

    class Meta:
        abstract = True  # Usar hr.Contrato en su lugar
        # db_table = 'contrato'
        ordering = ['-fecha_inicio']
        verbose_name = 'Contrato (Legacy)'
        verbose_name_plural = 'Contratos (Legacy)'

    def __str__(self):
        return f"{self.numero_contrato} - {self.empleado}"


class ValidacionFichaje(models.Model):
    """Configuración de validación de fichaje móvil."""
    
    id = models.AutoField(primary_key=True)
    empresa = models.ForeignKey(
        'companies.Empresa',
        on_delete=models.CASCADE,
        related_name='config_fichaje',
        db_column='empresa_id'
    )
    # Validación por ubicación
    validar_ubicacion = models.BooleanField(default=False, db_column='validar_ubicacion')
    radio_metros = models.IntegerField(default=100, db_column='radio_metros')
    ubicaciones_permitidas = models.JSONField(default=list, db_column='ubicaciones_permitidas')  # [{lat, lng, nombre, radio}]
    # Validación por IP
    validar_ip = models.BooleanField(default=False, db_column='validar_ip')
    ips_permitidas = models.JSONField(default=list, db_column='ips_permitidas')
    # Validación biométrica
    validar_biometrico = models.BooleanField(default=False, db_column='validar_biometrico')
    tipo_biometrico = models.CharField(max_length=50, blank=True, null=True, db_column='tipo_biometrico')
    # Validación por foto
    validar_foto = models.BooleanField(default=False, db_column='validar_foto')
    # Horarios
    tolerancia_entrada_minutos = models.IntegerField(default=15, db_column='tolerancia_entrada_minutos')
    tolerancia_salida_minutos = models.IntegerField(default=15, db_column='tolerancia_salida_minutos')
    permitir_fichaje_fuera_horario = models.BooleanField(default=False, db_column='permitir_fichaje_fuera_horario')
    # General
    activo = models.BooleanField(default=True, db_column='activo')
    actualizado_el = models.DateTimeField(auto_now=True, db_column='actualizado_el')

    class Meta:
        db_table = 'validacion_fichaje'
        verbose_name = 'Validación de Fichaje'
        verbose_name_plural = 'Configuraciones de Fichaje'

    def __str__(self):
        return f"Config Fichaje - {self.empresa.razon_social}"


class IntegracionAPI(models.Model):
    """Configuración de integraciones con sistemas externos (ERPs, etc.)."""
    
    TIPO_CHOICES = [
        ('erp', 'ERP'),
        ('nomina', 'Sistema de Nómina'),
        ('crm', 'CRM'),
        ('contabilidad', 'Contabilidad'),
        ('custom', 'Personalizado'),
    ]
    
    ESTADO_CHOICES = [
        ('activa', 'Activa'),
        ('inactiva', 'Inactiva'),
        ('error', 'Con Error'),
        ('configurando', 'En Configuración'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    empresa = models.ForeignKey(
        'companies.Empresa',
        on_delete=models.CASCADE,
        related_name='integraciones',
        db_column='empresa_id'
    )
    nombre = models.CharField(max_length=100, db_column='nombre')
    tipo = models.CharField(max_length=30, choices=TIPO_CHOICES, db_column='tipo')
    descripcion = models.TextField(blank=True, null=True, db_column='descripcion')
    proveedor = models.CharField(max_length=100, blank=True, null=True, db_column='proveedor')
    url_base = models.CharField(max_length=512, db_column='url_base')
    api_key = models.CharField(max_length=255, blank=True, null=True, db_column='api_key')
    api_secret = models.CharField(max_length=255, blank=True, null=True, db_column='api_secret')
    configuracion = models.JSONField(default=dict, db_column='configuracion')
    mapeo_campos = models.JSONField(default=dict, db_column='mapeo_campos')
    estado = models.CharField(max_length=20, choices=ESTADO_CHOICES, default='configurando', db_column='estado')
    ultima_sincronizacion = models.DateTimeField(blank=True, null=True, db_column='ultima_sincronizacion')
    ultimo_error = models.TextField(blank=True, null=True, db_column='ultimo_error')
    sincronizar_empleados = models.BooleanField(default=False, db_column='sincronizar_empleados')
    sincronizar_asistencia = models.BooleanField(default=False, db_column='sincronizar_asistencia')
    sincronizar_nomina = models.BooleanField(default=False, db_column='sincronizar_nomina')
    frecuencia_sync = models.CharField(max_length=20, default='diaria', db_column='frecuencia_sync')
    activo = models.BooleanField(default=True, db_column='activo')
    creado_el = models.DateTimeField(default=timezone.now, editable=False, db_column='creado_el')
    actualizado_el = models.DateTimeField(auto_now=True, db_column='actualizado_el')

    class Meta:
        db_table = 'integracion_api'
        verbose_name = 'Integración API'
        verbose_name_plural = 'Integraciones API'

    def __str__(self):
        return f"{self.nombre} ({self.tipo})"


# ==================== DOCUMENTOS INSTITUCIONALES ====================

class DocumentoInstitucional(models.Model):
    """Documentos institucionales de la empresa con versionado."""
    
    TIPO_CHOICES = [
        ('politica', 'Política'),
        ('procedimiento', 'Procedimiento'),
        ('manual', 'Manual'),
        ('reglamento', 'Reglamento'),
        ('formato', 'Formato'),
        ('instructivo', 'Instructivo'),
        ('guia', 'Guía'),
        ('normativa', 'Normativa'),
        ('otro', 'Otro'),
    ]
    
    ESTADO_CHOICES = [
        ('borrador', 'Borrador'),
        ('revision', 'En Revisión'),
        ('aprobado', 'Aprobado'),
        ('vigente', 'Vigente'),
        ('obsoleto', 'Obsoleto'),
    ]
    
    ALCANCE_CHOICES = [
        ('empresa', 'Toda la Empresa'),
        ('departamento', 'Por Departamento'),
        ('area', 'Por Área'),
        ('puesto', 'Por Puesto'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    empresa = models.ForeignKey(
        'companies.Empresa',
        on_delete=models.CASCADE,
        related_name='documentos_institucionales',
        db_column='empresa_id'
    )
    codigo = models.CharField(max_length=50, db_column='codigo')
    titulo = models.CharField(max_length=255, db_column='titulo')
    tipo = models.CharField(max_length=30, choices=TIPO_CHOICES, db_column='tipo')
    descripcion = models.TextField(blank=True, null=True, db_column='descripcion')
    version_actual = models.CharField(max_length=20, default='1.0', db_column='version_actual')
    estado = models.CharField(max_length=20, choices=ESTADO_CHOICES, default='borrador', db_column='estado')
    alcance = models.CharField(max_length=20, choices=ALCANCE_CHOICES, default='empresa', db_column='alcance')
    
    # Responsables
    responsable = models.ForeignKey(
        'users.User',
        on_delete=models.SET_NULL,
        null=True,
        related_name='documentos_responsable',
        db_column='responsable_id'
    )
    aprobado_por = models.ForeignKey(
        'users.User',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='documentos_aprobados',
        db_column='aprobado_por_id'
    )
    
    # Fechas
    fecha_emision = models.DateField(blank=True, null=True, db_column='fecha_emision')
    fecha_aprobacion = models.DateField(blank=True, null=True, db_column='fecha_aprobacion')
    fecha_vigencia = models.DateField(blank=True, null=True, db_column='fecha_vigencia')
    fecha_revision = models.DateField(blank=True, null=True, db_column='fecha_revision')
    
    # Archivo actual
    archivo_url = models.CharField(max_length=512, blank=True, null=True, db_column='archivo_url')
    archivo = models.FileField(upload_to='documentos_institucionales/', blank=True, null=True)
    
    # Configuración
    requiere_aceptacion = models.BooleanField(default=False, db_column='requiere_aceptacion')
    notificar_cambios = models.BooleanField(default=True, db_column='notificar_cambios')
    dias_para_revision = models.IntegerField(default=365, db_column='dias_para_revision')
    
    # Metadatos
    palabras_clave = models.JSONField(default=list, db_column='palabras_clave')
    activo = models.BooleanField(default=True, db_column='activo')
    creado_el = models.DateTimeField(default=timezone.now, editable=False, db_column='creado_el')
    actualizado_el = models.DateTimeField(auto_now=True, db_column='actualizado_el')

    class Meta:
        db_table = 'documento_institucional'
        unique_together = ['empresa', 'codigo']
        ordering = ['codigo']
        verbose_name = 'Documento Institucional'
        verbose_name_plural = 'Documentos Institucionales'

    def __str__(self):
        return f"{self.codigo} - {self.titulo}"


class VersionDocumento(models.Model):
    """Historial de versiones de documentos institucionales."""
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    documento = models.ForeignKey(
        DocumentoInstitucional,
        on_delete=models.CASCADE,
        related_name='versiones',
        db_column='documento_id'
    )
    version = models.CharField(max_length=20, db_column='version')
    descripcion_cambios = models.TextField(db_column='descripcion_cambios')
    archivo_url = models.CharField(max_length=512, blank=True, null=True, db_column='archivo_url')
    archivo = models.FileField(upload_to='documentos_versiones/', blank=True, null=True)
    
    # Quién realizó el cambio
    editado_por = models.ForeignKey(
        'users.User',
        on_delete=models.SET_NULL,
        null=True,
        related_name='ediciones_documentos',
        db_column='editado_por_id'
    )
    
    # Aprobación de la versión
    aprobado = models.BooleanField(default=False, db_column='aprobado')
    aprobado_por = models.ForeignKey(
        'users.User',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='versiones_aprobadas',
        db_column='aprobado_por_id'
    )
    fecha_aprobacion = models.DateTimeField(blank=True, null=True, db_column='fecha_aprobacion')
    
    fecha_creacion = models.DateTimeField(default=timezone.now, editable=False, db_column='fecha_creacion')

    class Meta:
        db_table = 'version_documento'
        ordering = ['-fecha_creacion']
        unique_together = ['documento', 'version']
        verbose_name = 'Versión de Documento'
        verbose_name_plural = 'Versiones de Documentos'

    def __str__(self):
        return f"{self.documento.codigo} v{self.version}"


class PoliticaDepartamento(models.Model):
    """Asignación de documentos/políticas a unidades organizacionales (departamentos)."""
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    documento = models.ForeignKey(
        DocumentoInstitucional,
        on_delete=models.CASCADE,
        related_name='asignaciones_departamento',
        db_column='documento_id'
    )
    unidad = models.ForeignKey(
        'companies.UnidadOrganizacional',
        on_delete=models.CASCADE,
        related_name='politicas_asignadas',
        db_column='unidad_id'
    )
    
    # Configuración
    obligatorio = models.BooleanField(default=True, db_column='obligatorio')
    fecha_limite_aceptacion = models.DateField(blank=True, null=True, db_column='fecha_limite_aceptacion')
    notificar_empleados = models.BooleanField(default=True, db_column='notificar_empleados')
    
    asignado_por = models.ForeignKey(
        'users.User',
        on_delete=models.SET_NULL,
        null=True,
        related_name='politicas_asignadas',
        db_column='asignado_por_id'
    )
    fecha_asignacion = models.DateTimeField(default=timezone.now, editable=False, db_column='fecha_asignacion')
    activo = models.BooleanField(default=True, db_column='activo')

    class Meta:
        db_table = 'politica_departamento'
        unique_together = ['documento', 'unidad']
        verbose_name = 'Política por Departamento'
        verbose_name_plural = 'Políticas por Departamento'

    def __str__(self):
        return f"{self.documento.codigo} → {self.unidad.nombre}"


class AceptacionDocumento(models.Model):
    """Registro de aceptación de documentos por empleados."""
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    documento = models.ForeignKey(
        DocumentoInstitucional,
        on_delete=models.CASCADE,
        related_name='aceptaciones',
        db_column='documento_id'
    )
    version = models.CharField(max_length=20, db_column='version')
    empleado = models.ForeignKey(
        'hr.Empleado',
        on_delete=models.CASCADE,
        related_name='documentos_aceptados',
        db_column='empleado_id'
    )
    
    aceptado = models.BooleanField(default=False, db_column='aceptado')
    fecha_aceptacion = models.DateTimeField(blank=True, null=True, db_column='fecha_aceptacion')
    ip_aceptacion = models.GenericIPAddressField(blank=True, null=True, db_column='ip_aceptacion')
    
    # Comentarios opcionales
    comentarios = models.TextField(blank=True, null=True, db_column='comentarios')
    
    notificado = models.BooleanField(default=False, db_column='notificado')
    fecha_notificacion = models.DateTimeField(blank=True, null=True, db_column='fecha_notificacion')
    
    creado_el = models.DateTimeField(default=timezone.now, editable=False, db_column='creado_el')

    class Meta:
        db_table = 'aceptacion_documento'
        unique_together = ['documento', 'version', 'empleado']
        verbose_name = 'Aceptación de Documento'
        verbose_name_plural = 'Aceptaciones de Documentos'

    def __str__(self):
        estado = "Aceptado" if self.aceptado else "Pendiente"
        return f"{self.empleado} - {self.documento.codigo} ({estado})"


class CumplimientoDocumental(models.Model):
    """Resumen de cumplimiento documental por unidad organizacional."""
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    empresa = models.ForeignKey(
        'companies.Empresa',
        on_delete=models.CASCADE,
        related_name='cumplimientos_documentales',
        db_column='empresa_id'
    )
    unidad = models.ForeignKey(
        'companies.UnidadOrganizacional',
        on_delete=models.CASCADE,
        related_name='cumplimientos_documentales',
        db_column='unidad_id'
    )
    periodo = models.CharField(max_length=7, db_column='periodo')  # YYYY-MM
    
    # Métricas
    total_documentos = models.IntegerField(default=0, db_column='total_documentos')
    documentos_obligatorios = models.IntegerField(default=0, db_column='documentos_obligatorios')
    total_empleados = models.IntegerField(default=0, db_column='total_empleados')
    aceptaciones_requeridas = models.IntegerField(default=0, db_column='aceptaciones_requeridas')
    aceptaciones_completadas = models.IntegerField(default=0, db_column='aceptaciones_completadas')
    porcentaje_cumplimiento = models.DecimalField(max_digits=5, decimal_places=2, default=0, db_column='porcentaje_cumplimiento')
    
    # Detalles
    documentos_pendientes = models.JSONField(default=list, db_column='documentos_pendientes')
    empleados_pendientes = models.JSONField(default=list, db_column='empleados_pendientes')
    
    generado_el = models.DateTimeField(default=timezone.now, editable=False, db_column='generado_el')
    generado_por = models.ForeignKey(
        'users.User',
        on_delete=models.SET_NULL,
        null=True,
        related_name='reportes_cumplimiento',
        db_column='generado_por_id'
    )

    class Meta:
        db_table = 'cumplimiento_documental'
        unique_together = ['unidad', 'periodo']
        ordering = ['-periodo', 'unidad__nombre']
        verbose_name = 'Cumplimiento Documental'
        verbose_name_plural = 'Cumplimientos Documentales'

    def __str__(self):
        return f"{self.unidad.nombre} - {self.periodo}: {self.porcentaje_cumplimiento}%"


# ==================== SINCRONIZACIÓN E INTEGRACIONES ====================

class SincronizacionLog(models.Model):
    """Registro histórico de sincronizaciones con sistemas externos."""
    
    ESTADO_CHOICES = [
        ('exitoso', 'Exitoso'),
        ('parcial', 'Parcial'),
        ('error', 'Error'),
        ('en_progreso', 'En Progreso'),
    ]
    
    TIPO_SYNC_CHOICES = [
        ('empleados', 'Empleados'),
        ('asistencia', 'Asistencia'),
        ('nomina', 'Nómina'),
        ('contratos', 'Contratos'),
        ('custom', 'Personalizado'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    integracion = models.ForeignKey(
        IntegracionAPI,
        on_delete=models.CASCADE,
        related_name='sincronizaciones',
        db_column='integracion_id'
    )
    tipo_sync = models.CharField(max_length=30, choices=TIPO_SYNC_CHOICES, db_column='tipo_sync')
    direccion = models.CharField(
        max_length=20,
        choices=[('entrada', 'Entrada'), ('salida', 'Salida')],
        db_column='direccion'
    )
    estado = models.CharField(max_length=20, choices=ESTADO_CHOICES, db_column='estado')
    
    # Estadísticas
    registros_procesados = models.IntegerField(default=0, db_column='registros_procesados')
    registros_exitosos = models.IntegerField(default=0, db_column='registros_exitosos')
    registros_error = models.IntegerField(default=0, db_column='registros_error')
    tiempo_ejecucion_segundos = models.IntegerField(null=True, blank=True, db_column='tiempo_ejecucion_segundos')
    
    # Detalles
    payload_enviado = models.JSONField(null=True, blank=True, db_column='payload_enviado')
    respuesta_recibida = models.JSONField(null=True, blank=True, db_column='respuesta_recibida')
    errores = models.JSONField(default=list, db_column='errores')
    
    # Auditoría
    inicio_el = models.DateTimeField(default=timezone.now, db_column='inicio_el')
    finalizado_el = models.DateTimeField(null=True, blank=True, db_column='finalizado_el')
    ejecutado_por = models.ForeignKey(
        'users.User',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='sincronizaciones_ejecutadas',
        db_column='ejecutado_por_id'
    )
    
    class Meta:
        db_table = 'sincronizacion_log'
        indexes = [
            models.Index(fields=['integracion', 'tipo_sync'], name='idx_sync_log_integ_tipo'),
            models.Index(fields=['estado', 'inicio_el'], name='idx_sync_log_estado_fecha'),
        ]
        ordering = ['-inicio_el']
        verbose_name = 'Log de Sincronización'
        verbose_name_plural = 'Logs de Sincronización'
    
    def __str__(self):
        return f"{self.integracion.nombre} - {self.get_tipo_sync_display()} - {self.estado}"


class ErrorIntegracion(models.Model):
    """Registro detallado de errores en integraciones."""
    
    SEVERIDAD_CHOICES = [
        ('baja', 'Baja'),
        ('media', 'Media'),
        ('alta', 'Alta'),
        ('critica', 'Crítica'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    sincronizacion = models.ForeignKey(
        SincronizacionLog,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='errores_detallados',
        db_column='sincronizacion_id'
    )
    integracion = models.ForeignKey(
        IntegracionAPI,
        on_delete=models.CASCADE,
        related_name='errores',
        db_column='integracion_id'
    )
    
    codigo_error = models.CharField(max_length=50, blank=True, null=True, db_column='codigo_error')
    mensaje = models.TextField(db_column='mensaje')
    detalle_tecnico = models.TextField(blank=True, null=True, db_column='detalle_tecnico')
    stack_trace = models.TextField(blank=True, null=True, db_column='stack_trace')
    severidad = models.CharField(max_length=20, choices=SEVERIDAD_CHOICES, db_column='severidad')
    
    # Contexto
    endpoint = models.CharField(max_length=255, blank=True, null=True, db_column='endpoint')
    metodo_http = models.CharField(max_length=10, blank=True, null=True, db_column='metodo_http')
    codigo_http = models.IntegerField(null=True, blank=True, db_column='codigo_http')
    
    # Resolución
    resuelto = models.BooleanField(default=False, db_column='resuelto')
    resuelto_el = models.DateTimeField(null=True, blank=True, db_column='resuelto_el')
    resuelto_por = models.ForeignKey(
        'users.User',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='errores_resueltos',
        db_column='resuelto_por_id'
    )
    notas_resolucion = models.TextField(blank=True, null=True, db_column='notas_resolucion')
    
    ocurrido_el = models.DateTimeField(default=timezone.now, db_column='ocurrido_el')
    
    class Meta:
        db_table = 'error_integracion'
        indexes = [
            models.Index(fields=['integracion', 'resuelto'], name='idx_err_integ_resuelto'),
            models.Index(fields=['severidad', 'ocurrido_el'], name='idx_err_integ_sev_fecha'),
        ]
        ordering = ['-ocurrido_el']
        verbose_name = 'Error de Integración'
        verbose_name_plural = 'Errores de Integración'
    
    def __str__(self):
        return f"{self.integracion.nombre} - {self.codigo_error or 'Error'} - {self.severidad}"


