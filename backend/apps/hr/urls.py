from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import JornadaAsistenciaViewSet, SolicitudAusenciaViewSet


router = DefaultRouter()
router.register(r"asistencia", JornadaAsistenciaViewSet, basename="asistencia-hr")
router.register(r"solicitudes", SolicitudAusenciaViewSet, basename="solicitud-hr")


urlpatterns = [
    path("", include(router.urls)),
]
