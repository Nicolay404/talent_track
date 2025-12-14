from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import EmpresaViewSet, UnidadOrganizacionalViewSet, PuestoViewSet, estadisticas_dashboard


router = DefaultRouter()
router.register(r"empresas", EmpresaViewSet, basename="empresa")
router.register(r"unidades", UnidadOrganizacionalViewSet, basename="unidad-organizacional")
router.register(r"puestos", PuestoViewSet, basename="puesto")


urlpatterns = [
    path("", include(router.urls)),
    path("dashboard/estadisticas/", estadisticas_dashboard, name="dashboard-estadisticas"),
]
