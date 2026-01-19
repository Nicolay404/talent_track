from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from ..models.contrato import PlantillaContrato
from ..models.empleado import Empleado
from ..serializers.contrato import PlantillaContratoSerializer


class PlantillaContratoViewSet(viewsets.ModelViewSet):
    queryset = PlantillaContrato.objects.all()
    serializer_class = PlantillaContratoSerializer

    @action(detail=True, methods=["post"], url_path="completar")
    def completar_plantilla(self, request, pk=None):
        plantilla = self.get_object()
        empleado_id = request.data.get("empleado_id")
        if not empleado_id:
            return Response({"error": "Id de empleado no proporcionado"}, status=400)

        try:
            empleado = Empleado.objects.get(id=empleado_id)
        except Empleado.DoesNotExist:
            return Response({"error": "Empleado no encontrado"}, status=404)

        contenido = plantilla.contenido

        # Variables básicas
        contenido = contenido.replace("{{nombre}}", empleado.get_nombre_completo())
        contenido = contenido.replace("{{documento}}", empleado.documento)

        if empleado.puesto:
            contenido = contenido.replace("{{cargo}}", empleado.puesto.nombre)

        contrato = empleado.contratos.filter(vigente=True).first()
        if contrato:
            contenido = contenido.replace("{{salario}}", f"{contrato.salario:,.2f}")
            contenido = contenido.replace("{{fecha_inicio}}", str(contrato.fecha_inicio))

        return Response({"documento_completo": contenido})
