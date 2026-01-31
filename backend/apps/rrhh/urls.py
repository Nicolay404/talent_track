from django.urls import path, include
from rest_framework.routers import DefaultRouter

# Importaciones de vistas normales
from .views import (
    EmpleadoViewSet, 
    RegistroAsistenciaViewSet, 
    SolicitudAusenciaViewSet, 
    DocumentoViewSet,
    AnalyticsViewSet,
    OrganigramaViewSet
)

# Importaciones de vistas extendidas
from .views_extended import (
    TipoAusenciaViewSet,
    CalendarioLaboralViewSet,
    FeriadoInstitucionalViewSet,
    IndicadorDesempenoViewSet,
    KPIEmpleadoViewSet,
    PlantillaContratoViewSet,
    ContratoViewSet,
    ValidacionFichajeViewSet,
    EmpleadoExtendedViewSet,
    DocumentoInstitucionalViewSet,
    PoliticaDepartamentoViewSet,
    AceptacionDocumentoViewSet,
    CumplimientoDocumentalViewSet,
)

router = DefaultRouter()

# --- Módulos Principales ---
router.register('empleados', EmpleadoViewSet, basename='empleado')
router.register('asistencia', RegistroAsistenciaViewSet, basename='asistencia')
router.register('solicitudes', SolicitudAusenciaViewSet, basename='solicitud')

# --- Analítica y Reportes (Aquí estaba el conflicto) ---
router.register('analytics', AnalyticsViewSet, basename='analytics')

# --- Organigrama ---
router.register('organigrama', OrganigramaViewSet, basename='organigrama')

# --- Contratos ---
router.register('plantillas', PlantillaContratoViewSet, basename='plantillas')
router.register('contratos', ContratoViewSet, basename='contratos')

# --- Documentos ---
router.register('documentos', DocumentoViewSet, basename='documentos-rrhh')
router.register('documentos-empleado', DocumentoViewSet, basename='documentos-empleado')
router.register('documentos-institucionales', DocumentoInstitucionalViewSet, basename='documento-institucional')
router.register('cumplimiento-documental', CumplimientoDocumentalViewSet, basename='cumplimiento-documental')
router.register('politicas-departamento', PoliticaDepartamentoViewSet, basename='politica-departamento')
router.register('aceptaciones-documento', AceptacionDocumentoViewSet, basename='aceptacion-documento')

# --- KPIs y Configuración ---
router.register('definiciones-kpi', IndicadorDesempenoViewSet, basename='definicion-kpi')
router.register('kpis-empleado', KPIEmpleadoViewSet, basename='kpi-empleado')
router.register('config-fichaje', ValidacionFichajeViewSet, basename='config-fichaje')

# --- Acciones Extendidas ---
router.register('empleados-acciones', EmpleadoExtendedViewSet, basename='empleado-accion')

# --- Rutas comentadas/desactivadas (Opcional mantenerlas si las usas luego) ---
# router.register('tipos-ausencia', TipoAusenciaViewSet, basename='tipo-ausencia')
# router.register('calendarios', CalendarioLaboralViewSet, basename='calendario')
# router.register('feriados', FeriadoInstitucionalViewSet, basename='feriado')

urlpatterns = [
    path('', include(router.urls)),
]