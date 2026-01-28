from rest_framework import serializers
from ..models.onboarding import OnboardingProceso, OnboardingTarea, OnboardingTemplate
from ..models.empleado import Empleado


class OnboardingTareaSerializer(serializers.ModelSerializer):
    class Meta:
        model = OnboardingTarea
        fields = ['id', 'titulo', 'descripcion', 'rol_responsable', 'dia_esperado', 'completada', 'fecha_completado']


class OnboardingProcesoSerializer(serializers.ModelSerializer):
    nombre_empleado = serializers.CharField(source='empleado.get_nombre_completo', read_only=True, default="")
    puesto_empleado = serializers.SerializerMethodField()
    avatar_url = serializers.CharField(source='empleado.foto_url', read_only=True, allow_null=True)
    tareas = OnboardingTareaSerializer(many=True, read_only=True)

    class Meta:
        model = OnboardingProceso
        fields = [
            'id', 'empleado', 'nombre_empleado', 'puesto_empleado', 'avatar_url',
            'estado', 'progreso', 'tareas_completadas', 'total_tareas',
            'fecha_inicio', 'fecha_fin', 'empresa_id', 'tareas'
        ]
        read_only_fields = ['id', 'empresa_id', 'progreso']

    def get_puesto_empleado(self, obj):
        try:
            if obj.empleado and obj.empleado.puesto:
                return obj.empleado.puesto.nombre
        except (AttributeError, Exception):
            pass
        return "No asignado"

    def validate_empleado(self, value):
        # El empleado debe pertenecer a la misma empresa que el usuario
        request = self.context.get('request')
        if not request:
            return value
            
        user = request.user
        if user and hasattr(user, 'empresa_id') and value.empresa_id != user.empresa_id:
            raise serializers.ValidationError("El empleado no pertenece a su empresa.")
        return value
