from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    EmpleadoViewSet, RegistroAsistenciaViewSet, 
    SolicitudPermisoViewSet, TareaViewSet, DocumentoViewSet
)
from .views_extended import (
    TipoAusenciaViewSet,
    CalendarioLaboralViewSet,
    FeriadoInstitucionalViewSet,
    DefinicionKPIViewSet,
    KPIEmpleadoViewSet,
    PlantillaContratoViewSet,
    ContratoViewSet,
    ValidacionFichajeViewSet,
    IntegracionAPIViewSet,
    EmpleadoExtendedViewSet,
    DocumentoInstitucionalViewSet,
    PoliticaDepartamentoViewSet,
    AceptacionDocumentoViewSet,
    CumplimientoDocumentalViewSet,
)

router = DefaultRouter()
router.register('empleados', EmpleadoViewSet, basename='empleado')
router.register('asistencia', RegistroAsistenciaViewSet, basename='asistencia')
router.register('solicitudes', SolicitudPermisoViewSet, basename='solicitud')
router.register('tareas', TareaViewSet, basename='tarea')
router.register('documentos', DocumentoViewSet, basename='documento')

# Catálogos y parametrización
router.register('tipos-ausencia', TipoAusenciaViewSet, basename='tipo-ausencia')
router.register('calendarios', CalendarioLaboralViewSet, basename='calendario')
router.register('feriados', FeriadoInstitucionalViewSet, basename='feriado')

# KPIs
router.register('definiciones-kpi', DefinicionKPIViewSet, basename='definicion-kpi')
router.register('kpis-empleado', KPIEmpleadoViewSet, basename='kpi-empleado')

# Contratos
router.register('plantillas-contrato', PlantillaContratoViewSet, basename='plantilla-contrato')
router.register('contratos', ContratoViewSet, basename='contrato')

# Configuración de fichaje e integraciones
router.register('config-fichaje', ValidacionFichajeViewSet, basename='config-fichaje')
router.register('integraciones', IntegracionAPIViewSet, basename='integracion')

# Documentos Institucionales
router.register('documentos-institucionales', DocumentoInstitucionalViewSet, basename='documento-institucional')
router.register('politicas-departamento', PoliticaDepartamentoViewSet, basename='politica-departamento')
router.register('aceptaciones-documento', AceptacionDocumentoViewSet, basename='aceptacion-documento')
router.register('cumplimiento-documental', CumplimientoDocumentalViewSet, basename='cumplimiento-documental')

# Acciones extendidas
router.register('empleados-acciones', EmpleadoExtendedViewSet, basename='empleado-accion')

urlpatterns = [
    path('', include(router.urls)),
]
