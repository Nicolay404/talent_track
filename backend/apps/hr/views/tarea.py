from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db.models import Q
from apps.hr.models import Tarea, Empleado
from apps.hr.serializers.tarea import TareaSerializer
from apps.hr.serializers.empleado import EmpleadoSerializer

class TareaViewSet(viewsets.ModelViewSet):
    """
    ViewSet para gestionar tareas, integrando soporte para Proyectos.
    Mapeado a apps/hr/models/tarea.py
    """
    serializer_class = TareaSerializer
    permission_classes = [IsAuthenticated]
    ordering = ['-created_at']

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
            try:
                perfil_manager = Empleado.objects.get(usuario=user)
                # Si soy Manager: Veo tareas de mis subordinados (Recursivo) O las mías
                sub_ids = perfil_manager.get_all_subordinate_ids()
                sub_ids.append(perfil_manager.id)
                queryset = queryset.filter(
                    Q(asignado_a_id__in=sub_ids) | 
                    Q(creado_por=user)
                )
            except Empleado.DoesNotExist:
                queryset = queryset.filter(Q(asignado_a__usuario=user) | Q(creado_por=user))

        return queryset.select_related('proyecto', 'asignado_a', 'creado_por').order_by('-created_at').distinct()

    def perform_create(self, serializer):
        serializer.save(
            empresa_id=self.request.user.empresa_id,
            creado_por=self.request.user
        )

    @action(detail=False, methods=['get'])
    def subordinados(self, request):
        """
        Retorna la lista de empleados que reportan al usuario actual.
        """
        try:
            perfil = Empleado.objects.get(usuario=request.user)
            subordinados = Empleado.objects.filter(manager=perfil, estado='ACTIVO')
            serializer = EmpleadoSerializer(subordinados, many=True)
            return Response(serializer.data)
        except Empleado.DoesNotExist:
            return Response([], status=status.HTTP_200_OK)

    @action(detail=False, methods=['get'], url_path='me')
    def me(self, request):
        """
        Retorna las tareas asignadas específicamente al usuario actual.
        Soporta filtrado por proyecto via query param ?proyecto=UUID
        """
        queryset = self.get_queryset().filter(asignado_a__usuario=request.user)
        
        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)

    def perform_create(self, serializer):
        user = self.request.user
        serializer.save(
            empresa_id=user.empresa_id,
            creado_por=user
        )
