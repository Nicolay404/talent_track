"""ViewSets para catálogos globales (País, Banco, SectorIndustrial).

- Solo usuarios autenticados pueden acceder.
- Cualquier usuario autenticado puede hacer operaciones de lectura (GET).
- Solo el rol SuperAdmin puede crear/editar/eliminar.
"""
from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated

from apps.users.permissions import IsSuperAdminOrReadOnly
from .models_extended import Pais, Banco, SectorIndustrial
from .serializers_extended import (
    PaisSerializer,
    BancoSerializer,
    SectorIndustrialSerializer,
)


class PaisViewSet(viewsets.ModelViewSet):
    queryset = Pais.objects.all().order_by("nombre")
    serializer_class = PaisSerializer
    permission_classes = [IsAuthenticated, IsSuperAdminOrReadOnly]


class BancoViewSet(viewsets.ModelViewSet):
    queryset = Banco.objects.select_related("pais").all().order_by("nombre")
    serializer_class = BancoSerializer
    permission_classes = [IsAuthenticated, IsSuperAdminOrReadOnly]


class SectorIndustrialViewSet(viewsets.ModelViewSet):
    queryset = SectorIndustrial.objects.all().order_by("nombre")
    serializer_class = SectorIndustrialSerializer
    permission_classes = [IsAuthenticated, IsSuperAdminOrReadOnly]
