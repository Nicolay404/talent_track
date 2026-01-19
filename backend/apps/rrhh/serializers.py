from rest_framework import serializers
from .models import RegistroAsistencia, SolicitudPermiso, Tarea, Documento
from apps.hr.models import Empleado
from apps.users.serializers import UserSerializer
from apps.users.models import User
from apps.companies.serializers import EmpresaSerializer
from apps.companies.models import UnidadOrganizacional
from apps.hr.models import Puesto


class PuestoSerializer(serializers.ModelSerializer):
    """Serializer básico para Puesto (hr.Puesto).

    Se utiliza solo para exponer información de lectura
    del puesto asociado a un empleado legacy de RRHH.
    """

    class Meta:
        model = Puesto
        fields = [
            "id",
            "empresa_id",
            "nombre",
            "descripcion",
            "nivel",
            "salario_referencial",
            "unidad",
        ]


class EmpleadoSerializer(serializers.ModelSerializer):
    puesto_data = PuestoSerializer(source='puesto', read_only=True)
    # Mapeo de campos solicitado por el frontend
    fecha_contratacion = serializers.DateField(source='fecha_ingreso')
    salario = serializers.SerializerMethodField()
    departamento_id = serializers.PrimaryKeyRelatedField(
        source='sucursal', 
        queryset=UnidadOrganizacional.objects.all()
    )

    class Meta:
        model = Empleado
        fields = [
            'id', 'nombres', 'apellidos', 'email', 'telefono', 'direccion', 
            'fecha_nacimiento', 'fecha_contratacion', 'salario',
            'departamento_id', 'puesto', 'puesto_data', 'estado',
            'documento', 'codigo_empleado', 'empresa_id', 'manager'
        ]
        read_only_fields = ['id']

    def get_salario(self, obj):
        """Retorna el salario del contrato vigente si existe."""
        contrato = obj.contratos.filter(vigente=True).first()
        return contrato.salario if contrato else None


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
    """
    Serializer para el modelo Tarea.
    
    [CLEAN CODE - Semana 11] 
    Mantiene compatibilidad con el frontend (nombres en inglés)
    mientras el modelo usa español internamente.
    """
    # Campos de lectura con datos expandidos
    asignado_a_data = UserSerializer(source='asignado_a', read_only=True)
    creado_por_data = UserSerializer(source='creado_por', read_only=True)
    
    # [COMPATIBILIDAD] Alias para mantener compatibilidad con frontend
    # Estos campos mapean los nombres en inglés a los campos en español
    title = serializers.CharField(source='titulo')
    description = serializers.CharField(source='descripcion', required=False, allow_blank=True, allow_null=True)
    assignedTo = serializers.PrimaryKeyRelatedField(
        source='asignado_a', 
        queryset=User.objects.all(),
        required=False,
        allow_null=True
    )
    createdBy = serializers.PrimaryKeyRelatedField(source='creado_por', read_only=True)
    priority = serializers.CharField(source='prioridad', required=False)
    status = serializers.CharField(source='estado', required=False)
    dueDate = serializers.DateField(source='fecha_vencimiento', required=False, allow_null=True)
    createdAt = serializers.DateTimeField(source='creado_el', read_only=True)
    updatedAt = serializers.DateTimeField(source='actualizado_el', read_only=True)
    
    # También exponer campos en español para futuro uso
    assignedTo_data = UserSerializer(source='asignado_a', read_only=True)
    createdBy_data = UserSerializer(source='creado_por', read_only=True)
    
    class Meta:
        model = Tarea
        fields = [
            'id', 'empresa', 
            # Campos compatibles con frontend (inglés)
            'title', 'description', 'assignedTo', 'assignedTo_data',
            'createdBy', 'createdBy_data', 'priority', 'status', 
            'dueDate', 'createdAt', 'updatedAt',
            # Campos en español (para futuro)
            'asignado_a_data', 'creado_por_data'
        ]
        read_only_fields = ['id', 'empresa', 'createdBy', 'createdAt', 'updatedAt']

    def to_representation(self, instance):  # type: ignore[override]
        data = super().to_representation(instance)

        estado_map = {
            'pendiente': 'Pending',
            'en_progreso': 'In Progress',
            'completada': 'Completed',
            'cancelada': 'Cancelled',
        }
        prioridad_map = {
            'baja': 'Low',
            'media': 'Medium',
            'alta': 'High',
        }

        estado_actual = data.get('status')
        if estado_actual:
            data['status'] = estado_map.get(estado_actual, estado_actual)

        prioridad_actual = data.get('priority')
        if prioridad_actual:
            data['priority'] = prioridad_map.get(prioridad_actual, prioridad_actual)

        return data
    
    def validate_priority(self, value):
        """Validar que la prioridad sea válida."""
        # Mapear valores en inglés a español si es necesario
        mapeo = {'Low': 'baja', 'Medium': 'media', 'High': 'alta'}
        if value in mapeo:
            return mapeo[value]
        if value in ['baja', 'media', 'alta']:
            return value
        raise serializers.ValidationError(
            f"Prioridad inválida. Usa: baja, media, alta (o Low, Medium, High)"
        )
    
    def validate_status(self, value):
        """Validar que el estado sea válido."""
        # Mapear valores en inglés a español si es necesario
        mapeo = {
            'Pending': 'pendiente',
            'In Progress': 'en_progreso',
            'Completed': 'completada',
            'Cancelled': 'cancelada'
        }
        if value in mapeo:
            return mapeo[value]
        if value in ['pendiente', 'en_progreso', 'completada', 'cancelada']:
            return value
        raise serializers.ValidationError(
            f"Estado inválido. Usa: pendiente, en_progreso, completada, cancelada"
        )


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
