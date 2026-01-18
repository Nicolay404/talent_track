from django.utils import timezone
from django.db.models import Q
from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.hr.models import (
    JornadaCalculada,
    SolicitudAusencia,
    EstadoSolicitud,
    TipoAusencia,
    CatalogoTipoContrato,
)
from apps.hr.serializers import (
    JornadaAsistenciaSerializer,
    SolicitudAusenciaSerializer,
    TipoAusenciaSerializer,
    CatalogoTipoContratoSerializer,
)
from apps.users.permissions import IsSuperAdminOrEmpresaAdmin, IsSuperAdminOrEmpresaAdminOrManager


class JornadaAsistenciaViewSet(viewsets.ReadOnlyModelViewSet):
    """Vista de solo lectura para jornadas de asistencia calculadas.

    Pensada para el panel de Admin RRHH (AsistenciaPage).
    """

    serializer_class = JornadaAsistenciaSerializer
    permission_classes = [permissions.IsAuthenticated, IsSuperAdminOrEmpresaAdmin]

    def get_queryset(self):
        user = self.request.user
        qs = (
            JornadaCalculada.objects.select_related("empleado")
            .filter(empresa_id=user.empresa_id)
            .order_by("-fecha")
        )

        # Filtros opcionales
        empleado_id = self.request.query_params.get("usuarioId")
        fecha_inicio = self.request.query_params.get("fechaInicio")
        fecha_fin = self.request.query_params.get("fechaFin")

        if empleado_id:
            qs = qs.filter(empleado_id=empleado_id)
        if fecha_inicio:
            qs = qs.filter(fecha__gte=fecha_inicio)
        if fecha_fin:
            qs = qs.filter(fecha__lte=fecha_fin)

        return qs


class SolicitudAusenciaViewSet(viewsets.ModelViewSet):
    """CRUD básico de solicitudes de ausencia.

    Incluye acciones para aprobar y rechazar solicitudes.
    """

    serializer_class = SolicitudAusenciaSerializer
    permission_classes = [permissions.IsAuthenticated, IsSuperAdminOrEmpresaAdminOrManager]

    def get_queryset(self):
        user = self.request.user
        qs = SolicitudAusencia.objects.select_related("empleado", "tipo_ausencia").order_by(
            "-fecha_inicio"
        )

        if user.empresa_id:
            qs = qs.filter(
                Q(empleado__empresa_id=user.empresa_id) | Q(empresa_id=user.empresa_id)
            )

        estado = self.request.query_params.get("estado")
        if estado:
            # El frontend envía valores en minúsculas (pendiente/aprobado/rechazado)
            estado = estado.upper()
            if estado in EstadoSolicitud.values:
                qs = qs.filter(estado=estado)

        tipo = self.request.query_params.get("tipo")
        if tipo:
            qs = qs.filter(tipo_ausencia__nombre__icontains=tipo)

        return qs

    def perform_create(self, serializer):
        user = self.request.user
        serializer.save(empresa_id=user.empresa_id)

    @action(detail=True, methods=["post"], url_path="aprobar")
    def aprobar(self, request, pk=None):
        solicitud = self.get_object()
        if solicitud.estado != EstadoSolicitud.PENDIENTE:
            return Response(
                {"detail": "Solo se pueden aprobar solicitudes en estado pendiente."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        solicitud.estado = EstadoSolicitud.APROBADO
        solicitud.save(update_fields=["estado"])

        # Registro de aprobaciones deshabilitado: tabla aprobacion_ausencia
        # no se usa en el esquema actual para simplificar el dominio.

        serializer = self.get_serializer(solicitud)
        return Response(serializer.data)

    @action(detail=True, methods=["post"], url_path="rechazar")
    def rechazar(self, request, pk=None):
        solicitud = self.get_object()
        if solicitud.estado != EstadoSolicitud.PENDIENTE:
            return Response(
                {"detail": "Solo se pueden rechazar solicitudes en estado pendiente."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        razon = request.data.get("razon", "")
        solicitud.estado = EstadoSolicitud.RECHAZADO
        solicitud.save(update_fields=["estado"])

        # Registro de aprobaciones deshabilitado (ver comentario en aprobar).

        serializer = self.get_serializer(solicitud)
        return Response(serializer.data)


class TipoAusenciaViewSet(viewsets.ModelViewSet):
    """CRUD para el catálogo de tipos de ausencia.
    
    Solo SuperAdmin puede gestionar los tipos de ausencia globales.
    Incluye filtrado por empresa_id para multitenancy.
    """
    
    serializer_class = TipoAusenciaSerializer
    permission_classes = [permissions.IsAuthenticated, IsSuperAdminOrEmpresaAdmin]
    
    def get_queryset(self):
        user = self.request.user
        # Los tipos de ausencia se filtran por empresa del usuario
        qs = TipoAusencia.objects.filter(empresa_id=user.empresa_id).order_by('nombre')
        return qs
    
    def perform_create(self, serializer):
        user = self.request.user
        serializer.save(empresa_id=user.empresa_id)
    
    def perform_update(self, serializer):
        user = self.request.user
        serializer.save(empresa_id=user.empresa_id)


class CatalogoTipoContratoViewSet(viewsets.ModelViewSet):
    """CRUD para el catálogo de tipos de contrato.
    
    Solo SuperAdmin puede gestionar los tipos de contrato disponibles globalmente.
    """
    
    serializer_class = CatalogoTipoContratoSerializer
    permission_classes = [permissions.IsAuthenticated, IsSuperAdminOrEmpresaAdmin]
    
    def get_queryset(self):
        qs = CatalogoTipoContrato.objects.all().order_by('nombre')
        return qs
