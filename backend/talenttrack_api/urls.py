"""
URL configuration for talenttrack_api project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/6.0/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import (
    TokenRefreshView,
)

from apps.core.views import LogAuditoriaViewSet
from apps.users.views import CustomTokenObtainPairView


router = DefaultRouter()

# Auditoría global (solo SuperAdmin)
router.register(r"auditoria", LogAuditoriaViewSet, basename="auditoria")


urlpatterns = [
    path("admin/", admin.site.urls),

    # JWT auth
    path("api/auth/login/", CustomTokenObtainPairView.as_view(), name="token_obtain_pair"),
    path("api/auth/refresh/", TokenRefreshView.as_view(), name="token_refresh"),

    # APIs de negocio
    path("api/", include(router.urls)),
    path("api/users/", include("apps.users.urls")),
    path("api/companies/", include("apps.companies.urls")),
    path("api/rrhh/", include("apps.rrhh.urls")),
    
    # Aliases para compatibilidad frontend
    path("api/attendance/records/", include("apps.rrhh.urls")),  # Asistencia
    path("api/requests/leave/", include("apps.rrhh.urls")),  # Solicitudes
    path("api/tasks/", include("apps.rrhh.urls")),  # Tareas
]

# Servir archivos media en desarrollo
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

