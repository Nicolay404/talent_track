"""
URL configuration for talenttrack_api project.

=== CONCEPTOS APLICADOS ===
- Semana 3: Enrutamiento de API REST
- Semana 5: Documentación con Swagger/OpenAPI
- Semana 7: Autenticación JWT

Endpoints principales:
- /api/docs/          - Documentación Swagger UI
- /api/auth/login/    - Obtener tokens JWT
- /api/auth/refresh/  - Refrescar token
- /api/users/         - Gestión de usuarios
- /api/companies/     - Gestión de empresas
- /api/rrhh/          - Módulo de RRHH
"""
from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import (
    TokenRefreshView,
)
from drf_spectacular.views import (
    SpectacularAPIView,
    SpectacularSwaggerView,
    SpectacularRedocView,
)

from apps.core.views import LogAuditoriaViewSet
from apps.users.views import CustomTokenObtainPairView


router = DefaultRouter()

# Auditoría global (solo SuperAdmin)
router.register(r"auditoria", LogAuditoriaViewSet, basename="auditoria")


urlpatterns = [
    path("admin/", admin.site.urls),

    # ==========================================================================
    # DOCUMENTACIÓN API (Semana 5)
    # ==========================================================================
    # Swagger UI - Interfaz interactiva para probar endpoints
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
    # ReDoc - Documentación alternativa más elegante
    path("api/redoc/", SpectacularRedocView.as_view(url_name="schema"), name="redoc"),
    # Schema OpenAPI en JSON/YAML
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),

    # ==========================================================================
    # AUTENTICACIÓN JWT (Semana 7)
    # ==========================================================================
    path("api/auth/login/", CustomTokenObtainPairView.as_view(), name="token_obtain_pair"),
    path("api/auth/refresh/", TokenRefreshView.as_view(), name="token_refresh"),

    # ==========================================================================
    # APIS DE NEGOCIO
    # ==========================================================================
    path("api/", include(router.urls)),
    path("api/users/", include("apps.users.urls")),
    path("api/companies/", include("apps.companies.urls")),
    # Módulo RRHH legacy deshabilitado temporalmente mientras se migra a apps.hr
    # path("api/rrhh/", include("apps.rrhh.urls")),
    path("api/hr/", include("apps.hr.urls")),
    path("api/v1/hr/", include("apps.hr.urls")),
    path("api/v1/movil/", include("apps.hr.urls_movil")),
    path("api/core/", include("apps.core.urls")),
    path("api/catalogos/", include("apps.core.urls_catalogos")),
    
    # Aliases legacy que apuntaban a apps.rrhh quedan deshabilitados
    # path("api/attendance/records/", include("apps.rrhh.urls")),  # Asistencia
    # path("api/requests/leave/", include("apps.rrhh.urls")),  # Solicitudes
    # path("api/tasks/", include("apps.rrhh.urls")),  # Tareas
]

# Servir archivos media en desarrollo
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
