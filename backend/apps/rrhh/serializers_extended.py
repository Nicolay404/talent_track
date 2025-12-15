"""
Serializers extendidos para RRHH: catálogos, calendarios, KPIs, contratos.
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
