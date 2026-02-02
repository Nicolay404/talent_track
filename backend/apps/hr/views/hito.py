from rest_framework import viewsets, permissions, filters
from django_filters.rest_framework import DjangoFilterBackend
from ..models.hito import Hito
from ..serializers.hito import HitoSerializer

class HitoViewSet(viewsets.ModelViewSet):
    """
    ViewSet para la gestión de Hitos de Proyectos.
    """
    queryset = Hito.objects.all()
    serializer_class = HitoSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['proyecto', 'completado']
    ordering_fields = ['fecha_entrega', 'created_at']

    def get_queryset(self):
        # Filtrar solo hitos de proyectos de la empresa del usuario
        user = self.request.user
        if user.is_superuser:
            return Hito.objects.all()
        
        # Asumiendo que el usuario tiene un perfil de Empleado vinculado a una Empresa
        try:
            empresa = user.empleado.empresa
            return Hito.objects.filter(proyecto__empresa=empresa)
        except AttributeError:
            return Hito.objects.none()

    def perform_create(self, serializer):
        # Podríamos añadir validaciones extras aquí si fuera necesario
        serializer.save()
