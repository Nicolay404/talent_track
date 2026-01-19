from rest_framework import serializers
from ..models.documento import DocumentoEmpleado


class DocumentoEmpleadoSerializer(serializers.ModelSerializer):
    class Meta:
        model = DocumentoEmpleado
        fields = "__all__"
