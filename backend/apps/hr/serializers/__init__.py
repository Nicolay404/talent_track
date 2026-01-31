# Re-export classes so they can be imported from apps.hr.serializers
from .base import (
    JornadaAsistenciaSerializer,
    SolicitudAusenciaSerializer,
    TipoAusenciaSerializer,
    CatalogoTipoContratoSerializer,
    PuestoSerializer,
)
from .asistencia_movil import (
    AsistenciaEntradaSerializer,
    AsistenciaSalidaSerializer,
    HistorialRecienteSerializer,
)

# Nuevos serializers de KPIs
from .kpi import IndicadorDesempenoSerializer, ResultadoIndicadorSerializer
from .onboarding import OnboardingProcesoSerializer
from .desempeno import EvaluacionSerializer
from .tarea import TareaSerializer
from .proyecto import ProyectoSerializer
