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


class NotificacionMasiva(models.Model):
    """Registro de notificaciones masivas enviadas."""
    
    CANAL_CHOICES = [
        ('email', 'Email'),
        ('push', 'Push Notification'),
        ('ambos', 'Email y Push'),
    ]
    
    ESTADO_CHOICES = [
        ('pendiente', 'Pendiente'),
        ('enviando', 'Enviando'),
        ('completada', 'Completada'),
        ('fallida', 'Fallida'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    empresa = models.ForeignKey(
        'companies.Empresa',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='notificaciones_masivas',
        db_column='empresa_id'
    )
    asunto = models.CharField(max_length=255, db_column='asunto')
    mensaje = models.TextField(db_column='mensaje')
    canal = models.CharField(max_length=20, choices=CANAL_CHOICES, db_column='canal')
    destinatarios_tipo = models.CharField(max_length=50, db_column='destinatarios_tipo')  # todos, rol, lista
    destinatarios_filtro = models.JSONField(default=dict, db_column='destinatarios_filtro')
    total_destinatarios = models.IntegerField(default=0, db_column='total_destinatarios')
    enviados = models.IntegerField(default=0, db_column='enviados')
    fallidos = models.IntegerField(default=0, db_column='fallidos')
    estado = models.CharField(max_length=20, choices=ESTADO_CHOICES, default='pendiente', db_column='estado')
    enviado_por = models.ForeignKey(
        'users.User',
        on_delete=models.SET_NULL,
        null=True,
        related_name='notificaciones_enviadas',
        db_column='enviado_por_id'
    )
    fecha_programada = models.DateTimeField(blank=True, null=True, db_column='fecha_programada')
    fecha_envio = models.DateTimeField(blank=True, null=True, db_column='fecha_envio')
    creado_el = models.DateTimeField(default=timezone.now, editable=False, db_column='creado_el')

    class Meta:
        db_table = 'notificacion_masiva'
        ordering = ['-creado_el']
        verbose_name = 'Notificación Masiva'
        verbose_name_plural = 'Notificaciones Masivas'

    def __str__(self):
        return f"{self.asunto} ({self.estado})"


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
