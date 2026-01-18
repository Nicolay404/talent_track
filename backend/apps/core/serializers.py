from rest_framework import serializers

from .models import LogAuditoria, Notification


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


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = [
            "id",
            "title",
            "message",
            "is_read",
            "link",
            "data",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]
