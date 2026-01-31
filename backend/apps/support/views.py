import logging
import traceback
from rest_framework import viewsets, permissions, status
from rest_framework.response import Response
from django.db.models import Q
from .models import SupportTicket
from .serializers import SupportTicketSerializer
from apps.hr.models import Empleado
from apps.core.models import LogAuditoria

logger = logging.getLogger('apps.support')

class SupportTicketViewSet(viewsets.ModelViewSet):
    serializer_class = SupportTicketSerializer
    permission_classes = [permissions.IsAuthenticated]

    def list(self, request, *args, **kwargs):
        """Sobreescritura de list para capturar errores y registrarlos en Auditoría."""
        try:
            return super().list(request, *args, **kwargs)
        except Exception as e:
            # Registrar el error en el Log de Auditoría para el SuperAdmin
            LogAuditoria.objects.create(
                empresa_id=request.user.empresa_id,
                usuario_id=request.user.id,
                accion="ERROR_LISTAR_TICKETS",
                entidad="SupportTicket",
                detalles={
                    "error": str(e),
                    "stack_trace": traceback.format_exc(),
                    "user_role": request.headers.get('X-Active-Role', 'unknown')
                }
            )
            logger.error(f"Error 500 en SupportTicketViewSet: {str(e)}")
            return Response(
                {"error": "Error interno al procesar la lista de tickets. El incidente ha sido reportado."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    def get_queryset(self):
        user = self.request.user
        empresa_id = getattr(user, 'empresa_id', None)
        
        if not empresa_id:
            return SupportTicket.objects.none()

        # Validación estricta de empresa
        queryset = SupportTicket.objects.filter(empresa_id=empresa_id)

        # Reglas de visibilidad
        # Verificamos si es un administrador (admin_rrhh o superadmin)
        is_staff = user.roles.filter(nombre__in=['admin_rrhh', 'superadmin']).exists()
        
        if not is_staff:
            # Si es Manager o Empleado
            try:
                # Buscamos el perfil de empleado para obtener sus subordinados y unidad
                perfil = Empleado.objects.filter(usuario=user).first()
                
                if perfil:
                    # Filtro para Managers: 
                    # 1. Sus propios tickets
                    # 2. Tickets de sus subordinados directos
                    # 3. Tickets de su misma unidad organizativa (sucursal)
                    queryset = queryset.filter(
                        Q(solicitante=user) | 
                        Q(solicitante__empleado_perfil__manager=perfil) |
                        Q(solicitante__empleado_perfil__sucursal=perfil.sucursal)
                    )
                else:
                    # Si no tiene perfil vinculado (ej. usuario auditor sin ficha), solo ve sus propios tickets
                    queryset = queryset.filter(solicitante=user)
            except Exception as e:
                # Ante cualquier error de resolución de jerarquías, fallback a ver solo sus propios tickets
                logger.warning(f"Error en resolución de jerarquías para tickets: {str(e)}")
                queryset = queryset.filter(solicitante=user)

        return queryset.distinct()

    def perform_create(self, serializer):
        serializer.save(
            empresa_id=self.request.user.empresa_id,
            solicitante=self.request.user
        )
