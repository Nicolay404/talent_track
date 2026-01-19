from rest_framework import serializers
from ..models.onboarding import OnboardingProceso
from ..models.empleado import Empleado


class OnboardingProcesoSerializer(serializers.ModelSerializer):
    nombre_empleado = serializers.CharField(source='empleado.get_nombre_completo', read_only=True)
    puesto_empleado = serializers.CharField(source='empleado.puesto.nombre', read_only=True)
    avatar_url = serializers.CharField(source='empleado.foto_url', read_only=True)

    class Meta:
        model = OnboardingProceso
        fields = [
            'id', 'empleado', 'nombre_empleado', 'puesto_empleado', 'avatar_url',
            'estado', 'progreso', 'tareas_completadas', 'total_tareas',
            'fecha_inicio', 'fecha_fin', 'empresa_id'
        ]
        read_only_fields = ['id', 'empresa_id', 'progreso']

    def validate_empleado(self, value):
        # El empleado debe pertenecer a la misma empresa que el usuario
        user = self.context['request'].user
        if value.empresa_id != user.empresa_id:
            raise serializers.ValidationError("El empleado no pertenece a su empresa.")
        return value
