# Re-export classes so they can be imported from apps.hr.serializers
from .base import (
    JornadaAsistenciaSerializer,
    SolicitudAusenciaSerializer,
    TipoAusenciaSerializer,
    CatalogoTipoContratoSerializer,
)
from .asistencia_movil import (
    AsistenciaEntradaSerializer,
    AsistenciaSalidaSerializer,
    HistorialRecienteSerializer,
)

# Nuevos serializers de KPIs
from .kpi_resultados import ResultadoKPISerializer
from .onboarding import OnboardingProcesoSerializer
from .desempeno import EvaluacionSerializer
