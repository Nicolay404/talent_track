from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated

from apps.users.permissions import IsSuperAdmin
from .models import LogAuditoria
from .serializers import LogAuditoriaSerializer


class LogAuditoriaViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Vista de solo lectura para logs de auditoría.
    
    [SEGURIDAD] Solo accesible por SuperAdmins.
    Permite trazar acciones críticas en el sistema.
    """
    queryset = LogAuditoria.objects.all().order_by("-fecha")
    serializer_class = LogAuditoriaSerializer
    permission_classes = [IsAuthenticated, IsSuperAdmin]

