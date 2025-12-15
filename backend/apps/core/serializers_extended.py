"""
Serializers para el módulo core extendido.
"""
from rest_framework import serializers
from .models_extended import (
    ConfiguracionSistema,
    PlantillaEmail,
    TextoLegal,
    AlertaCritica,
    ConfiguracionAlerta,
    BannerMantenimiento,
    NotificacionMasiva,
    SesionActiva,
    MetricaUso,
)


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


class NotificacionMasivaSerializer(serializers.ModelSerializer):
    """Serializer para notificaciones masivas."""
    
    class Meta:
        model = NotificacionMasiva
        fields = [
            'id', 'empresa', 'asunto', 'mensaje', 'canal',
            'destinatarios_tipo', 'destinatarios_filtro',
            'total_destinatarios', 'enviados', 'fallidos', 'estado',
            'enviado_por', 'fecha_programada', 'fecha_envio', 'creado_el'
        ]
        read_only_fields = ['id', 'enviados', 'fallidos', 'fecha_envio', 'creado_el']


class SesionActivaSerializer(serializers.ModelSerializer):
    """Serializer para sesiones activas."""
    usuario_email = serializers.CharField(source='usuario.email', read_only=True)
    
    class Meta:
        model = SesionActiva
        fields = [
            'id', 'usuario', 'usuario_email', 'ip', 'user_agent',
            'dispositivo', 'ubicacion', 'ultimo_acceso', 'creada_el',
            'activa', 'forzar_cierre', 'motivo_cierre'
        ]
        read_only_fields = ['id', 'creada_el', 'ultimo_acceso']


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
