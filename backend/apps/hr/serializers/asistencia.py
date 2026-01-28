from rest_framework import serializers
from ..models.asistencia import Turno, EventoAsistencia

class TurnoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Turno
        fields = [
            'id', 
            'empresa_id', 
            'nombre', 
            'hora_entrada', 
            'hora_salida', 
            'dias_semana', 
            'tolerancia_minutos', 
            'requiere_gps', 
            'requiere_foto'
        ]
        read_only_fields = ['id', 'empresa_id']

    def create(self, validated_data):
        # Inyectar empresa_id del usuario actual
        user = self.context['request'].user
        if hasattr(user, 'empresa_id') and user.empresa_id:
            validated_data['empresa_id'] = user.empresa_id
        return super().create(validated_data)
