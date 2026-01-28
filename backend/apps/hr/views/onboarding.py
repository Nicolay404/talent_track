from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.db.models import Count
from ..models.onboarding import OnboardingProceso, OnboardingTarea, EstadoOnboarding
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
        
        queryset = OnboardingProceso.objects.filter(
            empresa_id=user.empresa_id
        ).select_related('empleado', 'empleado__puesto').prefetch_related('tareas').order_by('-creado_el')

        # Privacidad: No superusuarios no ven datos de superusuarios
        if not user.is_superuser:
            queryset = queryset.exclude(empleado__usuario__is_superuser=True)
            
        return queryset

    def create(self, request, *args, **kwargs):
        """
        Sobrescribe el método create para manejar el caso de procesos ya existentes.
        """
        empleado_id = request.data.get('empleado')
        
        if not empleado_id:
            return Response({"empleado": ["Este campo es requerido."]}, status=status.HTTP_400_BAD_REQUEST)
            
        # Verificar si ya existe un proceso para este empleado
        proceso_existente = OnboardingProceso.objects.filter(empleado_id=empleado_id).first()
        
        if proceso_existente:
            serializer = self.get_serializer(proceso_existente)
            data = serializer.data
            data['info'] = "El proceso ya existía y ha sido recuperado"
            return Response(data, status=status.HTTP_200_OK)
            
        return super().create(request, *args, **kwargs)

    def perform_create(self, serializer):
        # Asignar automáticamente la empresa del usuario
        if self.request.user and hasattr(self.request.user, 'empresa_id'):
            serializer.save(empresa_id=self.request.user.empresa_id)
        else:
            serializer.save()

    def retrieve(self, request, *args, **kwargs):
        """
        Sobrescribe el método retrieve para aplicar auto-reparación
        si el proceso no tiene tareas.
        """
        instance = self.get_object()
        
        # TAREA 1: Auto-reparación si no hay tareas
        if instance.tareas.count() == 0:
            from ..models.onboarding import OnboardingTarea, OnboardingTemplate
            
            # Buscar si existen plantillas activas
            tareas_maestras = OnboardingTemplate.objects.filter(es_activo=True)
            
            if tareas_maestras.exists():
                tareas_crear = []
                for tm in tareas_maestras:
                    tareas_crear.append(OnboardingTarea(
                        proceso=instance,
                        template=tm,
                        titulo=tm.titulo,
                        descripcion=tm.descripcion,
                        rol_responsable=tm.rol_responsable,
                        dia_esperado=tm.dia_sugerido
                    ))
                
                if tareas_crear:
                    OnboardingTarea.objects.bulk_create(tareas_crear)
                    # Forzar el recalcular para actualizar progreso, total_tareas, etc.
                    instance.recalcular_progreso()
                    # Refrescar la instancia desde la BD para que el serializer vea los datos correctos
                    instance.refresh_from_db()
        
        serializer = self.get_serializer(instance)
        return Response(serializer.data)

    @action(detail=False, methods=['get'])
    def active(self, request):
        """Devuelve lista de procesos pendientes y en progreso."""
        queryset = self.get_queryset().filter(
            estado__in=[EstadoOnboarding.PENDIENTE, EstadoOnboarding.EN_PROGRESO]
        )
        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=['post'], url_path=r'(?P<task_id>\d+)/check')
    def toggle_task(self, request, task_id=None):
        """
        Alterna el estado de una tarea (completada/pendiente).
        URL: /api/hr/onboarding/{task_id}/check/
        """
        try:
            tarea = OnboardingTarea.objects.get(id=task_id)
            proceso = tarea.proceso
            
            # Alternar estado
            tarea.completada = not tarea.completada
            if tarea.completada:
                tarea.fecha_completado = timezone.now()
            else:
                tarea.fecha_completado = None
            tarea.save()
            
            # Recalcular progreso del proceso
            proceso.recalcular_progreso()
            
            return Response({
                "message": "Estado de tarea actualizado",
                "completada": tarea.completada,
                "nuevo_progreso": proceso.progreso,
                "estado": proceso.estado
            })
        except OnboardingTarea.DoesNotExist:
            return Response({"error": "Tarea no encontrada"}, status=status.HTTP_404_NOT_FOUND)

    @action(detail=True, methods=['post'], url_path='check')
    def check_task(self, request, pk=None):
        """
        Marca una tarea como completada.
        Requiere task_id en el cuerpo de la petición.
        """
        proceso = self.get_object()
        task_id = request.data.get('task_id')
        
        if not task_id:
            return Response({"error": "Se requiere task_id"}, status=status.HTTP_400_BAD_REQUEST)
            
        try:
            tarea = proceso.tareas.get(id=task_id)
            if tarea.completada:
                return Response({"message": "La tarea ya estaba completada"}, status=status.HTTP_200_OK)
            
            tarea.marcar_completada()
            return Response({
                "message": "Tarea completada",
                "nuevo_progreso": proceso.progreso,
                "estado": proceso.estado
            })
        except OnboardingTarea.DoesNotExist:
            return Response({"error": "Tarea no encontrada en este proceso"}, status=status.HTTP_404_NOT_FOUND)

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
