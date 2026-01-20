from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from ..models.kpi import DefinicionKPI, ResultadoKPI
from ..serializers.kpi import DefinicionKPISerializer, ResultadoKPISerializer


class DefinicionKPIViewSet(viewsets.ModelViewSet):
    queryset = DefinicionKPI.objects.all()
    serializer_class = DefinicionKPISerializer

    def get_queryset(self):
        empresa_id = self.request.query_params.get("empresa_id")
        if empresa_id:
            return self.queryset.filter(empresa__id=empresa_id)
        return self.queryset


class ResultadoKPIViewSet(viewsets.ModelViewSet):
    queryset = ResultadoKPI.objects.all()
    serializer_class = ResultadoKPISerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        qs = ResultadoKPI.objects.select_related("definicion", "empleado")

        # Filtro opcional por periodo (ej: 2026-01)
        periodo = self.request.query_params.get("periodo")
        if periodo:
            qs = qs.filter(periodo=periodo)

        # Si el usuario es superuser o tiene rol administrativo, ve todo.
        # De lo contrario, solo ve sus propios resultados.
        if not user.is_staff:
            # Intentar obtener el empleado asociado al usuario por email/empresa
            from ..models.empleado import Empleado
            empleado = Empleado.objects.filter(email=user.email, empresa_id=user.empresa_id).first()
            if empleado:
                return qs.filter(empleado=empleado)
            # Si no hay perfil de empleado, no ve nada.
            return qs.none()

        return qs

    @action(detail=False, methods=['get'])
    def me(self, request):
        """KPIs del empleado logueado."""
        user = request.user
        from ..models.empleado import Empleado
        empleado = Empleado.objects.filter(email=user.email, empresa_id=user.empresa_id).first()
        
        if not empleado:
            return Response([])
            
        qs = ResultadoKPI.objects.filter(empleado=empleado).select_related("definicion")
        serializer = self.get_serializer(qs, many=True)
        return Response(serializer.data)
