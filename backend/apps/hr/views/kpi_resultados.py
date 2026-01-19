from datetime import date
import re

from rest_framework import permissions, viewsets
from rest_framework.response import Response

from apps.hr.models.kpi import ResultadoKPI
from apps.hr.serializers import ResultadoKPISerializer


def _default_periodo_actual() -> str:
    hoy = date.today()
    return f"{hoy.year}-{hoy.month:02d}"


_PERIODO_RE = re.compile(r"^\d{4}-(0[1-9]|1[0-2])$")


def _normalize_periodo(value: str | None) -> str:
    periodo = (value or "").strip() or _default_periodo_actual()
    return periodo if _PERIODO_RE.match(periodo) else _default_periodo_actual()


class ResultadoKPIViewSet(viewsets.ReadOnlyModelViewSet):
    """Resultados de KPI para el empleado autenticado.

    Endpoint:
      - GET /api/hr/resultados-kpi/?periodo=YYYY-MM

    Filtra obligatoriamente por empleado autenticado.
    """

    serializer_class = ResultadoKPISerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        periodo = _normalize_periodo(self.request.query_params.get("periodo"))

        # user.empleado_id existe según el patrón del proyecto
        empleado_id = getattr(user, "empleado_id", None)
        if not empleado_id:
            return ResultadoKPI.objects.none()

        # Seguridad multiempresa: nunca permitir cruzar empresa.
        # Se asume que el usuario posee empresa_id o empresa_actual_id.
        empresa_id = getattr(user, "empresa_id", None) or getattr(user, "empresa_actual_id", None)
        if not empresa_id:
            return ResultadoKPI.objects.none()

        qs = ResultadoKPI.objects.select_related("kpi", "empleado").filter(
            empleado_id=empleado_id,
            empresa_id=empresa_id,
        )
        return qs.filter(periodo=periodo).order_by("kpi__nombre")

    def list(self, request, *args, **kwargs):
        qs = self.get_queryset()
        serializer = self.get_serializer(qs, many=True)
        return Response(serializer.data)
