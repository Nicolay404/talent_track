from rest_framework import serializers
from ..models.contrato import PlantillaContrato


class PlantillaContratoSerializer(serializers.ModelSerializer):
    class Meta:
        model = PlantillaContrato
        fields = "__all__"
