"""
Serializers extendidos para gestión avanzada de roles y permisos.
"""
from rest_framework import serializers
from .models import Role, Permiso
from .models_extended import RolPermiso, ConfiguracionAuth


class PermisoSerializer(serializers.ModelSerializer):
    """Serializer para permisos."""
    
    class Meta:
        model = Permiso
        fields = ['id', 'codigo', 'nombre', 'descripcion', 'categoria', 'activo']
        read_only_fields = ['id']


class RolPermisoSerializer(serializers.ModelSerializer):
    """Serializer para la relación rol-permiso."""
    permiso_detalle = PermisoSerializer(source='permiso', read_only=True)
    
    class Meta:
        model = RolPermiso
        fields = ['id', 'rol', 'permiso', 'permiso_detalle', 'creado_el']
        read_only_fields = ['id', 'creado_el']


class RoleDetailSerializer(serializers.ModelSerializer):
    """Serializer detallado de rol con permisos."""
    permisos_asignados = serializers.SerializerMethodField()
    usuarios_count = serializers.SerializerMethodField()
    
    class Meta:
        model = Role
        fields = ['id', 'empresa', 'nombre', 'descripcion', 'estado', 'permisos_asignados', 'usuarios_count']
        read_only_fields = ['id']
    
    def get_permisos_asignados(self, obj):
        permisos = RolPermiso.objects.filter(rol=obj).select_related('permiso')
        return PermisoSerializer([rp.permiso for rp in permisos], many=True).data
    
    def get_usuarios_count(self, obj):
        return obj.rol_usuarios.count()


class ConfiguracionAuthSerializer(serializers.ModelSerializer):
    """Serializer para configuración de autenticación."""
    
    class Meta:
        model = ConfiguracionAuth
        fields = [
            'id', 'empresa',
            'password_habilitado', 'mfa_requerido',
            'sso_habilitado', 'sso_provider', 'sso_config',
            'oauth_google', 'oauth_microsoft',
            'password_min_length', 'password_require_uppercase',
            'password_require_number', 'password_require_special',
            'password_expiry_days',
            'max_login_attempts', 'lockout_duration_minutes',
            'session_timeout_minutes', 'single_session',
            'actualizado_el'
        ]
        read_only_fields = ['id', 'actualizado_el']


class AsignarPermisosSerializer(serializers.Serializer):
    """Serializer para asignar múltiples permisos a un rol."""
    permisos_ids = serializers.ListField(
        child=serializers.IntegerField(),
        help_text="Lista de IDs de permisos a asignar"
    )


class CambiarEstadoRolSerializer(serializers.Serializer):
    """Serializer para cambiar estado de un rol."""
    estado = serializers.ChoiceField(choices=[('activo', 'Activo'), ('inactivo', 'Inactivo')])
