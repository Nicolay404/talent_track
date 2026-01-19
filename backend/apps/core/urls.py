"""
URLs para el módulo core extendido.
"""
from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import LogAuditoriaViewSet, NotificationViewSet
from .views_extended import (
    ConfiguracionSistemaViewSet,
    PlantillaEmailViewSet,
    TextoLegalViewSet,
    AlertaCriticaViewSet,
    ConfiguracionAlertaViewSet,
    BannerMantenimientoViewSet,
    SystemBannerViewSet,
    NotificacionMasivaViewSet,
    SesionActivaViewSet,
    MetricaUsoViewSet,
    ReportesGlobalesViewSet,
    AuditoriaViewSet,
    # Auditoría de procesos
    KPIInstitucionalViewSet,
    MetricaProcesoViewSet,
    AlertaAuditoriaViewSet,
    UmbralAlertaViewSet,
    InformeAuditoriaViewSet,
    ActiveSystemBannersView,
    # Nuevos endpoints de configuración y mantenimiento
    ConfiguracionGlobalView,
    BackupNowView,
    ClearLogsView,
    ResetSystemView,
)
from .views.institucional import DocumentoInstitucionalViewSet

router = DefaultRouter()
router.register(r'configuracion', ConfiguracionSistemaViewSet, basename='configuracion')
router.register(r'plantillas-email', PlantillaEmailViewSet, basename='plantilla-email')
router.register(r'textos-legales', TextoLegalViewSet, basename='texto-legal')
router.register(r'alertas', AlertaCriticaViewSet, basename='alerta')
router.register(r'config-alertas', ConfiguracionAlertaViewSet, basename='config-alerta')
router.register(r'banners', BannerMantenimientoViewSet, basename='banner')
router.register(r'system-banners', SystemBannerViewSet, basename='system-banner')
router.register(r'notificaciones-masivas', NotificacionMasivaViewSet, basename='notificacion-masiva')
router.register(r'sesiones', SesionActivaViewSet, basename='sesion')
# Alias en inglés para consumo desde frontend: /api/core/sessions/
router.register(r'sessions', SesionActivaViewSet, basename='session')
router.register(r'metricas', MetricaUsoViewSet, basename='metrica')
router.register(r'reportes', ReportesGlobalesViewSet, basename='reporte')

router.register(r'auditoria', LogAuditoriaViewSet, basename='auditoria')
router.register(r'documentos-institucionales', DocumentoInstitucionalViewSet, basename='documento-institucional')
router.register(r'notifications', NotificationViewSet, basename='notification')
router.register(r'logs', LogAuditoriaViewSet, basename='log')

# Auditoría de procesos y KPIs
router.register(r'kpis-institucionales', KPIInstitucionalViewSet, basename='kpi-institucional')
router.register(r'metricas-procesos', MetricaProcesoViewSet, basename='metrica-proceso')
router.register(r'alertas-auditoria', AlertaAuditoriaViewSet, basename='alerta-auditoria')
router.register(r'umbrales-alerta', UmbralAlertaViewSet, basename='umbral-alerta')
router.register(r'informes-auditoria', InformeAuditoriaViewSet, basename='informe-auditoria')

urlpatterns = [
    # Configuración simplificada (singleton lógico)
    path('configuracion/', ConfiguracionGlobalView.as_view(), name='configuracion-global'),
    path('configuracion/reset/', ResetSystemView.as_view(), name='configuracion-reset'),
    # Acciones de mantenimiento
    path('backup/run/', BackupNowView.as_view(), name='backup-run'),
    path('logs/clear/', ClearLogsView.as_view(), name='logs-clear'),
    # Resto de endpoints del router
    path('', include(router.urls)),
    path('active-banners/', ActiveSystemBannersView.as_view(), name='active-banners'),
]
