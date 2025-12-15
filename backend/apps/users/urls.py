from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import UserViewSet, RoleViewSet
from .views_extended import PermisoViewSet, RoleExtendedViewSet, ConfiguracionAuthViewSet


router = DefaultRouter()
router.register(r"users", UserViewSet, basename="user")
router.register(r"roles", RoleViewSet, basename="role")
router.register(r"roles-extended", RoleExtendedViewSet, basename="role-extended")
router.register(r"permisos", PermisoViewSet, basename="permiso")
router.register(r"config-auth", ConfiguracionAuthViewSet, basename="config-auth")


urlpatterns = [
    path("", include(router.urls)),
]
