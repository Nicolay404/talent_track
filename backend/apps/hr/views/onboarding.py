from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.db.models import Count
from ..models.onboarding import OnboardingProceso, EstadoOnboarding
from ..serializers.onboarding import OnboardingProcesoSerializer


class OnboardingViewSet(viewsets.ModelViewSet):
    """
    ViewSet para gestionar los procesos de onboarding.
    Filtrado por empresa del usuario autenticado.
    """
    serializer_class = OnboardingProcesoSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        """
        Retorna los procesos de onboarding de la empresa del usuario.
        Si no hay empresa_id o usuario, retorna una lista vacía.
        """
        user = self.request.user
        if not user.is_authenticated or not getattr(user, 'empresa_id', None):
            return OnboardingProceso.objects.none()
        
        return OnboardingProceso.objects.filter(
            empresa_id=user.empresa_id
        ).select_related('empleado', 'empleado__puesto').order_by('-creado_el')

    def perform_create(self, serializer):
        # Asignar automáticamente la empresa del usuario
        if self.request.user and hasattr(self.request.user, 'empresa_id'):
            serializer.save(empresa_id=self.request.user.empresa_id)
        else:
            serializer.save()

    @action(detail=False, methods=['get'])
    def stats(self, request):
        user = request.user
        if not user or not getattr(user, 'empresa_id', None):
            return Response({"error": "Usuario sin empresa asignada"}, status=status.HTTP_400_BAD_REQUEST)
        
        counts = OnboardingProceso.objects.filter(empresa_id=user.empresa_id).values('estado').annotate(total=Count('id'))
        
        result = {
            "en_progreso": 0,
            "completados": 0,
            "pendiente": 0,
            "total": 0
        }
        
        for item in counts:
            if item['estado'] == EstadoOnboarding.EN_PROGRESO:
                result["en_progreso"] = item['total']
            elif item['estado'] == EstadoOnboarding.COMPLETADO:
                result["completados"] = item['total']
            elif item['estado'] == EstadoOnboarding.PENDIENTE:
                result["pendiente"] = item['total']
            
            result["total"] += item['total']
            
        return Response(result)
