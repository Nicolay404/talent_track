from django.urls import path, include
from rest_framework.routers import DefaultRouter
from django.conf import settings 
from django.conf.urls.static import static

from .views import (
    UserViewSet, 
    RoleViewSet, 
    PasswordResetRequestView,
    PasswordResetConfirmView
)
from .views_extended import PermisoViewSet, RoleExtendedViewSet, ConfiguracionAuthViewSet


router = DefaultRouter()
router.register(r"users", UserViewSet, basename="user")
router.register(r"roles", RoleViewSet, basename="role")
router.register(r"roles-extended", RoleExtendedViewSet, basename="role-extended")
router.register(r"permisos", PermisoViewSet, basename="permiso")
router.register(r"config-auth", ConfiguracionAuthViewSet, basename="config-auth")


urlpatterns = [
    path("", include(router.urls)),
    path('auth/password-reset/', PasswordResetRequestView.as_view(), name='password_reset'),
    path('auth/password-reset-confirm/', PasswordResetConfirmView.as_view(), name='password_reset_confirm'),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)