from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import (
    JornadaAsistenciaViewSet,
    SolicitudAusenciaViewSet,
    TipoAusenciaViewSet,
    CatalogoTipoContratoViewSet,
    AsistenciasViewSet,
    ResultadoKPIViewSet,
)
from apps.hr.views.asistencia_movil import AsistenciaMovilViewSet

router = DefaultRouter()
router.register(r"asistencia", JornadaAsistenciaViewSet, basename="asistencia-hr")
router.register(r"solicitudes", SolicitudAusenciaViewSet, basename="solicitud-hr")
router.register(r"tipos-ausencia", TipoAusenciaViewSet, basename="tipo-ausencia")
router.register(r"tipos-contrato", CatalogoTipoContratoViewSet, basename="tipo-contrato")
router.register(r"asistencias", AsistenciasViewSet, basename="asistencias")
router.register(r"asistencia-empleado", AsistenciaMovilViewSet, basename="asistencia-movil-empleado")
router.register(r"resultados-kpi", ResultadoKPIViewSet, basename="resultados-kpi")


urlpatterns = [
    path("", include(router.urls)),
    path('asistencia/movil/', include('apps.hr.urls_movil')),
]
