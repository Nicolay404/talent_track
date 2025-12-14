from rest_framework import serializers

from .models import LogAuditoria


class LogAuditoriaSerializer(serializers.ModelSerializer):
    class Meta:
        model = LogAuditoria
        fields = [
            "id",
            "empresa_id",
            "usuario_id",
            "accion",
            "entidad",
            "entidad_id",
            "detalles",
            "fecha",
            "ip",
        ]
        read_only_fields = fields
