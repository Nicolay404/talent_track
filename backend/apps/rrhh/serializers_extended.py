"""
Serializers extendidos para RRHH: catálogos, calendarios, KPIs, contratos, documentos.
"""
from rest_framework import serializers
from .models_extended import (
    TipoAusencia,
    CalendarioLaboral,
    FeriadoInstitucional,
    DefinicionKPI,
    KPIEmpleado,
    PlantillaContrato,
    Contrato,
    ValidacionFichaje,
    IntegracionAPI,
    DocumentoInstitucional,
    VersionDocumento,
    PoliticaDepartamento,
    AceptacionDocumento,
    CumplimientoDocumental,
    SincronizacionLog,
    ErrorIntegracion,
)


class TipoAusenciaSerializer(serializers.ModelSerializer):
    """Serializer para tipos de ausencia."""
    
    class Meta:
        model = TipoAusencia
        fields = [
            'id', 'empresa', 'codigo', 'nombre', 'descripcion',
            'dias_maximo', 'requiere_aprobacion', 'requiere_documento',
            'pagado', 'porcentaje_pago', 'color', 'activo', 'orden', 'creado_el'
        ]
        read_only_fields = ['id', 'creado_el']


class FeriadoInstitucionalSerializer(serializers.ModelSerializer):
    """Serializer para feriados."""
    
    class Meta:
        model = FeriadoInstitucional
        fields = [
            'id', 'empresa', 'calendario', 'nombre', 'fecha', 'tipo',
            'recurrente', 'dia_mes', 'mes', 'observaciones', 'activo', 'creado_el'
        ]
        read_only_fields = ['id', 'creado_el']


class CalendarioLaboralSerializer(serializers.ModelSerializer):
    """Serializer para calendarios laborales."""
    feriados = FeriadoInstitucionalSerializer(many=True, read_only=True)
    
    class Meta:
        model = CalendarioLaboral
        fields = [
            'id', 'empresa', 'nombre', 'descripcion', 'ano',
            'dias_laborables', 'hora_inicio_jornada', 'hora_fin_jornada',
            'horas_jornada', 'es_default', 'activo', 'feriados', 'creado_el'
        ]
        read_only_fields = ['id', 'creado_el']


class DefinicionKPISerializer(serializers.ModelSerializer):
    """Serializer para definición de KPIs."""
    
    class Meta:
        model = DefinicionKPI
        fields = [
            'id', 'empresa', 'codigo', 'nombre', 'descripcion', 'tipo',
            'unidad', 'formula', 'variables', 'meta_default', 'peso_default',
            'frecuencia', 'categoria', 'es_global', 'aplica_a_puesto',
            'activo', 'creado_el', 'actualizado_el'
        ]
        read_only_fields = ['id', 'creado_el', 'actualizado_el']


class KPIEmpleadoSerializer(serializers.ModelSerializer):
    """Serializer para KPIs de empleado."""
    definicion_nombre = serializers.CharField(source='definicion_kpi.nombre', read_only=True)
    definicion_tipo = serializers.CharField(source='definicion_kpi.tipo', read_only=True)
    
    class Meta:
        model = KPIEmpleado
        fields = [
            'id', 'empleado', 'definicion_kpi', 'definicion_nombre',
            'definicion_tipo', 'periodo', 'meta', 'valor_actual', 'peso',
            'cumplimiento', 'observaciones', 'actualizado_el', 'creado_el'
        ]
        read_only_fields = ['id', 'creado_el', 'actualizado_el', 'cumplimiento']
    
    def create(self, validated_data):
        instance = super().create(validated_data)
        instance.cumplimiento = self._calcular_cumplimiento(instance)
        instance.save()
        return instance
    
    def update(self, instance, validated_data):
        instance = super().update(instance, validated_data)
        instance.cumplimiento = self._calcular_cumplimiento(instance)
        instance.save()
        return instance
    
    def _calcular_cumplimiento(self, instance):
        if instance.meta and instance.meta > 0:
            return min((instance.valor_actual / instance.meta) * 100, 100)
        return 0


class PlantillaContratoSerializer(serializers.ModelSerializer):
    """Serializer para plantillas de contrato."""
    
    class Meta:
        model = PlantillaContrato
        fields = [
            'id', 'empresa', 'codigo', 'nombre', 'tipo', 'descripcion',
            'contenido', 'variables', 'requiere_firma_digital', 'version',
            'activo', 'creado_el', 'actualizado_el'
        ]
        read_only_fields = ['id', 'creado_el', 'actualizado_el']


class ContratoSerializer(serializers.ModelSerializer):
    """Serializer para contratos."""
    empleado_nombre = serializers.SerializerMethodField()
    plantilla_nombre = serializers.CharField(source='plantilla.nombre', read_only=True)
    
    class Meta:
        model = Contrato
        fields = [
            'id', 'empleado', 'empleado_nombre', 'plantilla', 'plantilla_nombre',
            'numero_contrato', 'tipo', 'fecha_inicio', 'fecha_fin',
            'salario_mensual', 'moneda', 'jornada_horas', 'contenido_generado',
            'archivo_url', 'estado', 'fecha_firma_empleado', 'fecha_firma_empresa',
            'firmado_por', 'observaciones', 'creado_el', 'actualizado_el'
        ]
        read_only_fields = ['id', 'creado_el', 'actualizado_el', 'contenido_generado']
    
    def get_empleado_nombre(self, obj):
        return f"{obj.empleado.nombres} {obj.empleado.apellidos}"


class ValidacionFichajeSerializer(serializers.ModelSerializer):
    """Serializer para configuración de validación de fichaje."""
    
    class Meta:
        model = ValidacionFichaje
        fields = [
            'id', 'empresa', 'validar_ubicacion', 'radio_metros',
            'ubicaciones_permitidas', 'validar_ip', 'ips_permitidas',
            'validar_biometrico', 'tipo_biometrico', 'validar_foto',
            'tolerancia_entrada_minutos', 'tolerancia_salida_minutos',
            'permitir_fichaje_fuera_horario', 'activo', 'actualizado_el'
        ]
        read_only_fields = ['id', 'actualizado_el']


class IntegracionAPISerializer(serializers.ModelSerializer):
    """Serializer para integraciones API."""
    
    class Meta:
        model = IntegracionAPI
        fields = [
            'id', 'empresa', 'nombre', 'tipo', 'descripcion', 'proveedor',
            'url_base', 'api_key', 'configuracion', 'mapeo_campos', 'estado',
            'ultima_sincronizacion', 'ultimo_error', 'sincronizar_empleados',
            'sincronizar_asistencia', 'sincronizar_nomina', 'frecuencia_sync',
            'activo', 'creado_el', 'actualizado_el'
        ]
        read_only_fields = ['id', 'creado_el', 'actualizado_el', 'ultima_sincronizacion', 'ultimo_error']
        extra_kwargs = {
            'api_key': {'write_only': True},
            'api_secret': {'write_only': True},
        }


class GenerarContratoSerializer(serializers.Serializer):
    """Serializer para generar contrato desde plantilla."""
    empleado_id = serializers.UUIDField()
    plantilla_id = serializers.UUIDField()
    fecha_inicio = serializers.DateField()
    fecha_fin = serializers.DateField(required=False, allow_null=True)
    salario_mensual = serializers.DecimalField(max_digits=12, decimal_places=2)
    variables_extra = serializers.DictField(required=False, default=dict)


class MoverEmpleadoSerializer(serializers.Serializer):
    """Serializer para mover empleado entre departamentos/puestos."""
    empleado_id = serializers.UUIDField()
    nuevo_puesto_id = serializers.UUIDField(required=False)
    nueva_unidad_id = serializers.UUIDField(required=False)
    fecha_efectiva = serializers.DateField()
    motivo = serializers.CharField(max_length=255)


# ==================== SERIALIZERS DOCUMENTOS INSTITUCIONALES ====================

class VersionDocumentoSerializer(serializers.ModelSerializer):
    """Serializer para versiones de documentos."""
    editado_por_nombre = serializers.CharField(source='editado_por.full_name', read_only=True)
    aprobado_por_nombre = serializers.CharField(source='aprobado_por.full_name', read_only=True)
    
    class Meta:
        model = VersionDocumento
        fields = [
            'id', 'documento', 'version', 'descripcion_cambios',
            'archivo_url', 'archivo', 'editado_por', 'editado_por_nombre',
            'aprobado', 'aprobado_por', 'aprobado_por_nombre',
            'fecha_aprobacion', 'fecha_creacion'
        ]
        read_only_fields = ['id', 'fecha_creacion']


class DocumentoInstitucionalSerializer(serializers.ModelSerializer):
    """Serializer para documentos institucionales."""
    responsable_nombre = serializers.CharField(source='responsable.full_name', read_only=True)
    aprobado_por_nombre = serializers.CharField(source='aprobado_por.full_name', read_only=True)
    tipo_display = serializers.CharField(source='get_tipo_display', read_only=True)
    estado_display = serializers.CharField(source='get_estado_display', read_only=True)
    alcance_display = serializers.CharField(source='get_alcance_display', read_only=True)
    total_versiones = serializers.SerializerMethodField()
    departamentos_asignados = serializers.SerializerMethodField()
    
    class Meta:
        model = DocumentoInstitucional
        fields = [
            'id', 'empresa', 'codigo', 'titulo', 'tipo', 'tipo_display',
            'descripcion', 'version_actual', 'estado', 'estado_display',
            'alcance', 'alcance_display', 'responsable', 'responsable_nombre',
            'aprobado_por', 'aprobado_por_nombre', 'fecha_emision',
            'fecha_aprobacion', 'fecha_vigencia', 'fecha_revision',
            'archivo_url', 'archivo', 'requiere_aceptacion', 'notificar_cambios',
            'dias_para_revision', 'palabras_clave', 'activo',
            'total_versiones', 'departamentos_asignados',
            'creado_el', 'actualizado_el'
        ]
        read_only_fields = ['id', 'creado_el', 'actualizado_el']
    
    def get_total_versiones(self, obj):
        return obj.versiones.count()
    
    def get_departamentos_asignados(self, obj):
        return list(obj.asignaciones_departamento.filter(activo=True).values_list(
            'unidad__nombre', flat=True
        ))


class DocumentoInstitucionalDetalleSerializer(DocumentoInstitucionalSerializer):
    """Serializer con versiones incluidas."""
    versiones = VersionDocumentoSerializer(many=True, read_only=True)
    
    class Meta(DocumentoInstitucionalSerializer.Meta):
        fields = DocumentoInstitucionalSerializer.Meta.fields + ['versiones']


class PoliticaDepartamentoSerializer(serializers.ModelSerializer):
    """Serializer para asignación de políticas a unidades organizacionales."""
    documento_codigo = serializers.CharField(source='documento.codigo', read_only=True)
    documento_titulo = serializers.CharField(source='documento.titulo', read_only=True)
    unidad_nombre = serializers.CharField(source='unidad.nombre', read_only=True)
    asignado_por_nombre = serializers.CharField(source='asignado_por.full_name', read_only=True)
    
    class Meta:
        model = PoliticaDepartamento
        fields = [
            'id', 'documento', 'documento_codigo', 'documento_titulo',
            'unidad', 'unidad_nombre', 'obligatorio',
            'fecha_limite_aceptacion', 'notificar_empleados',
            'asignado_por', 'asignado_por_nombre', 'fecha_asignacion', 'activo'
        ]
        read_only_fields = ['id', 'fecha_asignacion']


class AceptacionDocumentoSerializer(serializers.ModelSerializer):
    """Serializer para aceptaciones de documentos."""
    documento_codigo = serializers.CharField(source='documento.codigo', read_only=True)
    documento_titulo = serializers.CharField(source='documento.titulo', read_only=True)
    empleado_nombre = serializers.CharField(source='empleado.nombre_completo', read_only=True)
    
    class Meta:
        model = AceptacionDocumento
        fields = [
            'id', 'documento', 'documento_codigo', 'documento_titulo',
            'version', 'empleado', 'empleado_nombre', 'aceptado',
            'fecha_aceptacion', 'ip_aceptacion', 'comentarios',
            'notificado', 'fecha_notificacion', 'creado_el'
        ]
        read_only_fields = ['id', 'creado_el']


class CumplimientoDocumentalSerializer(serializers.ModelSerializer):
    """Serializer para reportes de cumplimiento documental."""
    unidad_nombre = serializers.CharField(source='unidad.nombre', read_only=True)
    generado_por_nombre = serializers.CharField(source='generado_por.full_name', read_only=True)
    
    class Meta:
        model = CumplimientoDocumental
        fields = [
            'id', 'empresa', 'unidad', 'unidad_nombre', 'periodo',
            'total_documentos', 'documentos_obligatorios', 'total_empleados',
            'aceptaciones_requeridas', 'aceptaciones_completadas',
            'porcentaje_cumplimiento', 'documentos_pendientes', 'empleados_pendientes',
            'generado_el', 'generado_por', 'generado_por_nombre'
        ]
        read_only_fields = ['id', 'generado_el']


# ==================== SINCRONIZACIÓN E INTEGRACIONES ====================

class SincronizacionLogSerializer(serializers.ModelSerializer):
    """Serializer para logs de sincronización."""
    
    integracion_nombre = serializers.CharField(source='integracion.nombre', read_only=True)
    tipo_sync_display = serializers.CharField(source='get_tipo_sync_display', read_only=True)
    estado_display = serializers.CharField(source='get_estado_display', read_only=True)
    ejecutado_por_nombre = serializers.CharField(source='ejecutado_por.email', read_only=True)
    duracion_minutos = serializers.SerializerMethodField()
    
    class Meta:
        model = SincronizacionLog
        fields = [
            'id', 'integracion', 'integracion_nombre', 'tipo_sync', 'tipo_sync_display',
            'direccion', 'estado', 'estado_display', 'registros_procesados',
            'registros_exitosos', 'registros_error', 'tiempo_ejecucion_segundos',
            'duracion_minutos', 'payload_enviado', 'respuesta_recibida', 'errores',
            'inicio_el', 'finalizado_el', 'ejecutado_por', 'ejecutado_por_nombre'
        ]
        read_only_fields = ['id', 'inicio_el', 'finalizado_el']
    
    def get_duracion_minutos(self, obj):
        """Calcula la duración en minutos."""
        if obj.tiempo_ejecucion_segundos:
            return round(obj.tiempo_ejecucion_segundos / 60, 2)
        return None


class ErrorIntegracionSerializer(serializers.ModelSerializer):
    """Serializer para errores de integración."""
    
    integracion_nombre = serializers.CharField(source='integracion.nombre', read_only=True)
    sincronizacion_tipo = serializers.CharField(source='sincronizacion.tipo_sync', read_only=True)
    resuelto_por_nombre = serializers.CharField(source='resuelto_por.email', read_only=True)
    severidad_display = serializers.CharField(source='get_severidad_display', read_only=True)
    
    class Meta:
        model = ErrorIntegracion
        fields = [
            'id', 'sincronizacion', 'sincronizacion_tipo', 'integracion',
            'integracion_nombre', 'codigo_error', 'mensaje', 'detalle_tecnico',
            'stack_trace', 'severidad', 'severidad_display', 'endpoint',
            'metodo_http', 'codigo_http', 'resuelto', 'resuelto_el',
            'resuelto_por', 'resuelto_por_nombre', 'notas_resolucion', 'ocurrido_el'
        ]
        read_only_fields = ['id', 'ocurrido_el']


class CrearVersionSerializer(serializers.Serializer):
    """Serializer para crear nueva versión de documento."""
    version = serializers.CharField(max_length=20)
    descripcion_cambios = serializers.CharField()
    archivo = serializers.FileField(required=False)


class AsignarDepartamentosSerializer(serializers.Serializer):
    """Serializer para asignar documento a unidades organizacionales."""
    departamento_ids = serializers.ListField(child=serializers.UUIDField())  # Mantenemos nombre por compatibilidad
    obligatorio = serializers.BooleanField(default=True)
    fecha_limite = serializers.DateField(required=False)
    notificar = serializers.BooleanField(default=True)


class GenerarReporteCumplimientoSerializer(serializers.Serializer):
    """Serializer para generar reporte de cumplimiento."""
    unidad_id = serializers.UUIDField(required=False)
    periodo = serializers.CharField(max_length=7, required=False)  # YYYY-MM
