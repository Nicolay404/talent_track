from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import (
    JornadaAsistenciaViewSet,
    SolicitudAusenciaViewSet,
    TipoAusenciaViewSet,
    CatalogoTipoContratoViewSet,
    AsistenciasViewSet,
    TurnoViewSet,
    ResultadoIndicadorViewSet,
    OnboardingViewSet,
    EvaluacionViewSet,
    ProyectoViewSet,
    TareaViewSet,
    HitoViewSet,
    EmpleadoViewSet,
    PuestoViewSet,
)
from .views.kpi import IndicadorDesempenoViewSet
from .views.contrato import PlantillaContratoViewSet
from .views.documento import DocumentoEmpleadoViewSet
from .views.dashboard import rrhh_dashboard_stats, employee_dashboard_stats
from .views.asistencia_admin import asistencia_admin_stats
from apps.hr.views.asistencia_movil import AsistenciaMovilViewSet

router = DefaultRouter()
router.register(r"empleados", EmpleadoViewSet, basename="empleados-hr")
router.register(r"solicitudes-ausencia", SolicitudAusenciaViewSet, basename="solicitud-ausencia-hr")
router.register(r"asistencia", JornadaAsistenciaViewSet, basename="asistencia-hr")
router.register(r"solicitudes", SolicitudAusenciaViewSet, basename="solicitud-hr")
router.register(r"tareas", TareaViewSet, basename="tareas-hr")
router.register(r"puestos", PuestoViewSet, basename="puestos")
router.register(r"tipos-ausencia", TipoAusenciaViewSet, basename="tipo-ausencia")
router.register(r"tipos-contrato", CatalogoTipoContratoViewSet, basename="tipo-contrato")
router.register(r"asistencias", AsistenciasViewSet, basename="asistencias")
router.register(r"turnos", TurnoViewSet, basename="turnos")
router.register(r"asistencia-empleado", AsistenciaMovilViewSet, basename="asistencia-movil-empleado")
router.register(r"resultados-kpi", ResultadoIndicadorViewSet, basename="resultados-kpi")
router.register(r"kpis", ResultadoIndicadorViewSet, basename="kpis-hr")
router.register(r"onboarding", OnboardingViewSet, basename="onboarding")
router.register(r"evaluaciones", EvaluacionViewSet, basename="evaluaciones")
router.register(r"proyectos", ProyectoViewSet, basename="proyectos")
router.register(r"hitos", HitoViewSet, basename="hitos")
router.register(r"definiciones-kpi", IndicadorDesempenoViewSet, basename="definiciones-kpi")
router.register(r"plantillas-contrato", PlantillaContratoViewSet, basename="plantillas-contrato")
router.register(r"documentos-empleado", DocumentoEmpleadoViewSet, basename="documentos-empleado")
router.register(r"documentos", DocumentoEmpleadoViewSet, basename="documentos-hr")


urlpatterns = [
    path("", include(router.urls)),
    path("dashboard-stats/", rrhh_dashboard_stats, name="rrhh-dashboard-stats"),
    path("dashboard/employee-stats/", employee_dashboard_stats, name="employee-dashboard-stats"),
    path("asistencia-admin/stats/", asistencia_admin_stats, name="asistencia-admin-stats"),
    path('asistencia/movil/', include('apps.hr.urls_movil')),
]
