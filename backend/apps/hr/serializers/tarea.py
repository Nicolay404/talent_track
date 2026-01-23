from rest_framework import serializers
from apps.hr.models import Tarea, Proyecto
from apps.users.serializers import UserSerializer

class TareaSerializer(serializers.ModelSerializer):
    """
    Serializer para el modelo Tarea en la app HR.
    Mantiene compatibilidad con el frontend a través de propiedades calculadas
    e implementa validaciones de multi-tenancy.
    """
    # Datos expandidos para lectura
    asignado_a_data = UserSerializer(source='asignado_a', read_only=True)
    creado_por_data = UserSerializer(source='creado_por', read_only=True)
    
    # Alias para compatibilidad con el frontend (Jira-style Kanban)
    # Se usan las propiedades calculadas definidas en el modelo
    title = serializers.ReadOnlyField()
    description = serializers.ReadOnlyField()
    status = serializers.ReadOnlyField()
    priority = serializers.ReadOnlyField()
    dueDate = serializers.ReadOnlyField()

    class Meta:
        model = Tarea
        fields = [
            'id', 'empresa', 'proyecto', 'titulo', 'descripcion', 
            'asignado_a', 'asignado_a_data', 'creado_por', 'creado_por_data',
            'prioridad', 'estado', 'progreso', 'fecha_vencimiento', 
            'creado_el', 'actualizado_el',
            # Alias frontend
            'title', 'description', 'status', 'priority', 'dueDate'
        ]
        read_only_fields = ['id', 'empresa', 'creado_por', 'creado_el', 'actualizado_el']

    def validate_proyecto(self, value):
        """
        [SEGURIDAD] Validar que el proyecto pertenezca a la misma empresa que el usuario.
        """
        if value:
            request = self.context.get('request')
            empresa_id = getattr(request.user, 'empresa_id', None)
            
            if str(value.empresa_id) != str(empresa_id):
                raise serializers.ValidationError("El proyecto seleccionado no pertenece a su organización.")
        return value

    def validate_asignado_a(self, value):
        """
        [SEGURIDAD] Validar que el usuario asignado pertenezca a la misma empresa.
        """
        if value:
            request = self.context.get('request')
            empresa_id = getattr(request.user, 'empresa_id', None)
            
            if str(value.empresa_id) != str(empresa_id):
                raise serializers.ValidationError("El usuario asignado debe pertenecer a su empresa.")
        return value
