from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import (
    JornadaAsistenciaViewSet,
    SolicitudAusenciaViewSet,
    TipoAusenciaViewSet,
    CatalogoTipoContratoViewSet,
)


router = DefaultRouter()
router.register(r"asistencia", JornadaAsistenciaViewSet, basename="asistencia-hr")
router.register(r"solicitudes", SolicitudAusenciaViewSet, basename="solicitud-hr")
router.register(r"tipos-ausencia", TipoAusenciaViewSet, basename="tipo-ausencia")
router.register(r"tipos-contrato", CatalogoTipoContratoViewSet, basename="tipo-contrato")


urlpatterns = [
    path("", include(router.urls)),
]
