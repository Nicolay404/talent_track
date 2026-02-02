from rest_framework import serializers
from apps.hr.models import Tarea, Proyecto, Empleado
from apps.users.serializers import UserSerializer
from apps.hr.serializers.empleado import EmpleadoSerializer
from apps.hr.serializers.proyecto import ProyectoSerializer

class TareaSerializer(serializers.ModelSerializer):
    """
    Serializer para el modelo Tarea en la app HR.
    Mantiene compatibilidad con el frontend a través de propiedades calculadas
    e implementa validaciones de multi-tenancy.
    """
    # Datos expandidos para lectura
    asignado_a_data = EmpleadoSerializer(source='asignado_a', read_only=True)
    creado_por_data = UserSerializer(source='creado_por', read_only=True)
    proyecto_data = ProyectoSerializer(source='proyecto', read_only=True)
    
    # Alias para compatibilidad con el frontend (Jira-style Kanban)
    status = serializers.SerializerMethodField()
    priority = serializers.SerializerMethodField()
    dueDate = serializers.DateField(source='fecha_vencimiento', read_only=True)
    createdAt = serializers.DateTimeField(source='created_at', read_only=True)
    
    # Nuevos alias para compatibilidad completa
    title = serializers.CharField(source='titulo', read_only=True)
    description = serializers.CharField(source='descripcion', read_only=True)
    assignedTo = serializers.PrimaryKeyRelatedField(source='asignado_a', read_only=True)
    assignedToName = serializers.SerializerMethodField()

    class Meta:
        model = Tarea
        fields = [
            'id', 'empresa', 'proyecto', 'proyecto_data', 'titulo', 'descripcion', 
            'asignado_a', 'asignado_a_data', 'creado_por', 'creado_por_data',
            'prioridad', 'estado', 'progreso', 'fecha_vencimiento', 
            'created_at', 'updated_at',
            # Alias frontend
            'status', 'priority', 'dueDate', 'createdAt',
            'title', 'description', 'assignedTo', 'assignedToName'
        ]
        read_only_fields = ['id', 'empresa', 'creado_por', 'created_at', 'updated_at']

    def get_status(self, obj):
        mapping = {
            'pendiente': 'Pending',
            'en_progreso': 'In Progress',
            'completada': 'Completed',
            'cancelada': 'Cancelled'
        }
        return mapping.get(obj.estado, obj.estado)

    def get_priority(self, obj):
        mapping = {
            'baja': 'Low',
            'media': 'Medium',
            'alta': 'High'
        }
        return mapping.get(obj.prioridad, obj.prioridad)

    def get_assignedToName(self, obj):
        if obj.asignado_a:
            return obj.asignado_a.get_nombre_completo()
        return None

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
        [SEGURIDAD] Validar que el empleado asignado pertenezca a la misma empresa
        y si el creador es manager, que sea su subordinado.
        """
        request = self.context.get('request')
        user = request.user
        empresa_id = getattr(user, 'empresa_id', None)

        if str(value.empresa_id) != str(empresa_id):
            raise serializers.ValidationError("El empleado no pertenece a su organización.")
        
        # Si no es superadmin/admin rrhh, validar que sea subordinado
        is_staff_hr = user.roles.filter(nombre__in=['admin_rrhh', 'superadmin']).exists()
        if not is_staff_hr:
            try:
                perfil_manager = Empleado.objects.get(usuario=user)
                if value.manager_id != perfil_manager.id and value.id != perfil_manager.id:
                    raise serializers.ValidationError("Solo puede asignar tareas a empleados bajo su supervisión.")
            except Empleado.DoesNotExist:
                raise serializers.ValidationError("No tiene un perfil de empleado asociado.")
                
        return value
        if value:
            request = self.context.get('request')
            empresa_id = getattr(request.user, 'empresa_id', None)
            
            if str(value.empresa_id) != str(empresa_id):
                raise serializers.ValidationError("El usuario asignado debe pertenecer a su empresa.")
        return value
