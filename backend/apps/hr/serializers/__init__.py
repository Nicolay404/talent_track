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
from .kpi import DefinicionKPISerializer, ResultadoKPISerializer
from .onboarding import OnboardingProcesoSerializer
from .desempeno import EvaluacionSerializer
