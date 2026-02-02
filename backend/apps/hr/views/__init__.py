from .base import (
    JornadaAsistenciaViewSet,
    SolicitudAusenciaViewSet,
    TipoAusenciaViewSet,
    CatalogoTipoContratoViewSet,
    EmpleadoViewSet,
    PuestoViewSet,
)
from .asistencia_movil import AsistenciaMovilViewSet
from .asistencias import AsistenciasViewSet, TurnoViewSet
from .kpi import IndicadorDesempenoViewSet, ResultadoIndicadorViewSet
from .onboarding import OnboardingViewSet
from .desempeno import EvaluacionViewSet
from .proyecto import ProyectoViewSet
from .tarea import TareaViewSet
from .hito import HitoViewSet
