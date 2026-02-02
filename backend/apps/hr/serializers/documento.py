from rest_framework import serializers
import os
from ..models.documento import DocumentoEmpleado


class DocumentoEmpleadoSerializer(serializers.ModelSerializer):
    nombre = serializers.SerializerMethodField()
    tipo_documento = serializers.CharField(source='tipo')
    tamano = serializers.SerializerMethodField()
    descripcion = serializers.SerializerMethodField()
    visible_para_manager = serializers.SerializerMethodField()

    class Meta:
        model = DocumentoEmpleado
        fields = [
            'id', 'empleado', 'tipo', 'tipo_documento', 'archivo', 
            'fecha_subida', 'nombre', 'tamano', 'descripcion', 
            'visible_para_manager'
        ]

    def get_nombre(self, obj):
        # Intentamos generar un nombre más descriptivo para la UI
        tipo = obj.get_tipo_display() if hasattr(obj, 'get_tipo_display') else obj.tipo
        empleado_nombre = f"{obj.empleado.nombres} {obj.empleado.apellidos}"
        return f"{tipo} - {empleado_nombre}"

    def get_tamano(self, obj):
        try:
            if obj.archivo:
                return obj.archivo.size
        except Exception:
            pass
        return 0

    def get_descripcion(self, obj):
        return f"Documento de {obj.tipo.lower()} cargado para {obj.empleado.nombres} {obj.empleado.apellidos}"

    def get_visible_para_manager(self, obj):
        # Por defecto, si el manager puede verlo según el ViewSet, se marca como visible
        return True
