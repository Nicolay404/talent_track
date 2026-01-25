"""
Modelos extendidos del core para funcionalidades avanzadas del sistema.

Incluye:
- Configuración del sistema e internacionalización
- Plantillas de email
- Textos legales
- Alertas y notificaciones
- Banners de mantenimiento
- Sesiones activas para control de seguridad
"""
from django.db import models
from django.utils import timezone
import uuid


class Pais(models.Model):
    """Catálogo global de países."""

    id = models.AutoField(primary_key=True)
    nombre = models.CharField(max_length=100, db_column='nombre')
    codigo_iso = models.CharField(max_length=2, unique=True, db_column='codigo_iso')
    moneda_oficial = models.CharField(max_length=3, db_column='moneda_oficial')
    simbolo_moneda = models.CharField(max_length=5, db_column='simbolo_moneda')
    # [MULTITENANCY] Para roles personalizados por país/empresa si aplica
    empresa = models.ForeignKey(
        'companies.Empresa',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='paises_personalizados',
        db_column='empresa_id'
    )

    class Meta:
        db_table = 'pais'
        verbose_name = 'País'
        verbose_name_plural = 'Países'

    def __str__(self):
        return f"{self.nombre} ({self.codigo_iso})"


class SectorIndustrial(models.Model):
    """Catálogo global de sectores industriales (Tecnología, Salud, etc.)."""

    id = models.AutoField(primary_key=True)
    nombre = models.CharField(max_length=150, unique=True, db_column='nombre')
    empresa = models.ForeignKey(
        'companies.Empresa',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='sectores_personalizados',
        db_column='empresa_id'
    )

    class Meta:
        db_table = 'sector_industrial'
        verbose_name = 'Sector Industrial'
        verbose_name_plural = 'Sectores Industriales'

    def __str__(self):
        return self.nombre


class Banco(models.Model):
    """Catálogo global de bancos asociados a un país."""

    id = models.AutoField(primary_key=True)
    nombre = models.CharField(max_length=150, db_column='nombre')
    codigo_swift = models.CharField(max_length=20, blank=True, null=True, db_column='codigo_swift')
    pais = models.ForeignKey(
        Pais,
        on_delete=models.PROTECT,
        related_name='bancos',
        db_column='pais_id',
    )
    empresa = models.ForeignKey(
        'companies.Empresa',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='bancos_personalizados',
        db_column='empresa_id'
    )

    class Meta:
        db_table = 'banco'
        verbose_name = 'Banco'
        verbose_name_plural = 'Bancos'

    def __str__(self):
        return self.nombre


class Moneda(models.Model):
    """Catálogo de monedas con soporte para tasas de cambio."""
    
    id = models.AutoField(primary_key=True)
    codigo_iso = models.CharField(max_length=3, unique=True, db_column='codigo_iso')
    nombre = models.CharField(max_length=50, db_column='nombre')
    simbolo = models.CharField(max_length=5, db_column='simbolo')
    tasa_cambio = models.DecimalField(max_digits=18, decimal_places=6, default=1.0, db_column='tasa_cambio')
    es_manual = models.BooleanField(default=False, db_column='es_manual')
    ultima_actualizacion = models.DateTimeField(auto_now=True, db_column='ultima_actualizacion')
    
    # [MULTITENANCY]
    empresa = models.ForeignKey(
        'companies.Empresa',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='monedas_personalizadas',
        db_column='empresa_id'
    )

    class Meta:
        db_table = 'moneda'
        verbose_name = 'Moneda'
        verbose_name_plural = 'Monedas'

    def __str__(self):
        return f"{self.codigo_iso} ({self.simbolo})"


class Feriado(models.Model):
    """Calendario de feriados y festivos."""
    
    id = models.AutoField(primary_key=True)
    nombre = models.CharField(max_length=150, db_column='nombre')
    fecha = models.DateField(db_column='fecha')
    pais_codigo = models.CharField(max_length=2, db_column='pais_codigo', help_text="Código ISO del país (ej: PE, ES)")
    es_recuperable = models.BooleanField(default=False, db_column='es_recuperable')
    es_manual = models.BooleanField(default=False, db_column='es_manual')
    
    # [MULTITENANCY]
    empresa = models.ForeignKey(
        'companies.Empresa',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='feriados_globales',
        db_column='empresa_id'
    )

    class Meta:
        db_table = 'feriado'
        unique_together = ['fecha', 'pais_codigo', 'empresa']
        ordering = ['fecha']
        verbose_name = 'Feriado'
        verbose_name_plural = 'Feriados'

    def __str__(self):
        return f"{self.fecha} - {self.nombre}"


class ConfiguracionSistema(models.Model):
    """Configuración global del sistema."""

    id = models.AutoField(primary_key=True)
    clave = models.CharField(max_length=100, unique=True, db_column='clave')
    valor = models.TextField(db_column='valor')
    tipo = models.CharField(max_length=50, default='string', db_column='tipo')  # string, boolean, number, json
    categoria = models.CharField(max_length=50, default='general', db_column='categoria')
    descripcion = models.TextField(blank=True, null=True, db_column='descripcion')
    es_publico = models.BooleanField(default=False, db_column='es_publico')
    actualizado_el = models.DateTimeField(auto_now=True, db_column='actualizado_el')
    actualizado_por = models.ForeignKey(
        'users.User',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='configuraciones_actualizadas',
        db_column='actualizado_por_id'
    )

    class Meta:
        db_table = 'configuracion_sistema'
        verbose_name = 'Configuración del Sistema'
        verbose_name_plural = 'Configuraciones del Sistema'

    def __str__(self):
        return f"{self.clave}: {self.valor[:50]}"

    @classmethod
    def get_value(cls, clave: str, default=None):
        """Obtiene un valor de configuración tipado."""
        try:
            cfg = cls.objects.get(clave=clave)
        except cls.DoesNotExist:
            return default

        tipo = (cfg.tipo or 'string').lower()
        valor = cfg.valor

        if tipo == 'boolean':
            return str(valor).lower() in ['1', 'true', 'yes', 'on']
        if tipo == 'number':
            try:
                return int(valor)
            except (TypeError, ValueError):
                try:
                    return float(valor)
                except (TypeError, ValueError):
                    return default
        return valor if valor is not None else default

    @classmethod
    def set_value(
        cls,
        clave: str,
        valor,
        *,
        tipo: str,
        categoria: str,
        descripcion: str = '',
        user=None,
    ):
        """Actualiza o crea una configuración tipada."""
        if tipo == 'boolean':
            raw_valor = 'true' if bool(valor) else 'false'
        else:
            raw_valor = str(valor)

        defaults = {
            'valor': raw_valor,
            'tipo': tipo,
            'categoria': categoria,
            'descripcion': descripcion,
        }
        if user is not None and getattr(user, 'is_authenticated', False):
            defaults['actualizado_por'] = user

        return cls.objects.update_or_create(
            clave=clave,
            defaults=defaults,
        )


class PlantillaEmail(models.Model):
    """Plantillas de correo electrónico personalizables."""
    
    TIPO_CHOICES = [
        ('bienvenida', 'Bienvenida'),
        ('reset_password', 'Restablecimiento de Contraseña'),
        ('notificacion_solicitud', 'Notificación de Solicitud'),
        ('aprobacion', 'Aprobación'),
        ('rechazo', 'Rechazo'),
        ('alerta_seguridad', 'Alerta de Seguridad'),
        ('mantenimiento', 'Aviso de Mantenimiento'),
        ('recordatorio', 'Recordatorio'),
        ('custom', 'Personalizado'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    empresa = models.ForeignKey(
        'companies.Empresa',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='plantillas_email',
        db_column='empresa_id'
    )
    codigo = models.CharField(max_length=50, db_column='codigo')
    tipo = models.CharField(max_length=50, choices=TIPO_CHOICES, db_column='tipo')
    nombre = models.CharField(max_length=150, db_column='nombre')
    asunto_es = models.CharField(max_length=255, db_column='asunto_es')
    asunto_en = models.CharField(max_length=255, blank=True, null=True, db_column='asunto_en')
    cuerpo_es = models.TextField(db_column='cuerpo_es')
    cuerpo_en = models.TextField(blank=True, null=True, db_column='cuerpo_en')
    variables_disponibles = models.JSONField(default=list, db_column='variables_disponibles')
    activo = models.BooleanField(default=True, db_column='activo')
    creado_el = models.DateTimeField(default=timezone.now, editable=False, db_column='creado_el')
    actualizado_el = models.DateTimeField(auto_now=True, db_column='actualizado_el')

    class Meta:
        db_table = 'plantilla_email'
        unique_together = ['empresa', 'codigo']
        verbose_name = 'Plantilla de Email'
        verbose_name_plural = 'Plantillas de Email'

    def __str__(self):
        return f"{self.nombre} ({self.tipo})"


class TextoLegal(models.Model):
    """Textos legales y términos de servicio."""
    
    TIPO_CHOICES = [
        ('terminos_servicio', 'Términos de Servicio'),
        ('politica_privacidad', 'Política de Privacidad'),
        ('aviso_legal', 'Aviso Legal'),
        ('politica_cookies', 'Política de Cookies'),
        ('consentimiento_datos', 'Consentimiento de Datos'),
        ('contrato_laboral', 'Contrato Laboral'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    empresa = models.ForeignKey(
        'companies.Empresa',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='textos_legales',
        db_column='empresa_id'
    )
    tipo = models.CharField(max_length=50, choices=TIPO_CHOICES, db_column='tipo')
    titulo_es = models.CharField(max_length=255, db_column='titulo_es')
    titulo_en = models.CharField(max_length=255, blank=True, null=True, db_column='titulo_en')
    contenido_es = models.TextField(db_column='contenido_es')
    contenido_en = models.TextField(blank=True, null=True, db_column='contenido_en')
    version = models.CharField(max_length=20, default='1.0', db_column='version')
    activo = models.BooleanField(default=True, db_column='activo')
    fecha_vigencia = models.DateField(db_column='fecha_vigencia')
    creado_el = models.DateTimeField(default=timezone.now, editable=False, db_column='creado_el')
    actualizado_el = models.DateTimeField(auto_now=True, db_column='actualizado_el')

    class Meta:
        db_table = 'texto_legal'
        verbose_name = 'Texto Legal'
        verbose_name_plural = 'Textos Legales'

    def __str__(self):
        return f"{self.titulo_es} v{self.version}"


class AlertaCritica(models.Model):
    """Registro de alertas críticas del sistema."""
    
    TIPO_CHOICES = [
        ('login_fallido', 'Intento de Login Fallido'),
        ('multiples_intentos', 'Múltiples Intentos Fallidos'),
        ('acceso_no_autorizado', 'Acceso No Autorizado'),
        ('integracion_caida', 'Integración Caída'),
        ('error_sistema', 'Error del Sistema'),
        ('seguridad', 'Alerta de Seguridad'),
        ('rendimiento', 'Problema de Rendimiento'),
    ]
    
    ESTADO_CHOICES = [
        ('nueva', 'Nueva'),
        ('vista', 'Vista'),
        ('en_proceso', 'En Proceso'),
        ('resuelta', 'Resuelta'),
        ('ignorada', 'Ignorada'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    empresa = models.ForeignKey(
        'companies.Empresa',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='alertas',
        db_column='empresa_id'
    )
    tipo = models.CharField(max_length=50, choices=TIPO_CHOICES, db_column='tipo')
    titulo = models.CharField(max_length=255, db_column='titulo')
    descripcion = models.TextField(db_column='descripcion')
    detalles = models.JSONField(default=dict, db_column='detalles')
    estado = models.CharField(max_length=20, choices=ESTADO_CHOICES, default='nueva', db_column='estado')
    prioridad = models.CharField(max_length=20, default='alta', db_column='prioridad')
    usuario_afectado = models.ForeignKey(
        'users.User',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='alertas_usuario',
        db_column='usuario_afectado_id'
    )
    ip = models.CharField(max_length=64, blank=True, null=True, db_column='ip')
    resuelta_por = models.ForeignKey(
        'users.User',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='alertas_resueltas',
        db_column='resuelta_por_id'
    )
    fecha_resolucion = models.DateTimeField(blank=True, null=True, db_column='fecha_resolucion')
    notas_resolucion = models.TextField(blank=True, null=True, db_column='notas_resolucion')
    creado_el = models.DateTimeField(default=timezone.now, editable=False, db_column='creado_el')

    class Meta:
        db_table = 'alerta_critica'
        ordering = ['-creado_el']
        verbose_name = 'Alerta Crítica'
        verbose_name_plural = 'Alertas Críticas'

    def __str__(self):
        return f"[{self.tipo}] {self.titulo}"


class ConfiguracionAlerta(models.Model):
    """Configuración de umbrales y reglas para alertas."""
    
    id = models.AutoField(primary_key=True)
    empresa = models.ForeignKey(
        'companies.Empresa',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='config_alertas',
        db_column='empresa_id'
    )
    tipo_alerta = models.CharField(max_length=50, db_column='tipo_alerta')
    habilitada = models.BooleanField(default=True, db_column='habilitada')
    umbral = models.IntegerField(default=3, db_column='umbral')
    periodo_minutos = models.IntegerField(default=15, db_column='periodo_minutos')
    notificar_email = models.BooleanField(default=True, db_column='notificar_email')
    emails_destino = models.JSONField(default=list, db_column='emails_destino')
    notificar_push = models.BooleanField(default=False, db_column='notificar_push')
    accion_automatica = models.CharField(max_length=50, blank=True, null=True, db_column='accion_automatica')
    creado_el = models.DateTimeField(default=timezone.now, editable=False, db_column='creado_el')

    class Meta:
        db_table = 'configuracion_alerta'
        unique_together = ['empresa', 'tipo_alerta']
        verbose_name = 'Configuración de Alerta'
        verbose_name_plural = 'Configuraciones de Alertas'

    def __str__(self):
        return f"Config: {self.tipo_alerta}"


class BannerMantenimiento(models.Model):
    """Banners de mantenimiento y avisos globales."""
    
    TIPO_CHOICES = [
        ('mantenimiento_programado', 'Mantenimiento Programado'),
        ('mantenimiento_urgente', 'Mantenimiento Urgente'),
        ('aviso_importante', 'Aviso Importante'),
        ('nueva_version', 'Nueva Versión'),
        ('informativo', 'Informativo'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    empresa = models.ForeignKey(
        'companies.Empresa',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='banners',
        db_column='empresa_id'
    )
    tipo = models.CharField(max_length=50, choices=TIPO_CHOICES, db_column='tipo')
    titulo = models.CharField(max_length=255, db_column='titulo')
    mensaje = models.TextField(db_column='mensaje')
    fecha_inicio = models.DateTimeField(db_column='fecha_inicio')
    fecha_fin = models.DateTimeField(db_column='fecha_fin')
    fecha_mantenimiento_inicio = models.DateTimeField(blank=True, null=True, db_column='fecha_mantenimiento_inicio')
    fecha_mantenimiento_fin = models.DateTimeField(blank=True, null=True, db_column='fecha_mantenimiento_fin')
    mostrar_countdown = models.BooleanField(default=False, db_column='mostrar_countdown')
    color = models.CharField(max_length=20, default='warning', db_column='color')  # warning, info, danger, success
    activo = models.BooleanField(default=True, db_column='activo')
    creado_por = models.ForeignKey(
        'users.User',
        on_delete=models.SET_NULL,
        null=True,
        related_name='banners_creados',
        db_column='creado_por_id'
    )
    creado_el = models.DateTimeField(default=timezone.now, editable=False, db_column='creado_el')

    class Meta:
        db_table = 'banner_mantenimiento'
        ordering = ['-fecha_inicio']
        verbose_name = 'Banner de Mantenimiento'
        verbose_name_plural = 'Banners de Mantenimiento'

    def __str__(self):
        return f"[{self.tipo}] {self.titulo}"


class SystemBanner(models.Model):
    """Banners de comunicación global mostrados en la aplicación cliente.

    Pensados para avisos generales (info, warning, error, critical) con
    capacidad de segmentar por empresas específicas.
    """

    class Tipo(models.TextChoices):
        INFO = 'info', 'Info'
        WARNING = 'warning', 'Warning'
        ERROR = 'error', 'Error'
        CRITICAL = 'critical', 'Critical'

    class TargetAudience(models.TextChoices):
        GLOBAL = 'GLOBAL', 'Global'
        SPECIFIC_COMPANIES = 'SPECIFIC_COMPANIES', 'Empresas específicas'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    titulo = models.CharField(max_length=255, db_column='titulo')
    mensaje = models.TextField(db_column='mensaje')
    tipo = models.CharField(max_length=20, choices=Tipo.choices, default=Tipo.INFO, db_column='tipo')
    fecha_inicio = models.DateTimeField(db_column='fecha_inicio')
    fecha_fin = models.DateTimeField(db_column='fecha_fin')

    # Segmentación por empresa
    target_audience = models.CharField(
        max_length=30,
        choices=TargetAudience.choices,
        default=TargetAudience.GLOBAL,
        db_column='target_audience',
    )
    empresas = models.ManyToManyField(
        'companies.Empresa',
        related_name='system_banners',
        blank=True,
    )
    roles = models.ManyToManyField(
        'users.Role',
        related_name='system_banners',
        blank=True,
        help_text="Si se especifican, solo los usuarios con estos roles verán el banner."
    )

    # Opciones de visualización heredadas de la UI existente
    activo = models.BooleanField(default=True, db_column='activo')
    mostrar_countdown = models.BooleanField(default=False, db_column='mostrar_countdown')
    requiere_confirmacion = models.BooleanField(default=False, db_column='requiere_confirmacion')

    creado_el = models.DateTimeField(default=timezone.now, editable=False, db_column='creado_el')

    class Meta:
        db_table = 'system_banner'
        ordering = ['-fecha_inicio']
        verbose_name = 'System Banner'
        verbose_name_plural = 'System Banners'

    def __str__(self) -> str:  # pragma: no cover
        return f"[{self.tipo}] {self.titulo}"

class SesionActiva(models.Model):
    """Control de sesiones activas para seguridad."""
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    usuario = models.ForeignKey(
        'users.User',
        on_delete=models.CASCADE,
        related_name='sesiones_activas',
        db_column='usuario_id'
    )
    token_hash = models.CharField(max_length=255, db_column='token_hash')
    ip = models.CharField(max_length=64, db_column='ip')
    user_agent = models.TextField(blank=True, null=True, db_column='user_agent')
    dispositivo = models.CharField(max_length=100, blank=True, null=True, db_column='dispositivo')
    ubicacion = models.CharField(max_length=255, blank=True, null=True, db_column='ubicacion')
    ultimo_acceso = models.DateTimeField(auto_now=True, db_column='ultimo_acceso')
    creada_el = models.DateTimeField(default=timezone.now, editable=False, db_column='creada_el')
    activa = models.BooleanField(default=True, db_column='activa')
    forzar_cierre = models.BooleanField(default=False, db_column='forzar_cierre')
    motivo_cierre = models.CharField(max_length=255, blank=True, null=True, db_column='motivo_cierre')

    class Meta:
        db_table = 'sesion_activa'
        ordering = ['-ultimo_acceso']
        verbose_name = 'Sesión Activa'
        verbose_name_plural = 'Sesiones Activas'

    def __str__(self):
        return f"{self.usuario} - {self.ip}"


class MetricaUso(models.Model):
    """Métricas de uso del sistema para dashboards."""
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    empresa = models.ForeignKey(
        'companies.Empresa',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='metricas',
        db_column='empresa_id'
    )
    fecha = models.DateField(db_column='fecha')
    usuarios_activos = models.IntegerField(default=0, db_column='usuarios_activos')
    nuevos_usuarios = models.IntegerField(default=0, db_column='nuevos_usuarios')
    logins = models.IntegerField(default=0, db_column='logins')
    acciones_realizadas = models.IntegerField(default=0, db_column='acciones_realizadas')
    solicitudes_creadas = models.IntegerField(default=0, db_column='solicitudes_creadas')
    documentos_subidos = models.IntegerField(default=0, db_column='documentos_subidos')
    errores = models.IntegerField(default=0, db_column='errores')
    tiempo_respuesta_promedio = models.FloatField(default=0.0, db_column='tiempo_respuesta_promedio')
    detalles = models.JSONField(default=dict, db_column='detalles')

    class Meta:
        db_table = 'metrica_uso'
        unique_together = ['empresa', 'fecha']
        ordering = ['-fecha']
        verbose_name = 'Métrica de Uso'
        verbose_name_plural = 'Métricas de Uso'

    def __str__(self):
        return f"Métricas {self.fecha}"


# ==================== MODELOS DE AUDITORÍA DE PROCESOS ====================

class KPIInstitucional(models.Model):
    """KPIs institucionales con tendencia histórica para auditoría."""
    
    CATEGORIA_CHOICES = [
        ('asistencia', 'Asistencia'),
        ('permisos', 'Permisos y Vacaciones'),
        ('horas_extra', 'Horas Extra'),
        ('contratacion', 'Contratación'),
        ('rotacion', 'Rotación'),
        ('desempeno', 'Desempeño'),
        ('capacitacion', 'Capacitación'),
        ('satisfaccion', 'Satisfacción'),
        ('productividad', 'Productividad'),
        ('cumplimiento', 'Cumplimiento'),
    ]
    
    TIPO_MEDICION_CHOICES = [
        ('porcentaje', 'Porcentaje'),
        ('cantidad', 'Cantidad'),
        ('tiempo_dias', 'Tiempo (Días)'),
        ('tiempo_horas', 'Tiempo (Horas)'),
        ('moneda', 'Monto Monetario'),
        ('ratio', 'Ratio'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    empresa = models.ForeignKey(
        'companies.Empresa',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='kpis_institucionales',
        db_column='empresa_id'
    )
    codigo = models.CharField(max_length=50, db_column='codigo')
    nombre = models.CharField(max_length=150, db_column='nombre')
    descripcion = models.TextField(blank=True, null=True, db_column='descripcion')
    categoria = models.CharField(max_length=50, choices=CATEGORIA_CHOICES, db_column='categoria')
    tipo_medicion = models.CharField(max_length=50, choices=TIPO_MEDICION_CHOICES, db_column='tipo_medicion')
    
    # Configuración de umbrales
    valor_objetivo = models.DecimalField(max_digits=10, decimal_places=2, db_column='valor_objetivo')
    umbral_alerta = models.DecimalField(max_digits=10, decimal_places=2, db_column='umbral_alerta')
    umbral_critico = models.DecimalField(max_digits=10, decimal_places=2, db_column='umbral_critico')
    es_mayor_mejor = models.BooleanField(default=True, db_column='es_mayor_mejor')  # Si True, mayor valor es mejor
    
    # Fórmula y origen de datos
    formula = models.TextField(blank=True, null=True, db_column='formula')
    origen_datos = models.CharField(max_length=100, blank=True, null=True, db_column='origen_datos')
    
    activo = models.BooleanField(default=True, db_column='activo')
    creado_el = models.DateTimeField(default=timezone.now, editable=False, db_column='creado_el')
    
    class Meta:
        db_table = 'kpi_institucional'
        unique_together = ['empresa', 'codigo']
        ordering = ['categoria', 'codigo']
        verbose_name = 'KPI Institucional'
        verbose_name_plural = 'KPIs Institucionales'
    
    def __str__(self):
        return f"{self.codigo} - {self.nombre}"


class MedicionKPI(models.Model):
    """Registro de mediciones históricas de KPIs."""
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    kpi = models.ForeignKey(
        KPIInstitucional,
        on_delete=models.CASCADE,
        related_name='mediciones',
        db_column='kpi_id'
    )
    unidad = models.ForeignKey(
        'companies.UnidadOrganizacional',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='mediciones_kpi',
        db_column='unidad_id'
    )
    periodo = models.CharField(max_length=7, db_column='periodo')  # YYYY-MM
    valor = models.DecimalField(max_digits=10, decimal_places=2, db_column='valor')
    valor_anterior = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True, db_column='valor_anterior')
    variacion = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True, db_column='variacion')
    
    # Estado según umbrales
    ESTADO_CHOICES = [
        ('optimo', 'Óptimo'),
        ('alerta', 'Alerta'),
        ('critico', 'Crítico'),
    ]
    estado = models.CharField(max_length=20, choices=ESTADO_CHOICES, default='optimo', db_column='estado')
    
    notas = models.TextField(blank=True, null=True, db_column='notas')
    medido_el = models.DateTimeField(default=timezone.now, db_column='medido_el')
    
    class Meta:
        db_table = 'medicion_kpi'
        unique_together = ['kpi', 'unidad', 'periodo']
        ordering = ['-periodo']
        verbose_name = 'Medición de KPI'
        verbose_name_plural = 'Mediciones de KPIs'
    
    def __str__(self):
        return f"{self.kpi.codigo} - {self.periodo}: {self.valor}"


class MetricaProceso(models.Model):
    """Métricas de desempeño de procesos internos (tiempos, cumplimiento)."""
    
    PROCESO_CHOICES = [
        ('permisos', 'Gestión de Permisos'),
        ('vacaciones', 'Gestión de Vacaciones'),
        ('fichajes', 'Registro de Fichajes'),
        ('horas_extra', 'Aprobación Horas Extra'),
        ('onboarding', 'Proceso Onboarding'),
        ('offboarding', 'Proceso Offboarding'),
        ('evaluaciones', 'Evaluaciones de Desempeño'),
        ('capacitacion', 'Solicitudes de Capacitación'),
        ('documentos', 'Gestión Documental'),
        ('reclutamiento', 'Reclutamiento'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    empresa = models.ForeignKey(
        'companies.Empresa',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='metricas_procesos',
        db_column='empresa_id'
    )
    unidad = models.ForeignKey(
        'companies.UnidadOrganizacional',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='metricas_procesos',
        db_column='unidad_id'
    )
    proceso = models.CharField(max_length=50, choices=PROCESO_CHOICES, db_column='proceso')
    periodo = models.CharField(max_length=7, db_column='periodo')  # YYYY-MM
    
    # Métricas de tiempo
    tiempo_promedio_dias = models.DecimalField(max_digits=6, decimal_places=2, default=0, db_column='tiempo_promedio_dias')
    tiempo_minimo_dias = models.DecimalField(max_digits=6, decimal_places=2, default=0, db_column='tiempo_minimo_dias')
    tiempo_maximo_dias = models.DecimalField(max_digits=6, decimal_places=2, default=0, db_column='tiempo_maximo_dias')
    tiempo_objetivo_dias = models.DecimalField(max_digits=6, decimal_places=2, default=3, db_column='tiempo_objetivo_dias')
    
    # Métricas de volumen
    total_solicitudes = models.IntegerField(default=0, db_column='total_solicitudes')
    solicitudes_aprobadas = models.IntegerField(default=0, db_column='solicitudes_aprobadas')
    solicitudes_rechazadas = models.IntegerField(default=0, db_column='solicitudes_rechazadas')
    solicitudes_pendientes = models.IntegerField(default=0, db_column='solicitudes_pendientes')
    
    # Métricas de cumplimiento
    porcentaje_cumplimiento = models.DecimalField(max_digits=5, decimal_places=2, default=0, db_column='porcentaje_cumplimiento')
    porcentaje_dentro_tiempo = models.DecimalField(max_digits=5, decimal_places=2, default=0, db_column='porcentaje_dentro_tiempo')
    
    # Detalles adicionales
    detalles = models.JSONField(default=dict, db_column='detalles')
    generado_el = models.DateTimeField(default=timezone.now, db_column='generado_el')
    
    class Meta:
        db_table = 'metrica_proceso'
        unique_together = ['empresa', 'unidad', 'proceso', 'periodo']
        ordering = ['-periodo', 'proceso']
        verbose_name = 'Métrica de Proceso'
        verbose_name_plural = 'Métricas de Procesos'
    
    def __str__(self):
        return f"{self.get_proceso_display()} - {self.periodo}"


class AlertaAuditoria(models.Model):
    """Alertas automáticas por anomalías o desviaciones en procesos."""
    
    TIPO_CHOICES = [
        ('umbral_kpi', 'Umbral de KPI superado'),
        ('tiempo_excedido', 'Tiempo de proceso excedido'),
        ('patron_anomalo', 'Patrón anómalo detectado'),
        ('acceso_inusual', 'Acceso inusual'),
        ('volumen_atipico', 'Volumen atípico de operaciones'),
        ('error_recurrente', 'Error recurrente'),
        ('incumplimiento', 'Incumplimiento normativo'),
        ('seguridad', 'Incidente de seguridad'),
    ]
    
    SEVERIDAD_CHOICES = [
        ('baja', 'Baja'),
        ('media', 'Media'),
        ('alta', 'Alta'),
        ('critica', 'Crítica'),
    ]
    
    ESTADO_CHOICES = [
        ('nueva', 'Nueva'),
        ('en_revision', 'En Revisión'),
        ('resuelta', 'Resuelta'),
        ('descartada', 'Descartada'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    empresa = models.ForeignKey(
        'companies.Empresa',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='alertas_auditoria',
        db_column='empresa_id'
    )
    tipo = models.CharField(max_length=50, choices=TIPO_CHOICES, db_column='tipo')
    severidad = models.CharField(max_length=20, choices=SEVERIDAD_CHOICES, default='media', db_column='severidad')
    estado = models.CharField(max_length=20, choices=ESTADO_CHOICES, default='nueva', db_column='estado')
    
    titulo = models.CharField(max_length=200, db_column='titulo')
    descripcion = models.TextField(db_column='descripcion')
    
    # Contexto de la alerta
    proceso_afectado = models.CharField(max_length=50, blank=True, null=True, db_column='proceso_afectado')
    kpi_afectado = models.ForeignKey(
        KPIInstitucional,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='alertas',
        db_column='kpi_id'
    )
    unidad_afectada = models.ForeignKey(
        'companies.UnidadOrganizacional',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='alertas_auditoria',
        db_column='unidad_id'
    )
    usuario_afectado = models.ForeignKey(
        'users.User',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='alertas_como_afectado',
        db_column='usuario_afectado_id'
    )
    
    # Valores de referencia
    valor_detectado = models.CharField(max_length=100, blank=True, null=True, db_column='valor_detectado')
    valor_esperado = models.CharField(max_length=100, blank=True, null=True, db_column='valor_esperado')
    desviacion = models.CharField(max_length=50, blank=True, null=True, db_column='desviacion')
    
    # Datos técnicos
    datos_adicionales = models.JSONField(default=dict, db_column='datos_adicionales')
    
    # Gestión
    detectada_el = models.DateTimeField(default=timezone.now, db_column='detectada_el')
    revisada_por = models.ForeignKey(
        'users.User',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='alertas_revisadas',
        db_column='revisada_por_id'
    )
    revisada_el = models.DateTimeField(null=True, blank=True, db_column='revisada_el')
    resolucion = models.TextField(blank=True, null=True, db_column='resolucion')
    resuelta_el = models.DateTimeField(null=True, blank=True, db_column='resuelta_el')
    
    class Meta:
        db_table = 'alerta_auditoria'
        ordering = ['-detectada_el']
        verbose_name = 'Alerta de Auditoría'
        verbose_name_plural = 'Alertas de Auditoría'
    
    def __str__(self):
        return f"[{self.severidad.upper()}] {self.titulo}"


class UmbralAlerta(models.Model):
    """Configuración de umbrales para alertas automáticas."""
    
    METRICA_CHOICES = [
        ('tiempo_promedio', 'Tiempo promedio de proceso'),
        ('porcentaje_cumplimiento', 'Porcentaje de cumplimiento'),
        ('volumen_diario', 'Volumen diario de operaciones'),
        ('tasa_error', 'Tasa de errores'),
        ('intentos_fallidos', 'Intentos de login fallidos'),
        ('kpi_valor', 'Valor de KPI'),
    ]
    
    COMPARADOR_CHOICES = [
        ('mayor_que', 'Mayor que'),
        ('menor_que', 'Menor que'),
        ('igual_a', 'Igual a'),
        ('diferente_de', 'Diferente de'),
        ('fuera_rango', 'Fuera de rango'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    empresa = models.ForeignKey(
        'companies.Empresa',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='umbrales_alerta',
        db_column='empresa_id'
    )
    nombre = models.CharField(max_length=150, db_column='nombre')
    descripcion = models.TextField(blank=True, null=True, db_column='descripcion')
    
    metrica = models.CharField(max_length=50, choices=METRICA_CHOICES, db_column='metrica')
    proceso = models.CharField(max_length=50, blank=True, null=True, db_column='proceso')
    kpi = models.ForeignKey(
        KPIInstitucional,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='umbrales',
        db_column='kpi_id'
    )
    
    comparador = models.CharField(max_length=20, choices=COMPARADOR_CHOICES, db_column='comparador')
    valor_umbral = models.DecimalField(max_digits=10, decimal_places=2, db_column='valor_umbral')
    valor_umbral_max = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True, db_column='valor_umbral_max')  # Para rango
    
    severidad_alerta = models.CharField(max_length=20, choices=AlertaAuditoria.SEVERIDAD_CHOICES, default='media', db_column='severidad_alerta')
    
    activo = models.BooleanField(default=True, db_column='activo')
    creado_el = models.DateTimeField(default=timezone.now, db_column='creado_el')
    
    class Meta:
        db_table = 'umbral_alerta'
        verbose_name = 'Umbral de Alerta'
        verbose_name_plural = 'Umbrales de Alerta'
    
    def __str__(self):
        return f"{self.nombre} ({self.metrica})"


class InformeAuditoria(models.Model):
    """Informes de auditoría estandarizados generados."""
    
    TIPO_CHOICES = [
        ('kpis_mensual', 'Informe Mensual de KPIs'),
        ('procesos', 'Informe de Procesos'),
        ('cumplimiento', 'Informe de Cumplimiento'),
        ('seguridad', 'Informe de Seguridad'),
        ('anomalias', 'Informe de Anomalías'),
        ('general', 'Informe General de Auditoría'),
    ]
    
    ESTADO_CHOICES = [
        ('borrador', 'Borrador'),
        ('generado', 'Generado'),
        ('firmado', 'Firmado'),
        ('archivado', 'Archivado'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    empresa = models.ForeignKey(
        'companies.Empresa',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='informes_auditoria',
        db_column='empresa_id'
    )
    tipo = models.CharField(max_length=50, choices=TIPO_CHOICES, db_column='tipo')
    estado = models.CharField(max_length=20, choices=ESTADO_CHOICES, default='borrador', db_column='estado')
    
    titulo = models.CharField(max_length=200, db_column='titulo')
    numero_informe = models.CharField(max_length=50, db_column='numero_informe')  # AUD-2024-001
    periodo_inicio = models.DateField(db_column='periodo_inicio')
    periodo_fin = models.DateField(db_column='periodo_fin')
    
    # Contenido del informe
    resumen_ejecutivo = models.TextField(blank=True, null=True, db_column='resumen_ejecutivo')
    hallazgos = models.JSONField(default=list, db_column='hallazgos')
    recomendaciones = models.JSONField(default=list, db_column='recomendaciones')
    conclusiones = models.TextField(blank=True, null=True, db_column='conclusiones')
    
    # Métricas incluidas
    metricas_incluidas = models.JSONField(default=list, db_column='metricas_incluidas')
    kpis_incluidos = models.JSONField(default=list, db_column='kpis_incluidos')
    
    # Archivo generado
    archivo_pdf = models.FileField(upload_to='informes_auditoria/', blank=True, null=True)
    
    # Firma digital
    firmado_digitalmente = models.BooleanField(default=False, db_column='firmado_digitalmente')
    firma_hash = models.CharField(max_length=256, blank=True, null=True, db_column='firma_hash')
    firmado_por = models.ForeignKey(
        'users.User',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='informes_firmados',
        db_column='firmado_por_id'
    )
    firmado_el = models.DateTimeField(null=True, blank=True, db_column='firmado_el')
    
    # Metadatos
    generado_por = models.ForeignKey(
        'users.User',
        on_delete=models.SET_NULL,
        null=True,
        related_name='informes_generados',
        db_column='generado_por_id'
    )
    generado_el = models.DateTimeField(default=timezone.now, db_column='generado_el')
    
    class Meta:
        db_table = 'informe_auditoria'
        ordering = ['-generado_el']
        verbose_name = 'Informe de Auditoría'
        verbose_name_plural = 'Informes de Auditoría'
    
    def __str__(self):
        return f"{self.numero_informe} - {self.titulo}"


# ==================== WEBHOOKS Y EVENTOS ====================

class Webhook(models.Model):
    """Configuración de webhooks para notificaciones externas."""
    
    EVENTO_CHOICES = [
        ('check_in', 'Check-in Registrado'),
        ('check_out', 'Check-out Registrado'),
        ('solicitud_creada', 'Solicitud de Ausencia Creada'),
        ('solicitud_aprobada', 'Solicitud Aprobada'),
        ('solicitud_rechazada', 'Solicitud Rechazada'),
        ('empleado_creado', 'Empleado Creado'),
        ('empleado_actualizado', 'Empleado Actualizado'),
        ('contrato_firmado', 'Contrato Firmado'),
        ('kpi_calculado', 'KPI Calculado'),
        ('jornada_calculada', 'Jornada Diaria Calculada'),
        ('alerta_critica', 'Alerta Crítica'),
        ('exportacion_nomina', 'Exportación de Nómina'),
    ]
    
    ESTADO_CHOICES = [
        ('activo', 'Activo'),
        ('inactivo', 'Inactivo'),
        ('error', 'Con Error'),
        ('pausado', 'Pausado'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    empresa = models.ForeignKey(
        'companies.Empresa',
        on_delete=models.CASCADE,
        related_name='webhooks',
        db_column='empresa_id'
    )
    nombre = models.CharField(max_length=150, db_column='nombre')
    evento = models.CharField(max_length=50, choices=EVENTO_CHOICES, db_column='evento')
    url = models.CharField(max_length=512, db_column='url')
    secreto = models.CharField(max_length=255, db_column='secreto')
    headers_adicionales = models.JSONField(default=dict, db_column='headers_adicionales')
    reintentos_max = models.IntegerField(default=3, db_column='reintentos_max')
    timeout_segundos = models.IntegerField(default=30, db_column='timeout_segundos')
    estado = models.CharField(max_length=20, choices=ESTADO_CHOICES, default='activo', db_column='estado')
    ultimo_envio_el = models.DateTimeField(null=True, blank=True, db_column='ultimo_envio_el')
    ultimo_estado_http = models.IntegerField(null=True, blank=True, db_column='ultimo_estado_http')
    ultimo_error = models.TextField(blank=True, null=True, db_column='ultimo_error')
    total_envios = models.IntegerField(default=0, db_column='total_envios')
    total_exitosos = models.IntegerField(default=0, db_column='total_exitosos')
    total_fallidos = models.IntegerField(default=0, db_column='total_fallidos')
    activo = models.BooleanField(default=True, db_column='activo')
    creado_el = models.DateTimeField(default=timezone.now, editable=False, db_column='creado_el')
    actualizado_el = models.DateTimeField(auto_now=True, db_column='actualizado_el')
    
    class Meta:
        db_table = 'webhook'
        unique_together = ['empresa', 'nombre']
        indexes = [
            models.Index(fields=['empresa', 'evento'], name='idx_webhook_empresa_evento'),
        ]
        verbose_name = 'Webhook'
        verbose_name_plural = 'Webhooks'
    
    def __str__(self):
        return f"{self.nombre} - {self.get_evento_display()}"


class EventoSistema(models.Model):
    """Cola de eventos del sistema para procesamiento de webhooks."""
    
    ESTADO_CHOICES = [
        ('pendiente', 'Pendiente'),
        ('procesando', 'Procesando'),
        ('enviado', 'Enviado'),
        ('error', 'Error'),
        ('cancelado', 'Cancelado'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    empresa_id = models.BigIntegerField(db_column='empresa_id')
    webhook = models.ForeignKey(
        Webhook,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='eventos',
        db_column='webhook_id'
    )
    tipo_evento = models.CharField(max_length=50, db_column='tipo_evento')
    datos = models.JSONField(db_column='datos')
    payload_enviado = models.JSONField(null=True, blank=True, db_column='payload_enviado')
    estado = models.CharField(max_length=20, choices=ESTADO_CHOICES, default='pendiente', db_column='estado')
    intentos = models.IntegerField(default=0, db_column='intentos')
    ultimo_intento_el = models.DateTimeField(null=True, blank=True, db_column='ultimo_intento_el')
    respuesta_http = models.IntegerField(null=True, blank=True, db_column='respuesta_http')
    respuesta_body = models.TextField(blank=True, null=True, db_column='respuesta_body')
    error = models.TextField(blank=True, null=True, db_column='error')
    creado_el = models.DateTimeField(default=timezone.now, editable=False, db_column='creado_el')
    procesado_el = models.DateTimeField(null=True, blank=True, db_column='procesado_el')
    
    class Meta:
        db_table = 'evento_sistema'
        indexes = [
            models.Index(fields=['empresa_id', 'tipo_evento'], name='idx_evento_empresa_tipo'),
            models.Index(fields=['estado', 'creado_el'], name='idx_evento_estado_fecha'),
        ]
        ordering = ['-creado_el']
        verbose_name = 'Evento del Sistema'
        verbose_name_plural = 'Eventos del Sistema'
    
    def __str__(self):
        return f"{self.tipo_evento} - {self.estado}"
