from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated

from apps.users.permissions import IsSuperAdmin
from .models import LogAuditoria
from .serializers import LogAuditoriaSerializer


class LogAuditoriaViewSet(viewsets.ReadOnlyModelViewSet):
	queryset = LogAuditoria.objects.all().order_by("-fecha")
	serializer_class = LogAuditoriaSerializer
	permission_classes = [IsAuthenticated, IsSuperAdmin]

