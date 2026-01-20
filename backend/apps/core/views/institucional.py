import logging
from datetime import date, timedelta
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.db.models import Count, Q
from ..models.institucional import DocumentoInstitucional, EstadoDocInstitucional
from ..serializers_extended import DocumentoInstitucionalSerializer

logger = logging.getLogger(__name__)

class DocumentoInstitucionalViewSet(viewsets.ModelViewSet):
    queryset = DocumentoInstitucional.objects.all()
    serializer_class = DocumentoInstitucionalSerializer

    def get_queryset(self):
        try:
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
        except Exception as e:
            logger.error(f"Error in DocumentoInstitucionalViewSet.get_queryset: {str(e)}")
            return DocumentoInstitucional.objects.none()

    @action(detail=False, methods=["get"])
    def resumen(self, request):
        """Devuelve estadísticas de documentos para la empresa actual."""
        try:
            empresa_id = request.query_params.get("empresa_id")
            queryset = self.get_queryset()
            if empresa_id:
                queryset = queryset.filter(empresa_id=empresa_id)
                
            hoy = date.today()
            proximo_vencimiento = hoy + timedelta(days=30)
                
            stats = queryset.aggregate(
                total=Count('id'),
                vigentes=Count('id', filter=Q(estado=EstadoDocInstitucional.VIGENTE)),
                vencidos=Count('id', filter=Q(fecha_vencimiento__lt=hoy)),
                por_vencer=Count('id', filter=Q(fecha_vencimiento__range=(hoy, proximo_vencimiento)))
            )
            
            # Formatear respuesta según requerimiento
            return Response({
                "total": stats['total'] or 0,
                "vigentes": stats['vigentes'] or 0,
                "por_vencer": stats['por_vencer'] or 0,
                "vencidos": stats['vencidos'] or 0
            })
        except Exception as e:
            logger.error(f"Error en DocumentoInstitucionalViewSet.resumen: {str(e)}")
            return Response({
                "total": 0, "vigentes": 0, "por_vencer": 0, "vencidos": 0
            })

    @action(detail=False, methods=["get"])
    def tipos(self, request):
        """Devuelve la lista de tipos de documentos definidos en el modelo."""
        try:
            # Obtenemos los choices del modelo DocumentoInstitucional
            choices = DocumentoInstitucional.TIPO_CHOICES
            tipos = [{"value": c[0], "label": c[1]} for c in choices]
            return Response(tipos)
        except Exception as e:
            logger.error(f"Error en DocumentoInstitucionalViewSet.tipos: {str(e)}")
            return Response([])

    @action(detail=True, methods=["get"])
    def versiones(self, request, pk=None):
        """Retorna el historial de versiones para un documento específico."""
        try:
            # En una implementación real, esto consultaría una tabla de versiones
            return Response([])
        except Exception as e:
            logger.error(f"Error en DocumentoInstitucionalViewSet.versiones: {str(e)}")
            return Response([])
