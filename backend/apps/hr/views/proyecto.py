from rest_framework import viewsets, status
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from apps.hr.models import Proyecto
from apps.hr.serializers.proyecto import ProyectoSerializer

class ProyectoViewSet(viewsets.ModelViewSet):
    """
    ViewSet para la gestión de Proyectos con Multi-tenancy estricto.
    """
    permission_classes = [IsAuthenticated]
    serializer_class = ProyectoSerializer

    def get_queryset(self):
        """
        [MULTI-TENANCY] Filtra automáticamente los proyectos por la empresa del usuario.
        """
        user = self.request.user
        empresa_id = getattr(user, 'empresa_id', None)
        
        if not empresa_id:
            return Proyecto.objects.none()
            
        return Proyecto.objects.filter(empresa_id=empresa_id).select_related('lider').prefetch_related('miembros')

    def perform_create(self, serializer):
        """
        [MULTI-TENANCY] Inyecta automáticamente el ID de la empresa al crear.
        """
        user = self.request.user
        empresa_id = getattr(user, 'empresa_id', None)
        
        if not empresa_id:
            from rest_framework.exceptions import ValidationError
            raise ValidationError("El usuario no tiene una empresa asociada.")
            
        serializer.save(empresa_id=empresa_id)
