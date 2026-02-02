from django.urls import path, include
from rest_framework.routers import SimpleRouter
from apps.hr.views.asistencia_movil import AsistenciaMovilViewSet

router = SimpleRouter()
router.register(r'asistencia', AsistenciaMovilViewSet, basename='asistencia-movil')

urlpatterns = [
    path('', include(router.urls)),
]
