"""URLs para catálogos globales (País, Banco, SectorIndustrial).

Expone los endpoints bajo el prefijo /api/catalogos/.
"""
from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views_catalogos import PaisViewSet, BancoViewSet, SectorIndustrialViewSet

router = DefaultRouter()
router.register(r"paises", PaisViewSet, basename="catalogo-pais")
router.register(r"bancos", BancoViewSet, basename="catalogo-banco")
router.register(r"sectores", SectorIndustrialViewSet, basename="catalogo-sector")

urlpatterns = [
    path("", include(router.urls)),
]
