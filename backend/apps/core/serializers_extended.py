"""
Serializers para el módulo core extendido.
"""
from rest_framework import serializers
from .models_extended import (
    Pais,
    Banco,
    SectorIndustrial,
    Moneda,
    Feriado,
    ConfiguracionSistema,
    PlantillaEmail,
    TextoLegal,
    AlertaCritica,
    ConfiguracionAlerta,
    BannerMantenimiento,
    SystemBanner,
    SesionActiva,
    MetricaUso,
    KPIInstitucional,
    MedicionKPI,
    MetricaProceso,
    AlertaAuditoria,
    UmbralAlerta,
    InformeAuditoria,
    Webhook,
    EventoSistema,
)
from .models.institucional import DocumentoInstitucional


class PaisSerializer(serializers.ModelSerializer):
    """Serializer para catálogo de países."""

    class Meta:
        model = Pais
        fields = [
            'id',
            'nombre',
            'codigo_iso',
            'moneda_oficial',
            'simbolo_moneda',
            'empresa',
        ]


class SectorIndustrialSerializer(serializers.ModelSerializer):
    """Serializer para catálogo de sectores industriales."""

    class Meta:
        model = SectorIndustrial
        fields = [
            'id',
            'nombre',
            'empresa',
        ]


class BancoSerializer(serializers.ModelSerializer):
    """Serializer para catálogo de bancos."""

    pais_nombre = serializers.CharField(source='pais.nombre', read_only=True)

    class Meta:
        model = Banco
        fields = [
            'id',
            'nombre',
            'codigo_swift',
            'pais',
            'pais_nombre',
            'empresa',
        ]


class MonedaSerializer(serializers.ModelSerializer):
    """Serializer para el catálogo de monedas."""

    class Meta:
        model = Moneda
        fields = '__all__'


class FeriadoSerializer(serializers.ModelSerializer):
    """Serializer para el catálogo de feriados."""

    class Meta:
        model = Feriado
        fields = '__all__'


class ConfiguracionSistemaSerializer(serializers.ModelSerializer):
    """Serializer para configuración del sistema."""
    
    class Meta:
        model = ConfiguracionSistema
        fields = [
            'id', 'clave', 'valor', 'tipo', 'categoria',
            'descripcion', 'es_publico', 'actualizado_el'
        ]
        read_only_fields = ['id', 'actualizado_el']


class PlantillaEmailSerializer(serializers.ModelSerializer):
    """Serializer para plantillas de email."""
    
    class Meta:
        model = PlantillaEmail
        fields = [
            'id', 'empresa', 'codigo', 'tipo', 'nombre',
            'asunto_es', 'asunto_en', 'cuerpo_es', 'cuerpo_en',
            'variables_disponibles', 'activo', 'creado_el', 'actualizado_el'
        ]
        read_only_fields = ['id', 'creado_el', 'actualizado_el']


class TextoLegalSerializer(serializers.ModelSerializer):
    """Serializer para textos legales."""
    
    class Meta:
        model = TextoLegal
        fields = [
            'id', 'empresa', 'tipo', 'titulo_es', 'titulo_en',
            'contenido_es', 'contenido_en', 'version', 'activo',
            'fecha_vigencia', 'creado_el', 'actualizado_el'
        ]
        read_only_fields = ['id', 'creado_el', 'actualizado_el']


class AlertaCriticaSerializer(serializers.ModelSerializer):
    """Serializer para alertas críticas."""
    
    class Meta:
        model = AlertaCritica
        fields = [
            'id', 'empresa', 'tipo', 'titulo', 'descripcion',
            'detalles', 'estado', 'prioridad', 'usuario_afectado',
            'ip', 'resuelta_por', 'fecha_resolucion', 'notas_resolucion',
            'creado_el'
        ]
        read_only_fields = ['id', 'creado_el']


class ConfiguracionAlertaSerializer(serializers.ModelSerializer):
    """Serializer para configuración de alertas."""
    
    class Meta:
        model = ConfiguracionAlerta
        fields = [
            'id', 'empresa', 'tipo_alerta', 'habilitada', 'umbral',
            'periodo_minutos', 'notificar_email', 'emails_destino',
            'notificar_push', 'accion_automatica', 'creado_el'
        ]
        read_only_fields = ['id', 'creado_el']


class BannerMantenimientoSerializer(serializers.ModelSerializer):
    """Serializer para banners de mantenimiento."""
    
    class Meta:
        model = BannerMantenimiento
        fields = [
            'id', 'empresa', 'tipo', 'titulo', 'mensaje',
            'fecha_inicio', 'fecha_fin', 'fecha_mantenimiento_inicio',
            'fecha_mantenimiento_fin', 'mostrar_countdown', 'color',
            'activo', 'creado_por', 'creado_el'
        ]
        read_only_fields = ['id', 'creado_el']


class SystemBannerSerializer(serializers.ModelSerializer):
    """Serializer para SystemBanner con soporte de segmentación."""

    empresas_nombres = serializers.SerializerMethodField()
    roles_nombres = serializers.SerializerMethodField()

    class Meta:
        model = SystemBanner
        fields = [
            'id',
            'titulo',
            'mensaje',
            'tipo',
            'fecha_inicio',
            'fecha_fin',
            'target_audience',
            'empresas',
            'empresas_nombres',
            'roles',
            'roles_nombres',
            'activo',
            'mostrar_countdown',
            'requiere_confirmacion',
        ]
        read_only_fields = ['id']

    def get_empresas_nombres(self, obj):
        return [e.razon_social for e in obj.empresas.all()]

    def get_roles_nombres(self, obj):
        return [r.nombre for r in obj.roles.all()]


class SesionActivaSerializer(serializers.ModelSerializer):
    """Serializer para sesiones activas, adaptado al dashboard de SuperAdmin.

    Devuelve una estructura pensada para el frontend:
    - usuario: { id, email, nombre_completo, rol, empresa }
    - direccion_ip, agente_usuario, ubicacion
    - inicio_sesion (creada_el), ultima_actividad (ultimo_acceso), activa
    """

    usuario = serializers.SerializerMethodField()
    direccion_ip = serializers.CharField(source='ip')
    agente_usuario = serializers.CharField(source='user_agent')
    inicio_sesion = serializers.DateTimeField(source='creada_el')
    ultima_actividad = serializers.DateTimeField(source='ultimo_acceso')

    class Meta:
        model = SesionActiva
        fields = [
            'id', 'usuario', 'direccion_ip', 'agente_usuario',
            'ubicacion', 'inicio_sesion', 'ultima_actividad',
            'activa',
        ]
        read_only_fields = ['id', 'inicio_sesion', 'ultima_actividad']

    def get_usuario(self, obj):
        user = obj.usuario

        # Nombre completo similar a UserSerializer
        nombre_completo = user.username or user.email
        try:
            empleado = getattr(user, 'empleado', None)
            if empleado:
                nombres = getattr(empleado, 'nombres', '') or ''
                apellidos = getattr(empleado, 'apellidos', '') or ''
                full_name = f"{nombres} {apellidos}".strip()
                if full_name:
                    nombre_completo = full_name
        except Exception:
            pass

        # Rol principal (primer rol asignado)
        rol_principal = None
        try:
            first_role = user.roles.first()
            rol_principal = first_role.nombre if first_role else None
        except Exception:
            rol_principal = None

        # Empresa asociada (si existe relación EmpresaUsuario)
        empresa_nombre = None
        try:
            rel = user.empresa_usuarios.select_related('empresa').first()
            if rel and rel.empresa:
                empresa_nombre = rel.empresa.razon_social
        except Exception:
            empresa_nombre = None

        return {
            'id': str(user.id),
            'email': user.email,
            'nombre_completo': nombre_completo,
            'rol': rol_principal or '',
            'empresa': empresa_nombre,
        }


class MetricaUsoSerializer(serializers.ModelSerializer):
    """Serializer para métricas de uso."""
    
    class Meta:
        model = MetricaUso
        fields = [
            'id', 'empresa', 'fecha', 'usuarios_activos', 'nuevos_usuarios',
            'logins', 'acciones_realizadas', 'solicitudes_creadas',
            'documentos_subidos', 'errores', 'tiempo_respuesta_promedio',
            'detalles'
        ]
        read_only_fields = ['id']


class ForzarDesconexionSerializer(serializers.Serializer):
    """Serializer para forzar desconexión."""
    sesion_ids = serializers.ListField(
        child=serializers.UUIDField(),
        required=False
    )
    usuario_id = serializers.UUIDField(required=False)
    motivo = serializers.CharField(max_length=255)
    
    def validate(self, data):
        if not data.get('sesion_ids') and not data.get('usuario_id'):
            raise serializers.ValidationError(
                "Debe proporcionar sesion_ids o usuario_id"
            )
        return data


# ==================== SERIALIZERS DE AUDITORÍA ====================

class KPIInstitucionalSerializer(serializers.ModelSerializer):
    """Serializer para KPIs institucionales."""
    categoria_display = serializers.CharField(source='get_categoria_display', read_only=True)
    tipo_medicion_display = serializers.CharField(source='get_tipo_medicion_display', read_only=True)
    ultima_medicion = serializers.SerializerMethodField()
    tendencia = serializers.SerializerMethodField()
    
    class Meta:
        model = KPIInstitucional
        fields = [
            'id', 'empresa', 'codigo', 'nombre', 'descripcion',
            'categoria', 'categoria_display', 'tipo_medicion', 'tipo_medicion_display',
            'valor_objetivo', 'umbral_alerta', 'umbral_critico', 'es_mayor_mejor',
            'formula', 'origen_datos', 'activo', 'creado_el',
            'ultima_medicion', 'tendencia'
        ]
        read_only_fields = ['id', 'creado_el']
    
    def get_ultima_medicion(self, obj):
        ultima = obj.mediciones.first()
        if ultima:
            return {
                'valor': float(ultima.valor),
                'periodo': ultima.periodo,
                'estado': ultima.estado,
                'variacion': float(ultima.variacion) if ultima.variacion else None
            }
        return None
    
    def get_tendencia(self, obj):
        mediciones = obj.mediciones.order_by('-periodo')[:6]
        return [
            {'periodo': m.periodo, 'valor': float(m.valor), 'estado': m.estado}
            for m in reversed(list(mediciones))
        ]


class MedicionKPISerializer(serializers.ModelSerializer):
    """Serializer para mediciones de KPI."""
    kpi_codigo = serializers.CharField(source='kpi.codigo', read_only=True)
    kpi_nombre = serializers.CharField(source='kpi.nombre', read_only=True)
    unidad_nombre = serializers.CharField(source='unidad.nombre', read_only=True)
    estado_display = serializers.CharField(source='get_estado_display', read_only=True)
    
    class Meta:
        model = MedicionKPI
        fields = [
            'id', 'kpi', 'kpi_codigo', 'kpi_nombre', 'unidad', 'unidad_nombre',
            'periodo', 'valor', 'valor_anterior', 'variacion',
            'estado', 'estado_display', 'notas', 'medido_el'
        ]
        read_only_fields = ['id', 'medido_el']


class MetricaProcesoSerializer(serializers.ModelSerializer):
    """Serializer para métricas de procesos."""
    proceso_display = serializers.CharField(source='get_proceso_display', read_only=True)
    unidad_nombre = serializers.CharField(source='unidad.nombre', read_only=True)
    
    class Meta:
        model = MetricaProceso
        fields = [
            'id', 'empresa', 'unidad', 'unidad_nombre', 'proceso', 'proceso_display', 'periodo',
            'tiempo_promedio_dias', 'tiempo_minimo_dias', 'tiempo_maximo_dias', 'tiempo_objetivo_dias',
            'total_solicitudes', 'solicitudes_aprobadas', 'solicitudes_rechazadas', 'solicitudes_pendientes',
            'porcentaje_cumplimiento', 'porcentaje_dentro_tiempo',
            'detalles', 'generado_el'
        ]
        read_only_fields = ['id', 'generado_el']


class AlertaAuditoriaSerializer(serializers.ModelSerializer):
    """Serializer para alertas de auditoría."""
    tipo_display = serializers.CharField(source='get_tipo_display', read_only=True)
    severidad_display = serializers.CharField(source='get_severidad_display', read_only=True)
    estado_display = serializers.CharField(source='get_estado_display', read_only=True)
    kpi_nombre = serializers.CharField(source='kpi_afectado.nombre', read_only=True)
    unidad_nombre = serializers.CharField(source='unidad_afectada.nombre', read_only=True)
    revisada_por_nombre = serializers.CharField(source='revisada_por.full_name', read_only=True)
    
    class Meta:
        model = AlertaAuditoria
        fields = [
            'id', 'empresa', 'tipo', 'tipo_display', 'severidad', 'severidad_display',
            'estado', 'estado_display', 'titulo', 'descripcion',
            'proceso_afectado', 'kpi_afectado', 'kpi_nombre', 
            'unidad_afectada', 'unidad_nombre', 'usuario_afectado',
            'valor_detectado', 'valor_esperado', 'desviacion',
            'datos_adicionales', 'detectada_el',
            'revisada_por', 'revisada_por_nombre', 'revisada_el',
            'resolucion', 'resuelta_el'
        ]
        read_only_fields = ['id', 'detectada_el']


class UmbralAlertaSerializer(serializers.ModelSerializer):
    """Serializer para configuración de umbrales."""
    metrica_display = serializers.CharField(source='get_metrica_display', read_only=True)
    comparador_display = serializers.CharField(source='get_comparador_display', read_only=True)
    kpi_nombre = serializers.CharField(source='kpi.nombre', read_only=True)
    
    class Meta:
        model = UmbralAlerta
        fields = [
            'id', 'empresa', 'nombre', 'descripcion',
            'metrica', 'metrica_display', 'proceso', 'kpi', 'kpi_nombre',
            'comparador', 'comparador_display', 'valor_umbral', 'valor_umbral_max',
            'severidad_alerta', 'activo', 'creado_el'
        ]
        read_only_fields = ['id', 'creado_el']


class InformeAuditoriaSerializer(serializers.ModelSerializer):
    """Serializer para informes de auditoría."""
    tipo_display = serializers.CharField(source='get_tipo_display', read_only=True)
    estado_display = serializers.CharField(source='get_estado_display', read_only=True)
    generado_por_nombre = serializers.CharField(source='generado_por.full_name', read_only=True)
    firmado_por_nombre = serializers.CharField(source='firmado_por.full_name', read_only=True)
    
    class Meta:
        model = InformeAuditoria
        fields = [
            'id', 'empresa', 'tipo', 'tipo_display', 'estado', 'estado_display',
            'titulo', 'numero_informe', 'periodo_inicio', 'periodo_fin',
            'resumen_ejecutivo', 'hallazgos', 'recomendaciones', 'conclusiones',
            'metricas_incluidas', 'kpis_incluidos', 'archivo_pdf',
            'firmado_digitalmente', 'firma_hash', 'firmado_por', 'firmado_por_nombre', 'firmado_el',
            'generado_por', 'generado_por_nombre', 'generado_el'
        ]
        read_only_fields = ['id', 'generado_el', 'numero_informe']


class GenerarInformeSerializer(serializers.Serializer):
    """Serializer para generar un informe de auditoría."""
    tipo = serializers.ChoiceField(choices=InformeAuditoria.TIPO_CHOICES)
    titulo = serializers.CharField(max_length=200)
    fecha_inicio = serializers.DateField()
    fecha_fin = serializers.DateField()
    kpis_incluidos = serializers.ListField(child=serializers.UUIDField(), required=False)
    procesos_incluidos = serializers.ListField(child=serializers.CharField(), required=False)
    resumen_ejecutivo = serializers.CharField(required=False)
    conclusiones = serializers.CharField(required=False)


class FirmarInformeSerializer(serializers.Serializer):
    """Serializer para firmar digitalmente un informe."""
    password = serializers.CharField(write_only=True)
    observaciones = serializers.CharField(required=False)


class RevisarAlertaSerializer(serializers.Serializer):
    """Serializer para revisar/resolver una alerta."""
    accion = serializers.ChoiceField(choices=['revisar', 'resolver', 'descartar'])
    resolucion = serializers.CharField(required=False)


class GenerarMetricasSerializer(serializers.Serializer):
    """Serializer para generar métricas de procesos."""
    periodo = serializers.CharField(max_length=7, required=False)  # YYYY-MM
    procesos = serializers.ListField(child=serializers.CharField(), required=False)
    unidad_id = serializers.UUIDField(required=False)


# ==================== WEBHOOKS Y EVENTOS ====================

class WebhookSerializer(serializers.ModelSerializer):
    """Serializer para Webhook."""
    
    empresa_nombre = serializers.CharField(source='empresa.razon_social', read_only=True)
    evento_display = serializers.CharField(source='get_evento_display', read_only=True)
    estado_display = serializers.CharField(source='get_estado_display', read_only=True)
    tasa_exito = serializers.SerializerMethodField()
    
    class Meta:
        model = Webhook
        fields = [
            'id', 'empresa', 'empresa_nombre', 'nombre', 'evento', 'evento_display',
            'url', 'secreto', 'headers_adicionales', 'reintentos_max',
            'timeout_segundos', 'estado', 'estado_display',
            'ultimo_envio_el', 'ultimo_estado_http', 'ultimo_error',
            'total_envios', 'total_exitosos', 'total_fallidos', 'tasa_exito',
            'activo', 'creado_el', 'actualizado_el'
        ]
        read_only_fields = [
            'id', 'ultimo_envio_el', 'ultimo_estado_http', 'ultimo_error',
            'total_envios', 'total_exitosos', 'total_fallidos',
            'creado_el', 'actualizado_el'
        ]
        extra_kwargs = {
            'secreto': {'write_only': True}
        }
    
    def get_tasa_exito(self, obj):
        """Calcula la tasa de éxito del webhook."""
        if obj.total_envios == 0:
            return 0.0
        return round((obj.total_exitosos / obj.total_envios) * 100, 2)


class EventoSistemaSerializer(serializers.ModelSerializer):
    """Serializer para EventoSistema."""
    
    webhook_nombre = serializers.CharField(source='webhook.nombre', read_only=True)
    estado_display = serializers.CharField(source='get_estado_display', read_only=True)
    tiempo_procesamiento = serializers.SerializerMethodField()
    
    class Meta:
        model = EventoSistema
        fields = [
            'id', 'empresa_id', 'webhook', 'webhook_nombre',
            'tipo_evento', 'datos', 'payload_enviado', 'estado', 'estado_display',
            'intentos', 'ultimo_intento_el', 'respuesta_http',
            'respuesta_body', 'error', 'creado_el', 'procesado_el',
            'tiempo_procesamiento'
        ]
        read_only_fields = [
            'id', 'intentos', 'ultimo_intento_el', 'respuesta_http',
            'respuesta_body', 'error', 'creado_el', 'procesado_el'
        ]
    
    def get_tiempo_procesamiento(self, obj):
        """Calcula el tiempo de procesamiento en segundos."""
        if obj.procesado_el and obj.creado_el:
            delta = obj.procesado_el - obj.creado_el
            return round(delta.total_seconds(), 2)
        return None


class DocumentoInstitucionalSerializer(serializers.ModelSerializer):
    class Meta:
        model = DocumentoInstitucional
        fields = "__all__"
