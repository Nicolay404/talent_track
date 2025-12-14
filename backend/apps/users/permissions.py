from rest_framework import permissions

from .models import Role


class IsSuperAdmin(permissions.BasePermission):
    """Permite acceso solo a usuarios con rol superadmin."""

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        return user.roles.filter(nombre=Role.ROLE_SUPERADMIN).exists()


class IsSuperAdminOrEmpresaAdmin(permissions.BasePermission):
    """SuperAdmin o admin_rrhh de la misma empresa."""

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if user.roles.filter(nombre=Role.ROLE_SUPERADMIN).exists():
            return True
        return user.roles.filter(nombre=Role.ROLE_ADMIN_RRHH).exists()

    def has_object_permission(self, request, view, obj):
        user = request.user
        if user.roles.filter(nombre=Role.ROLE_SUPERADMIN).exists():
            return True
        if hasattr(obj, "empresa") and obj.empresa_id and user.empresa_id:
            return (
                user.roles.filter(nombre=Role.ROLE_ADMIN_RRHH).exists()
                and obj.empresa_id == user.empresa_id
            )
        return False
