"""
URL configuration for talenttrack_api project.
"""
from django.contrib import admin
# 👇 1. Importaciones unificadas y correctas
from django.urls import path, include, re_path
from django.views.static import serve
from django.conf import settings
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView
from drf_spectacular.views import (
    SpectacularAPIView,
    SpectacularSwaggerView,
    SpectacularRedocView,
)

from apps.core.views import LogAuditoriaViewSet
from apps.users.views import CustomTokenObtainPairView

router = DefaultRouter()
router.register(r"auditoria", LogAuditoriaViewSet, basename="auditoria")

urlpatterns = [
    path("admin/", admin.site.urls),

    # Documentación API
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
    path("api/redoc/", SpectacularRedocView.as_view(url_name="schema"), name="redoc"),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),

    # Autenticación
    path("api/auth/login/", CustomTokenObtainPairView.as_view(), name="token_obtain_pair"),
    path("api/auth/refresh/", TokenRefreshView.as_view(), name="token_refresh"),

    # APIs de Negocio
    path("api/", include(router.urls)),
    path("api/users/", include("apps.users.urls")),
    path("api/companies/", include("apps.companies.urls")),
    path("api/catalogos/", include("apps.core.urls_catalogos")),
    path("api/rrhh/", include("apps.rrhh.urls")),
    path("api/hr/", include("apps.hr.urls")),
    path("api/v1/hr/", include("apps.hr.urls")),
    path("api/v1/movil/", include("apps.hr.urls_movil")),
    path("api/core/", include("apps.core.urls")),
    path("api/catalogos/", include("apps.core.urls_catalogos")),
    path("api/performance/", include("apps.hr.urls_performance")),
    path("api/support/", include("apps.support.urls")),
]

# 👇 2. LA SOLUCIÓN DEFINITIVA (Sin preguntar 'if DEBUG')
# Esto obliga a Django a servir los archivos media y static siempre.
urlpatterns += [
    re_path(r'^media/(?P<path>.*)$', serve, {
        'document_root': settings.MEDIA_ROOT,
    }),
    re_path(r'^static/(?P<path>.*)$', serve, {
        'document_root': settings.STATIC_ROOT,
    }),
]