
from rest_framework import permissions
from .models import Role

class IsEmpresaOperativa(permissions.BasePermission):
    """Permite acceso solo a usuarios operativos de empresa (NO superadmin)."""

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        # Bloquea superadmin
        if user.roles.filter(nombre=Role.ROLE_SUPERADMIN).exists():
            return False
        # Permite admin_rrhh, manager, empleado, auditor
        return user.roles.filter(nombre__in=[
            Role.ROLE_ADMIN_RRHH, 
            Role.ROLE_MANAGER, 
            Role.ROLE_EMPLEADO,
            Role.ROLE_AUDITOR
        ]).exists()


class IsSuperAdmin(permissions.BasePermission):
    """Permite acceso solo a usuarios con rol superadmin."""

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        return user.roles.filter(nombre=Role.ROLE_SUPERADMIN).exists()

class IsAuditor(permissions.BasePermission):
    """Permite lectura global a usuarios con rol auditor."""

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        
        # El auditor SOLO puede ver (GET, HEAD, OPTIONS)
        if request.method not in permissions.SAFE_METHODS:
            return False

        return user.roles.filter(nombre=Role.ROLE_AUDITOR).exists()


class IsSuperAdminOrAdminRRHH(permissions.BasePermission):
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
        
        # Intentar obtener empresa_id del objeto por diversos nombres comunes
        obj_empresa_id = getattr(obj, "empresa_id", None) or getattr(obj, "empresa", None)
        if hasattr(obj_empresa_id, "id"): # Si es un objeto Empresa
            obj_empresa_id = obj_empresa_id.id
            
        if obj_empresa_id and user.empresa_id:
            return (
                user.roles.filter(nombre=Role.ROLE_ADMIN_RRHH).exists()
                and str(obj_empresa_id) == str(user.empresa_id)
            )
        return False


class IsSuperAdminOrAdminRRHHOrManager(permissions.BasePermission):
    """SuperAdmin, admin_rrhh o manager de la misma empresa."""

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if user.roles.filter(nombre=Role.ROLE_SUPERADMIN).exists():
            return True
        return user.roles.filter(nombre__in=[Role.ROLE_ADMIN_RRHH, Role.ROLE_MANAGER]).exists()

    def has_object_permission(self, request, view, obj):
        user = request.user
        if user.roles.filter(nombre=Role.ROLE_SUPERADMIN).exists():
            return True
        if user.roles.filter(nombre__in=[Role.ROLE_ADMIN_RRHH, Role.ROLE_MANAGER]).exists():
            if not user.empresa_id:
                return True
            if hasattr(obj, "empresa") and obj.empresa_id:
                return obj.empresa_id == user.empresa_id
            if hasattr(obj, "empresa_id") and obj.empresa_id:
                return obj.empresa_id == user.empresa_id
            if hasattr(obj, "empleado") and getattr(obj.empleado, "empresa_id", None):
                return obj.empleado.empresa_id == user.empresa_id
        return False

class IsSuperAdminOrAuditor(permissions.BasePermission):
    """Permite acceso a SuperAdmin o Auditor (solo lectura para auditor)."""

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        
        # SuperAdmin tiene acceso total
        if user.roles.filter(nombre=Role.ROLE_SUPERADMIN).exists():
            return True
        
        # Auditor solo tiene acceso de lectura
        if user.roles.filter(nombre=Role.ROLE_AUDITOR).exists():
            return request.method in permissions.SAFE_METHODS
        
        return False


class IsAuditor(permissions.BasePermission):
    """Permite acceso solo a usuarios con rol auditor (solo lectura)."""

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        
        if not user.roles.filter(nombre=Role.ROLE_AUDITOR).exists():
            return False
        
        # Auditor solo puede hacer operaciones de lectura
        return request.method in permissions.SAFE_METHODS


class IsManager(permissions.BasePermission):
    """Permite acceso a usuarios con rol manager."""

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        return user.roles.filter(nombre=Role.ROLE_MANAGER).exists()


class IsEmpleado(permissions.BasePermission):
    """Permite acceso a usuarios con rol empleado."""

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        return user.roles.filter(nombre=Role.ROLE_EMPLEADO).exists()


class IsSuperAdminOrReadOnly(permissions.BasePermission):
    """Permite lectura a cualquier usuario autenticado y escritura solo a SuperAdmin."""

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False

        if request.method in permissions.SAFE_METHODS:
            return True

        return user.roles.filter(nombre=Role.ROLE_SUPERADMIN).exists()