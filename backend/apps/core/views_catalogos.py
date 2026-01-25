"""ViewSets para catálogos globales (País, Banco, SectorIndustrial).

- Solo usuarios autenticados pueden acceder.
- Cualquier usuario autenticado puede hacer operaciones de lectura (GET).
- Solo el rol SuperAdmin puede crear/editar/eliminar.
"""
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db.models import Q

from apps.users.permissions import IsSuperAdminOrReadOnly, IsSuperAdmin
from .models_extended import Pais, Banco, SectorIndustrial, Moneda, Feriado
from .serializers_extended import (
    PaisSerializer,
    BancoSerializer,
    SectorIndustrialSerializer,
    MonedaSerializer,
    FeriadoSerializer,
)


class BaseCatalogoViewSet(viewsets.ModelViewSet):
    """Base para catálogos con soporte multi-tenant."""
    permission_classes = [IsAuthenticated, IsSuperAdminOrReadOnly]

    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset()
        
        # Superadmin ve todo
        if user.is_superuser or user.roles.filter(nombre='superadmin').exists():
            return qs

        # Multitenancy: registros globales (empresa__isnull=True) O propios
        # Intentamos obtener empresa_id del usuario
        empresa_id = getattr(user, 'empresa_id', None)
        if empresa_id:
            return qs.filter(Q(empresa_id=empresa_id) | Q(empresa__isnull=True))
        
        return qs.filter(empresa__isnull=True)

    def perform_create(self, serializer):
        # Si no es superadmin, asignar su empresa automáticamente
        user = self.request.user
        if not (user.is_superuser or user.roles.filter(nombre='superadmin').exists()):
            serializer.save(empresa_id=user.empresa_id)
        else:
            serializer.save()

    def perform_update(self, serializer):
        # Al editar manualmente, marcamos es_manual=True para evitar sobreescritura externa
        if hasattr(serializer.instance, 'es_manual'):
            serializer.save(es_manual=True)
        else:
            serializer.save()


class PaisViewSet(BaseCatalogoViewSet):
    queryset = Pais.objects.all().order_by("nombre")
    serializer_class = PaisSerializer


class BancoViewSet(BaseCatalogoViewSet):
    queryset = Banco.objects.select_related("pais").all().order_by("nombre")
    serializer_class = BancoSerializer


class SectorIndustrialViewSet(BaseCatalogoViewSet):
    queryset = SectorIndustrial.objects.all().order_by("nombre")
    serializer_class = SectorIndustrialSerializer


class MonedaViewSet(BaseCatalogoViewSet):
    queryset = Moneda.objects.all().order_by("codigo_iso")
    serializer_class = MonedaSerializer

    @action(detail=False, methods=['post'], permission_classes=[IsSuperAdmin])
    def sincronizar(self, request):
        """Sincronizar tasas de cambio (Solo SuperAdmin)."""
        from .services_external import ExternalCatalogService
        try:
            success = ExternalCatalogService.sync_exchange_rates()
            if success:
                return Response({'detail': 'Sincronización completada correctamente.'})
            return Response(
                {'detail': 'Error al sincronizar. Verifique que la API Key esté configurada en Configuración del Sistema (clave: exchangerate_api_key).'}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        except Exception as e:
            return Response({'detail': f'Error interno: {str(e)}'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class FeriadoViewSet(BaseCatalogoViewSet):
    queryset = Feriado.objects.all().order_by("fecha")
    serializer_class = FeriadoSerializer

    @action(detail=False, methods=['post'], permission_classes=[IsSuperAdmin])
    def importar_nacionales(self, request):
        """Importar feriados nacionales (Solo SuperAdmin)."""
        year = request.data.get('year')
        country_code = request.data.get('country_code')
        
        if not year or not country_code:
            return Response({'detail': 'Debe proporcionar year y country_code.'}, status=status.HTTP_400_BAD_REQUEST)
            
        from .services_external import ExternalCatalogService
        count = ExternalCatalogService.import_national_holidays(year, country_code)
        
        return Response({'detail': f'Importación completada. {count} feriados nuevos registrados.'})

