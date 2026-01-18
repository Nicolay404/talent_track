from django.utils.deprecation import MiddlewareMixin
from django.http import JsonResponse
from apps.companies.models import Empresa, EstadoEmpresa

class TenantActivoMiddleware(MiddlewareMixin):
    """Bloquea acceso a endpoints de empresa si la empresa está INACTIVA."""
    def process_request(self, request):
        # 🛡️ BLOQUE DE SEGURIDAD: Ignorar archivos estáticos y media
        # Esto evita que se procese lógica de negocio para imágenes, CSS, JS.
        if request.path.startswith('/media/') or request.path.startswith('/static/'):
            return None

        user = getattr(request, "user", None)
        if not user or not user.is_authenticated:
            return

        # Solo aplica a usuarios con empresa asignada
        empresa_id = getattr(user, "empresa_id", None)
        if not empresa_id:
            return
            
        try:
            empresa = Empresa.objects.only("estado").get(id=empresa_id)
        except Empresa.DoesNotExist:
            return
            
        if empresa.estado == EstadoEmpresa.INACTIVO:
            return JsonResponse({"detail": "Acceso bloqueado: la empresa está inactiva."}, status=403)


class ActiveRoleMiddleware(MiddlewareMixin):
    """Middleware que adjunta el rol activo del usuario a la request."""
    def process_request(self, request):
        # 🛡️ BLOQUE DE SEGURIDAD: Ignorar archivos estáticos y media
        if request.path.startswith('/media/') or request.path.startswith('/static/'):
            return None

        user = getattr(request, "user", None)
        request.active_role = None

        if not user or not user.is_authenticated:
            return

        # Evita consultas innecesarias si el user no tiene atributo roles
        if not hasattr(user, "roles"):
            return

        header_role = request.headers.get("X-Active-Role")

        if header_role and user.roles.filter(nombre=header_role).exists():
            request.active_role = header_role
            return

        first_role = user.roles.values_list("nombre", flat=True).first()
        request.active_role = first_role