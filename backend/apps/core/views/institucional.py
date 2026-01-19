from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from django.db.models import Count
from ..models.institucional import DocumentoInstitucional
from ..serializers_extended import DocumentoInstitucionalSerializer


class DocumentoInstitucionalViewSet(viewsets.ModelViewSet):
    queryset = DocumentoInstitucional.objects.all()
    serializer_class = DocumentoInstitucionalSerializer

    def get_queryset(self):
        empresa_id = self.request.query_params.get("empresa_id")
        queryset = self.queryset
        if empresa_id:
            queryset = queryset.filter(empresa_id=empresa_id)
        
        tipo = self.request.query_params.get("tipo")
        if tipo:
            queryset = queryset.filter(tipo=tipo)
            
        estado = self.request.query_params.get("estado")
        if estado:
            queryset = queryset.filter(estado=estado)
            
        return queryset

    @action(detail=False, methods=["get"])
    def resumen(self, request):
        empresa_id = request.query_params.get("empresa_id")
        queryset = self.queryset
        if empresa_id:
            queryset = queryset.filter(empresa_id=empresa_id)
            
        total = queryset.count()
        vigentes = queryset.filter(estado="VIGENTE").count()
        borradores = queryset.filter(estado="BORRADOR").count()
        
        por_tipo = queryset.values("tipo").annotate(total=Count("id"))
        
        return Response({
            "total": total,
            "vigentes": vigentes,
            "borradores": borradores,
            "por_tipo": {item["tipo"]: item["total"] for item in por_tipo}
        })

    @action(detail=False, methods=["get"])
    def tipos(self, request):
        # En una app real esto vendría de una tabla de configuración o constantes
        tipos = [
            {"value": "POLITICA", "label": "Política"},
            {"value": "PROCEDIMIENTO", "label": "Procedimiento"},
            {"value": "MANUAL", "label": "Manual"},
            {"value": "OTRO", "label": "Otro"},
        ]
        return Response(tipos)

    @action(detail=True, methods=["get"])
    def versiones(self, request, pk=None):
        # Retornamos una lista ficticia o real si tuviéramos tabla de versiones
        # Por ahora para que la UI no rompa:
        return Response([])
