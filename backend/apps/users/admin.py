from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin

from .models import User, Role, UserRole, Permiso


@admin.register(User)
class UserAdmin(BaseUserAdmin):
	list_display = ("email", "username", "estado", "is_active", "is_staff")
	list_filter = ("estado", "is_active", "is_staff")
	search_fields = ("email", "username")
	ordering = ("email",)
	fieldsets = (
		(None, {"fields": ("email", "username", "password")}),
		("Estado", {"fields": ("estado", "mfa_habilitado", "empresa_id")}),
		("Permisos", {"fields": ("is_active", "is_staff", "is_superuser", "groups", "user_permissions")}),
		("Fechas", {"fields": ("creado_el", "ultimo_acceso")}),
	)
	add_fieldsets = (
		(
			None,
			{
				"classes": ("wide",),
				"fields": ("email", "username", "password1", "password2"),
			},
		),
	)
	readonly_fields = ("creado_el", "ultimo_acceso")


@admin.register(Role)
class RoleAdmin(admin.ModelAdmin):
	list_display = ("nombre", "descripcion")
	search_fields = ("nombre",)


@admin.register(Permiso)
class PermisoAdmin(admin.ModelAdmin):
	list_display = ("empresa_id", "codigo", "descripcion")
	search_fields = ("codigo",)
	list_filter = ("empresa_id",)


@admin.register(UserRole)
class UserRoleAdmin(admin.ModelAdmin):
	list_display = ("usuario", "rol")
	search_fields = ("usuario__email", "rol__nombre")
