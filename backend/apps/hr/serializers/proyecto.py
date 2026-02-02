from rest_framework import serializers
from apps.hr.models import Proyecto, Empleado

class ProyectoSerializer(serializers.ModelSerializer):
    """
    Serializer para el modelo Proyecto.
    Incluye validación de pertenencia a la empresa para los miembros.
    """
    lider_nombre = serializers.ReadOnlyField(source='lider.get_nombre_completo')
    progreso = serializers.SerializerMethodField()
    total_tareas = serializers.SerializerMethodField()
    total_hitos = serializers.SerializerMethodField()
    hitos_completados = serializers.SerializerMethodField()
    miembros_detalle = serializers.SerializerMethodField()
    
    class Meta:
        model = Proyecto
        fields = [
            'id', 'nombre', 'descripcion', 'fecha_inicio', 'fecha_fin', 
            'estado', 'empresa', 'lider', 'lider_nombre', 'miembros',
            'miembros_detalle',
            'progreso', 'total_tareas', 'total_hitos', 'hitos_completados',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'empresa', 'created_at', 'updated_at']

    def get_miembros_detalle(self, obj):
        """Retorna información detallada de los miembros, excluyendo administradores de RRHH."""
        miembros = obj.miembros.all()
        detalle = []
        for m in miembros:
            # Verificar si el usuario tiene rol de admin_rrhh
            is_admin = False
            if m.usuario:
                is_admin = m.usuario.roles.filter(nombre='admin_rrhh').exists()
            
            if not is_admin:
                detalle.append({
                    'id': m.id,
                    'nombre': f"{m.nombres} {m.apellidos}",
                    'puesto': m.puesto.nombre if m.puesto else "Sin puesto",
                    'email': m.usuario.email if m.usuario else ""
                })
        return detalle

    def get_progreso(self, obj):
        """Calcula el porcentaje de progreso basado en tareas completadas."""
        total = obj.tareas.count()
        if total == 0:
            return 0
        completadas = obj.tareas.filter(estado='completada').count()
        return round((completadas / total) * 100, 2)

    def get_total_tareas(self, obj):
        """Retorna el conteo de tareas asociadas."""
        return obj.tareas.count()

    def get_total_hitos(self, obj):
        """Retorna el conteo de hitos asociados."""
        return obj.hitos.count()

    def get_hitos_completados(self, obj):
        """Retorna el conteo de hitos completados."""
        return obj.hitos.filter(completado=True).count()

    def validate_miembros(self, value):
        """
        [SEGURIDAD] Valida que todos los miembros pertenezcan a la misma empresa que el proyecto.
        """
        request = self.context.get('request')
        if not request:
            return value
            
        empresa_id = getattr(request.user, 'empresa_id', None)
        
        for empleado in value:
            # Comparamos UUIDs (asumiendo que Empleado.empresa_id es UUIDField)
            if str(empleado.empresa_id) != str(empresa_id):
                raise serializers.ValidationError(
                    f"El empleado {empleado.get_nombre_completo()} no pertenece a la organización."
                )
        return value

    def validate_lider(self, value):
        """
        [SEGURIDAD] Valida que el líder pertenezca a la misma empresa.
        """
        request = self.context.get('request')
        if not request and not value:
            return value
            
        empresa_id = getattr(request.user, 'empresa_id', None)
        if value and str(value.empresa_id) != str(empresa_id):
            raise serializers.ValidationError("El líder asignado debe pertenecer a su empresa.")
        return value
