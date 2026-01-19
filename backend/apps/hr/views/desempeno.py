from rest_framework import viewsets, permissions
from ..models.desempeno import Evaluacion
from ..serializers.desempeno import EvaluacionSerializer


class EvaluacionViewSet(viewsets.ModelViewSet):
    queryset = Evaluacion.objects.all()
    serializer_class = EvaluacionSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        empresa_id = user.empresa_id
        if not empresa_id:
            return Evaluacion.objects.none()
            
        return Evaluacion.objects.filter(empresa_id=empresa_id).select_related(
            'empleado', 'empleado__puesto', 'evaluador'
        )

    def perform_create(self, serializer):
        serializer.save(
            empresa_id=self.request.user.empresa_id,
            evaluador=self.request.user
        )
