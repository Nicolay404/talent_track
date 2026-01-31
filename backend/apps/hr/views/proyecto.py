from rest_framework import viewsets, status
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db import models
from apps.hr.models import Proyecto, Empleado
from apps.hr.serializers.proyecto import ProyectoSerializer

class ProyectoViewSet(viewsets.ModelViewSet):
    """
    ViewSet para la gestión de Proyectos con Multi-tenancy estricto.
    """
    permission_classes = [IsAuthenticated]
    serializer_class = ProyectoSerializer
    ordering = ['-created_at']

    def get_queryset(self):
        """
        [MULTI-TENANCY] Filtra automáticamente los proyectos por la empresa del usuario.
        Restringe visibilidad para Managers y Empleados.
        """
        user = self.request.user
        empresa_id = getattr(user, 'empresa_id', None)
        
        if not empresa_id:
            return Proyecto.objects.none()
            
        queryset = Proyecto.objects.filter(empresa_id=empresa_id)

        # Filtro por Rol
        is_staff = user.roles.filter(nombre__in=['admin_rrhh', 'superadmin']).exists()
        if not is_staff:
            try:
                perfil = Empleado.objects.get(usuario=user)
                # Ve proyectos donde es líder O miembro
                queryset = queryset.filter(
                    models.Q(lider=perfil) | models.Q(miembros=perfil)
                )
            except Empleado.DoesNotExist:
                return Proyecto.objects.none()

        return queryset.select_related('lider').prefetch_related('miembros').order_by('-created_at').distinct()

    def perform_create(self, serializer):
        """
        [MULTI-TENANCY] Inyecta automáticamente el ID de la empresa.
        """
        user = self.request.user
        empresa_id = getattr(user, 'empresa_id', None)
        
        if not empresa_id:
            from rest_framework.exceptions import ValidationError
            raise ValidationError("El usuario no tiene una empresa asociada.")
        
        # Guardamos el proyecto con la empresa (el serializer ya maneja lider y miembros si vienen en el request)
        serializer.save(empresa_id=empresa_id)
