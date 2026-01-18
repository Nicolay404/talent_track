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