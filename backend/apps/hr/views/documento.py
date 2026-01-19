from rest_framework import viewsets, parsers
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
