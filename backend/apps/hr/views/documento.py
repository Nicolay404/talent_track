from rest_framework import viewsets, parsers, status
from rest_framework.decorators import action
from rest_framework.response import Response
from ..models.documento import DocumentoEmpleado
from ..serializers.documento import DocumentoEmpleadoSerializer


class DocumentoEmpleadoViewSet(viewsets.ModelViewSet):
    queryset = DocumentoEmpleado.objects.all()
    serializer_class = DocumentoEmpleadoSerializer
    parser_classes = (parsers.MultiPartParser, parsers.FormParser)

    def get_queryset(self):
        empleado_id = self.request.query_params.get("empleado_id")
        if empleado_id:
            return self.queryset.filter(empleado_id=empleado_id)
        return self.queryset

    @action(detail=False, methods=['get'])
    def me(self, request):
        """Documentos del empleado logueado."""
        user = request.user
        from ..models.empleado import Empleado
        empleado = Empleado.objects.filter(email=user.email, empresa_id=user.empresa_id).first()
        
        if not empleado:
            return Response([])
            
        qs = self.get_queryset().filter(empleado=empleado)
        serializer = self.get_serializer(qs, many=True)
        return Response(serializer.data)
