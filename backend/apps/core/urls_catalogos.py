"""URLs para catálogos globales (País, Banco, SectorIndustrial).

Expone los endpoints bajo el prefijo /api/catalogos/.
"""
from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views_catalogos import (
    PaisViewSet, 
    BancoViewSet, 
    SectorIndustrialViewSet,
    MonedaViewSet,
    FeriadoViewSet
)

router = DefaultRouter()
router.register(r"paises", PaisViewSet, basename="catalogo-pais")
router.register(r"bancos", BancoViewSet, basename="catalogo-banco")
router.register(r"sectores", SectorIndustrialViewSet, basename="catalogo-sector")
router.register(r"monedas", MonedaViewSet, basename="catalogo-moneda")
router.register(r"feriados", FeriadoViewSet, basename="catalogo-feriado")

urlpatterns = [
    path("", include(router.urls)),
]
