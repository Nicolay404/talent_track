from rest_framework import serializers
from .models import Empleado, RegistroAsistencia, SolicitudPermiso, Tarea, Documento
from apps.users.serializers import UserSerializer
from apps.companies.serializers import EmpresaSerializer, PuestoSerializer


class EmpleadoSerializer(serializers.ModelSerializer):
    usuario_data = UserSerializer(source='usuario', read_only=True)
    empresa_data = EmpresaSerializer(source='empresa', read_only=True)
    puesto_data = PuestoSerializer(source='puesto', read_only=True)
    
    class Meta:
        model = Empleado
        fields = [
            'id', 'usuario', 'usuario_data', 'empresa', 'empresa_data',
            'nombres', 'apellidos', 'telefono', 'direccion', 
            'fecha_nacimiento', 'fecha_contratacion', 'salario',
            'puesto', 'puesto_data', 'estado', 'creado_el'
        ]
        read_only_fields = ['id', 'creado_el']


class RegistroAsistenciaSerializer(serializers.ModelSerializer):
    empleado_data = EmpleadoSerializer(source='empleado', read_only=True)
    
    class Meta:
        model = RegistroAsistencia
        fields = [
            'id', 'empleado', 'empleado_data', 'fecha',
            'hora_entrada', 'hora_salida', 'observaciones', 'creado_el'
        ]
        read_only_fields = ['id', 'creado_el']
    
    def validate(self, data):
        """Validar que hora_salida sea después de hora_entrada."""
        if data.get('hora_entrada') and data.get('hora_salida'):
            if data['hora_salida'] <= data['hora_entrada']:
                raise serializers.ValidationError(
                    "La hora de salida debe ser posterior a la hora de entrada."
                )
        return data


class SolicitudPermisoSerializer(serializers.ModelSerializer):
    empleado_data = EmpleadoSerializer(source='empleado', read_only=True)
    aprobado_por_data = UserSerializer(source='aprobado_por', read_only=True)
    
    class Meta:
        model = SolicitudPermiso
        fields = [
            'id', 'empleado', 'empleado_data', 'tipo_solicitud',
            'fecha_solicitud', 'fecha_inicio', 'fecha_fin',
            'dias_solicitados', 'razon', 'estado',
            'aprobado_por', 'aprobado_por_data', 'fecha_respuesta', 'creado_el'
        ]
        read_only_fields = ['id', 'fecha_solicitud', 'aprobado_por', 'fecha_respuesta', 'creado_el']
    
    def validate(self, data):
        """Validar fechas de la solicitud."""
        if data.get('fecha_inicio') and data.get('fecha_fin'):
            if data['fecha_fin'] < data['fecha_inicio']:
                raise serializers.ValidationError(
                    "La fecha de fin debe ser posterior a la fecha de inicio."
                )
        return data


class TareaSerializer(serializers.ModelSerializer):
    assignedTo_data = UserSerializer(source='assignedTo', read_only=True)
    createdBy_data = UserSerializer(source='createdBy', read_only=True)
    empresa_data = EmpresaSerializer(source='empresa', read_only=True)
    
    class Meta:
        model = Tarea
        fields = [
            'id', 'empresa', 'empresa_data', 'title', 'description',
            'assignedTo', 'assignedTo_data', 'createdBy', 'createdBy_data',
            'priority', 'status', 'dueDate', 'createdAt', 'updatedAt'
        ]
        read_only_fields = ['id', 'createdBy', 'createdAt', 'updatedAt']


class DocumentoSerializer(serializers.ModelSerializer):
    empleado_data = EmpleadoSerializer(source='empleado', read_only=True)
    empresa_data = EmpresaSerializer(source='empresa', read_only=True)
    subido_por_data = UserSerializer(source='subido_por', read_only=True)
    
    class Meta:
        model = Documento
        fields = [
            'id', 'empresa', 'empresa_data', 'empleado', 'empleado_data',
            'nombre', 'tipo', 'archivo_url', 'descripcion',
            'subido_por', 'subido_por_data', 'creado_el'
        ]
        read_only_fields = ['id', 'subido_por', 'creado_el']
