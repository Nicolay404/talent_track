"""
Serializers adicionales para nuevos modelos de HR.
"""
from rest_framework import serializers
from .models import (
    Geocerca,
    EventoGeocerca,
    ReporteProgramado,
    EjecucionReporte,
    ExportacionNomina,
    DetalleNominaEmpleado,
    HistorialPuesto,
    AprobacionAusencia,
)


class GeocercaSerializer(serializers.ModelSerializer):
    """Serializer para Geocerca."""
    
    class Meta:
        model = Geocerca
        fields = [
            'id', 'empresa_id', 'nombre', 'descripcion', 'tipo', 
            'coordenadas', 'radio_metros', 'color', 'activo',
            'creado_el', 'actualizado_el'
        ]
        read_only_fields = ['id', 'creado_el', 'actualizado_el']
    
    def validate_coordenadas(self, value):
        """Validar estructura de coordenadas según el tipo."""
        tipo = self.initial_data.get('tipo')
        
        if tipo == 'CIRCULO':
            if 'centro' not in value or 'radio' not in value:
                raise serializers.ValidationError(
                    "Para tipo CIRCULO se requiere: {centro: {lat, lng}, radio: int}"
                )
            centro = value.get('centro', {})
            if 'lat' not in centro or 'lng' not in centro:
                raise serializers.ValidationError(
                    "Centro debe contener 'lat' y 'lng'"
                )
        
        elif tipo == 'POLIGONO':
            if 'puntos' not in value:
                raise serializers.ValidationError(
                    "Para tipo POLIGONO se requiere: {puntos: [{lat, lng}, ...]}"
                )
            puntos = value.get('puntos', [])
            if len(puntos) < 3:
                raise serializers.ValidationError(
                    "Un polígono debe tener al menos 3 puntos"
                )
        
        return value


class EventoGeocercaSerializer(serializers.ModelSerializer):
    """Serializer para EventoGeocerca."""
    
    empleado_nombre = serializers.CharField(source='empleado.get_nombre_completo', read_only=True)
    geocerca_nombre = serializers.CharField(source='geocerca.nombre', read_only=True)
    
    class Meta:
        model = EventoGeocerca
        fields = [
            'id', 'empresa_id', 'empleado', 'empleado_nombre',
            'geocerca', 'geocerca_nombre', 'tipo_evento',
            'latitud', 'longitud', 'distancia_metros',
            'evento_asistencia', 'fecha_hora'
        ]
        read_only_fields = ['id', 'fecha_hora']


class ReporteProgramadoSerializer(serializers.ModelSerializer):
    """Serializer para ReporteProgramado."""
    
    creado_por_nombre = serializers.CharField(source='creado_por.email', read_only=True)
    
    class Meta:
        model = ReporteProgramado
        fields = [
            'id', 'empresa', 'nombre', 'descripcion', 'tipo', 'formato',
            'parametros', 'frecuencia_cron', 'zona_horaria',
            'destinatarios', 'incluir_admin', 'activo',
            'ultima_ejecucion', 'proxima_ejecucion', 'total_ejecuciones',
            'creado_por', 'creado_por_nombre', 'creado_el', 'actualizado_el'
        ]
        read_only_fields = ['id', 'ultima_ejecucion', 'proxima_ejecucion', 
                           'total_ejecuciones', 'creado_el', 'actualizado_el']


class EjecucionReporteSerializer(serializers.ModelSerializer):
    """Serializer para EjecucionReporte."""
    
    reporte_nombre = serializers.CharField(source='reporte.nombre', read_only=True)
    
    class Meta:
        model = EjecucionReporte
        fields = [
            'id', 'reporte', 'reporte_nombre', 'estado',
            'archivo_url', 'archivo_nombre', 'archivo_tamano_bytes',
            'registros_procesados', 'tiempo_generacion_segundos',
            'error', 'inicio_el', 'finalizado_el'
        ]
        read_only_fields = ['id', 'inicio_el', 'finalizado_el']


class DetalleNominaEmpleadoSerializer(serializers.ModelSerializer):
    """Serializer para DetalleNominaEmpleado."""
    
    class Meta:
        model = DetalleNominaEmpleado
        fields = [
            'id', 'exportacion', 'empleado', 'codigo_empleado',
            'nombres_completos', 'puesto', 'sucursal',
            'dias_trabajados', 'horas_trabajadas', 'horas_extras',
            'minutos_tardanza', 'dias_ausencia', 'dias_vacaciones',
            'dias_permisos_pagados', 'dias_permisos_no_pagados',
            'salario_base', 'horas_extras_pago', 'bonos',
            'descuentos', 'total_neto', 'observaciones', 'datos_extra'
        ]
        read_only_fields = ['id']


class ExportacionNominaSerializer(serializers.ModelSerializer):
    """Serializer para ExportacionNomina."""
    
    empresa_nombre = serializers.CharField(source='empresa.razon_social', read_only=True)
    generado_por_nombre = serializers.CharField(source='generado_por.email', read_only=True)
    detalles_empleados = DetalleNominaEmpleadoSerializer(many=True, read_only=True)
    
    class Meta:
        model = ExportacionNomina
        fields = [
            'id', 'empresa', 'empresa_nombre', 'periodo',
            'fecha_inicio', 'fecha_fin', 'total_empleados',
            'total_horas', 'total_horas_extras', 'total_dias_ausencia',
            'total_dias_vacaciones', 'total_salario_base',
            'total_horas_extras_pago', 'total_descuentos', 'total_neto',
            'detalle', 'archivo_url', 'formato', 'estado',
            'observaciones', 'error', 'integracion',
            'enviado_erp_el', 'generado_por', 'generado_por_nombre',
            'generado_el', 'detalles_empleados'
        ]
        read_only_fields = ['id', 'generado_el', 'enviado_erp_el']


class HistorialPuestoSerializer(serializers.ModelSerializer):
    """Serializer para HistorialPuesto."""
    
    empleado_nombre = serializers.CharField(source='empleado.get_nombre_completo', read_only=True)
    puesto_anterior_nombre = serializers.CharField(source='puesto_anterior.nombre', read_only=True)
    puesto_nuevo_nombre = serializers.CharField(source='puesto_nuevo.nombre', read_only=True)
    sucursal_anterior_nombre = serializers.CharField(source='sucursal_anterior.nombre', read_only=True)
    sucursal_nueva_nombre = serializers.CharField(source='sucursal_nueva.nombre', read_only=True)
    aprobado_por_nombre = serializers.CharField(source='aprobado_por.email', read_only=True)
    
    class Meta:
        model = HistorialPuesto
        fields = [
            'id', 'empresa_id', 'empleado', 'empleado_nombre',
            'puesto_anterior', 'puesto_anterior_nombre',
            'puesto_nuevo', 'puesto_nuevo_nombre',
            'sucursal_anterior', 'sucursal_anterior_nombre',
            'sucursal_nueva', 'sucursal_nueva_nombre',
            'fecha_cambio', 'fecha_efectiva', 'motivo', 'descripcion',
            'salario_anterior', 'salario_nuevo',
            'aprobado_por', 'aprobado_por_nombre',
            'documento_soporte', 'activo', 'creado_por', 'creado_el'
        ]
        read_only_fields = ['id', 'creado_el']


class AprobacionAusenciaSerializer(serializers.ModelSerializer):
    """Serializer para AprobacionAusencia."""
    
    aprobador_nombre = serializers.CharField(source='aprobador.email', read_only=True)
    solicitud_info = serializers.SerializerMethodField()
    
    class Meta:
        model = AprobacionAusencia
        fields = [
            'id', 'empresa_id', 'solicitud', 'solicitud_info',
            'aprobador', 'aprobador_nombre', 'accion',
            'comentario', 'nivel', 'fecha'
        ]
        read_only_fields = ['id', 'fecha']
    
    def get_solicitud_info(self, obj):
        """Información resumida de la solicitud."""
        return {
            'id': obj.solicitud.id,
            'empleado': obj.solicitud.empleado.get_nombre_completo(),
            'tipo': obj.solicitud.tipo_ausencia.nombre,
            'fecha_inicio': obj.solicitud.fecha_inicio,
            'fecha_fin': obj.solicitud.fecha_fin,
        }
