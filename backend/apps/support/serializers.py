from rest_framework import serializers
from .models import SupportTicket

class SupportTicketSerializer(serializers.ModelSerializer):
    solicitante_nombre = serializers.ReadOnlyField(source='solicitante.get_full_name')
    
    class Meta:
        model = SupportTicket
        fields = [
            'id', 'empresa', 'titulo', 'descripcion', 
            'prioridad', 'estado', 'solicitante', 
            'solicitante_nombre', 'fecha_creacion',
            'adjunto_url', 'observaciones'
        ]
        read_only_fields = ['id', 'empresa', 'solicitante', 'fecha_creacion']

    def to_representation(self, instance):
        """Asegurar que los campos nulos se devuelvan como null en el JSON."""
        data = super().to_representation(instance)
        # Garantizamos que estos campos existan en el output
        if 'adjunto_url' not in data: data['adjunto_url'] = None
        if 'observaciones' not in data: data['observaciones'] = None
        return data
