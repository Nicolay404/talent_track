from rest_framework import serializers
from ..models.hito import Hito

class HitoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Hito
        fields = [
            'id', 
            'proyecto', 
            'nombre', 
            'descripcion', 
            'fecha_entrega', 
            'completado', 
            'created_at'
        ]
        read_only_fields = ['id', 'created_at']
