from rest_framework import viewsets, status
from rest_framework.permissions import IsAuthenticated
from django.db.models import Q
from apps.hr.models import Tarea
from apps.hr.serializers.tarea import TareaSerializer

class TareaViewSet(viewsets.ModelViewSet):
    """
    ViewSet para gestionar tareas, integrando soporte para Proyectos.
    Mapeado a apps/hr/models/tarea.py
    """
    queryset = Tarea.objects.all().order_by('-creado_el')
    serializer_class = TareaSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        empresa_id = getattr(user, 'empresa_id', None)
        
        if not empresa_id:
            return Tarea.objects.none()

        queryset = Tarea.objects.filter(empresa_id=empresa_id)

        # Filtro opcional por proyecto
        proyecto_id = self.request.query_params.get('proyecto')
        if proyecto_id:
            queryset = queryset.filter(proyecto_id=proyecto_id)

        # Lógica de visibilidad (Arquitectura TalentTrack)
        is_staff_hr = user.roles.filter(nombre__in=['admin_rrhh', 'superadmin']).exists()
        if not is_staff_hr:
            # Colaboradores solo ven tareas asignadas o creadas por ellos
            queryset = queryset.filter(Q(asignado_a=user) | Q(creado_por=user))

        return queryset.select_related('proyecto', 'asignado_a', 'creado_por')

    def perform_create(self, serializer):
        user = self.request.user
        serializer.save(
            empresa_id=user.empresa_id,
            creado_por=user
        )
