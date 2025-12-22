from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import EmpresaViewSet, UnidadOrganizacionalViewSet, estadisticas_dashboard


router = DefaultRouter()
router.register(r"empresas", EmpresaViewSet, basename="empresa")
router.register(r"unidades", UnidadOrganizacionalViewSet, basename="unidad-organizacional")


urlpatterns = [
    path("", include(router.urls)),
    path("dashboard/estadisticas/", estadisticas_dashboard, name="dashboard-estadisticas"),
]
