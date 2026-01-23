from rest_framework import serializers
from apps.hr.models import Proyecto, Empleado

class ProyectoSerializer(serializers.ModelSerializer):
    """
    Serializer para el modelo Proyecto.
    Incluye validación de pertenencia a la empresa para los miembros.
    """
    lider_nombre = serializers.ReadOnlyField(source='lider.get_nombre_completo')
    
    class Meta:
        model = Proyecto
        fields = [
            'id', 'nombre', 'descripcion', 'fecha_inicio', 'fecha_fin', 
            'estado', 'empresa', 'lider', 'lider_nombre', 'miembros',
            'creado_el', 'actualizado_el'
        ]
        read_only_fields = ['id', 'empresa', 'creado_el', 'actualizado_el']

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
