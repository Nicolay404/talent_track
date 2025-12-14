from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    EmpleadoViewSet, RegistroAsistenciaViewSet, 
    SolicitudPermisoViewSet, TareaViewSet, DocumentoViewSet
)

router = DefaultRouter()
router.register('empleados', EmpleadoViewSet, basename='empleado')
router.register('asistencia', RegistroAsistenciaViewSet, basename='asistencia')
router.register('solicitudes', SolicitudPermisoViewSet, basename='solicitud')
router.register('tareas', TareaViewSet, basename='tarea')
router.register('documentos', DocumentoViewSet, basename='documento')

urlpatterns = [
    path('', include(router.urls)),
]
