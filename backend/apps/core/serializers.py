from rest_framework import serializers

from .models import LogAuditoria


class LogAuditoriaSerializer(serializers.ModelSerializer):
    usuario_nombre = serializers.SerializerMethodField()
    usuario_email = serializers.SerializerMethodField()

    class Meta:
        model = LogAuditoria
        fields = [
            "id",
            "empresa_id",
            "usuario_id",
            "usuario_nombre",
            "usuario_email",
            "accion",
            "entidad",
            "entidad_id",
            "detalles",
            "fecha",
            "ip",
        ]
        read_only_fields = fields

    def get_usuario_nombre(self, obj):
        if not obj.usuario_id:
            return "Sistema"
        
        # Intentar obtener de detalles primero por performance
        if obj.detalles and isinstance(obj.detalles, dict):
            if 'username' in obj.detalles:
                return obj.detalles['username']
            if 'nombre' in obj.detalles:
                return obj.detalles['nombre']

        # Si no, buscar en la base de datos
        from apps.users.models import User
        try:
            user = User.objects.get(id=obj.usuario_id)
            return f"{user.first_name or ''} {user.last_name or ''}".strip() or user.username or str(obj.usuario_id)
        except User.DoesNotExist:
            return str(obj.usuario_id)

    def get_usuario_email(self, obj):
        if not obj.usuario_id:
            return None
            
        if obj.detalles and isinstance(obj.detalles, dict) and 'email' in obj.detalles:
            return obj.detalles['email']

        from apps.users.models import User
        try:
            user = User.objects.get(id=obj.usuario_id)
            return user.email
        except User.DoesNotExist:
            return None
