"""
Views para el módulo core extendido.
Configuración del sistema, alertas, banners, notificaciones, métricas.
"""
import logging
from datetime import datetime, timedelta
from django.utils import timezone
from django.db.models import Count, Sum
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from apps.users.models import Role
from apps.users.permissions import IsSuperAdmin, IsSuperAdminOrEmpresaAdmin

from .models import LogAuditoria
from .models_extended import (
    ConfiguracionSistema,
    PlantillaEmail,
    TextoLegal,
    AlertaCritica,
    ConfiguracionAlerta,
    BannerMantenimiento,
    NotificacionMasiva,
    SesionActiva,
    MetricaUso,
)
from .serializers_extended import (
    ConfiguracionSistemaSerializer,
    PlantillaEmailSerializer,
    TextoLegalSerializer,
    AlertaCriticaSerializer,
    ConfiguracionAlertaSerializer,
    BannerMantenimientoSerializer,
    NotificacionMasivaSerializer,
    SesionActivaSerializer,
    MetricaUsoSerializer,
    ForzarDesconexionSerializer,
)

logger = logging.getLogger('apps.core')


class ConfiguracionSistemaViewSet(viewsets.ModelViewSet):
    """ViewSet para configuración del sistema."""
    queryset = ConfiguracionSistema.objects.all()
    serializer_class = ConfiguracionSistemaSerializer
    permission_classes = [IsSuperAdmin]
    
    def get_queryset(self):
        qs = super().get_queryset()
        categoria = self.request.query_params.get('categoria')
        if categoria:
            qs = qs.filter(categoria=categoria)
        return qs.order_by('categoria', 'clave')
    
    def perform_update(self, serializer):
        serializer.save(actualizado_por=self.request.user)
    
    @action(detail=False, methods=['get'])
    def por_clave(self, request):
        """Obtener configuración por clave."""
        clave = request.query_params.get('clave')
        if not clave:
            return Response({'error': 'Clave requerida'}, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            config = ConfiguracionSistema.objects.get(clave=clave)
            return Response(ConfiguracionSistemaSerializer(config).data)
        except ConfiguracionSistema.DoesNotExist:
            return Response({'error': 'Configuración no encontrada'}, status=status.HTTP_404_NOT_FOUND)
    
    @action(detail=False, methods=['post'])
    def bulk_update(self, request):
        """Actualizar múltiples configuraciones."""
        configs = request.data.get('configuraciones', [])
        actualizadas = 0
        
        for cfg in configs:
            try:
                obj, created = ConfiguracionSistema.objects.update_or_create(
                    clave=cfg['clave'],
                    defaults={
                        'valor': cfg['valor'],
                        'tipo': cfg.get('tipo', 'string'),
                        'categoria': cfg.get('categoria', 'general'),
                        'descripcion': cfg.get('descripcion', ''),
                        'actualizado_por': request.user,
                    }
                )
                actualizadas += 1
            except Exception as e:
                logger.error(f"Error actualizando config {cfg.get('clave')}: {e}")
        
        return Response({'detail': f'{actualizadas} configuraciones actualizadas'})
    
    @action(detail=False, methods=['get'])
    def idiomas(self, request):
        """Obtener configuración de idiomas."""
        idiomas = ConfiguracionSistema.objects.filter(
            categoria='idioma'
        ).values('clave', 'valor')
        
        return Response({
            'idiomas_disponibles': ['es', 'en'],
            'idioma_default': 'es',
            'configuraciones': list(idiomas)
        })


class PlantillaEmailViewSet(viewsets.ModelViewSet):
    """ViewSet para plantillas de email."""
    queryset = PlantillaEmail.objects.all()
    serializer_class = PlantillaEmailSerializer
    permission_classes = [IsSuperAdminOrEmpresaAdmin]
    
    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset()
        
        es_superadmin = user.roles.filter(nombre=Role.ROLE_SUPERADMIN).exists()
        if es_superadmin:
            return qs
        
        if user.empresa_id:
            return qs.filter(empresa_id__in=[user.empresa_id, None])
        
        return qs.filter(empresa_id=None)
    
    @action(detail=False, methods=['get'])
    def tipos(self, request):
        """Obtener tipos de plantillas disponibles."""
        return Response([
            {'codigo': t[0], 'nombre': t[1]}
            for t in PlantillaEmail.TIPO_CHOICES
        ])
    
    @action(detail=True, methods=['post'])
    def preview(self, request, pk=None):
        """Previsualizar plantilla con datos de prueba."""
        plantilla = self.get_object()
        variables = request.data.get('variables', {})
        
        # Reemplazar variables en el contenido
        contenido = plantilla.cuerpo_es
        asunto = plantilla.asunto_es
        
        for var, valor in variables.items():
            contenido = contenido.replace(f'{{{{{var}}}}}', str(valor))
            asunto = asunto.replace(f'{{{{{var}}}}}', str(valor))
        
        return Response({
            'asunto': asunto,
            'contenido': contenido,
            'variables_usadas': variables
        })


class TextoLegalViewSet(viewsets.ModelViewSet):
    """ViewSet para textos legales."""
    queryset = TextoLegal.objects.all()
    serializer_class = TextoLegalSerializer
    permission_classes = [IsSuperAdminOrEmpresaAdmin]
    
    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset()
        
        es_superadmin = user.roles.filter(nombre=Role.ROLE_SUPERADMIN).exists()
        if es_superadmin:
            return qs
        
        if user.empresa_id:
            return qs.filter(empresa_id__in=[user.empresa_id, None])
        
        return qs.filter(empresa_id=None)
    
    @action(detail=False, methods=['get'])
    def vigentes(self, request):
        """Obtener textos legales vigentes."""
        hoy = timezone.now().date()
        textos = self.get_queryset().filter(
            activo=True,
            fecha_vigencia__lte=hoy
        ).order_by('tipo', '-version')
        
        return Response(TextoLegalSerializer(textos, many=True).data)


class AlertaCriticaViewSet(viewsets.ModelViewSet):
    """ViewSet para alertas críticas."""
    queryset = AlertaCritica.objects.all()
    serializer_class = AlertaCriticaSerializer
    permission_classes = [IsSuperAdmin]
    
    def get_queryset(self):
        qs = super().get_queryset()
        
        estado = self.request.query_params.get('estado')
        tipo = self.request.query_params.get('tipo')
        prioridad = self.request.query_params.get('prioridad')
        
        if estado:
            qs = qs.filter(estado=estado)
        if tipo:
            qs = qs.filter(tipo=tipo)
        if prioridad:
            qs = qs.filter(prioridad=prioridad)
        
        return qs.order_by('-creado_el')
    
    @action(detail=True, methods=['post'])
    def resolver(self, request, pk=None):
        """Marcar alerta como resuelta."""
        alerta = self.get_object()
        notas = request.data.get('notas_resolucion', '')
        
        alerta.estado = 'resuelta'
        alerta.resuelta_por = request.user
        alerta.fecha_resolucion = timezone.now()
        alerta.notas_resolucion = notas
        alerta.save()
        
        logger.info(f"Alerta {alerta.id} resuelta por {request.user.email}")
        
        return Response(AlertaCriticaSerializer(alerta).data)
    
    @action(detail=False, methods=['get'])
    def resumen(self, request):
        """Obtener resumen de alertas."""
        qs = self.get_queryset()
        
        return Response({
            'total': qs.count(),
            'nuevas': qs.filter(estado='nueva').count(),
            'en_proceso': qs.filter(estado='en_proceso').count(),
            'resueltas_hoy': qs.filter(
                estado='resuelta',
                fecha_resolucion__date=timezone.now().date()
            ).count(),
            'por_tipo': list(qs.values('tipo').annotate(count=Count('id'))),
            'por_prioridad': list(qs.values('prioridad').annotate(count=Count('id'))),
        })


class ConfiguracionAlertaViewSet(viewsets.ModelViewSet):
    """ViewSet para configuración de alertas."""
    queryset = ConfiguracionAlerta.objects.all()
    serializer_class = ConfiguracionAlertaSerializer
    permission_classes = [IsSuperAdmin]


class BannerMantenimientoViewSet(viewsets.ModelViewSet):
    """ViewSet para banners de mantenimiento."""
    queryset = BannerMantenimiento.objects.all()
    serializer_class = BannerMantenimientoSerializer
    permission_classes = [IsSuperAdmin]
    
    def perform_create(self, serializer):
        serializer.save(creado_por=self.request.user)
    
    @action(detail=False, methods=['get'], permission_classes=[IsAuthenticated])
    def activos(self, request):
        """Obtener banners activos para mostrar."""
        ahora = timezone.now()
        banners = BannerMantenimiento.objects.filter(
            activo=True,
            fecha_inicio__lte=ahora,
            fecha_fin__gte=ahora
        ).order_by('-fecha_inicio')
        
        # Filtrar por empresa si aplica
        user = request.user
        if user.empresa_id:
            banners = banners.filter(empresa_id__in=[user.empresa_id, None])
        else:
            banners = banners.filter(empresa_id=None)
        
        return Response(BannerMantenimientoSerializer(banners, many=True).data)
    
    @action(detail=False, methods=['get'])
    def tipos(self, request):
        """Obtener tipos de banners disponibles."""
        return Response([
            {'codigo': t[0], 'nombre': t[1]}
            for t in BannerMantenimiento.TIPO_CHOICES
        ])


class NotificacionMasivaViewSet(viewsets.ModelViewSet):
    """ViewSet para notificaciones masivas."""
    queryset = NotificacionMasiva.objects.all()
    serializer_class = NotificacionMasivaSerializer
    permission_classes = [IsSuperAdmin]
    
    def perform_create(self, serializer):
        serializer.save(enviado_por=self.request.user)
    
    @action(detail=True, methods=['post'])
    def enviar(self, request, pk=None):
        """Enviar notificación masiva."""
        notificacion = self.get_object()
        
        if notificacion.estado not in ['pendiente']:
            return Response(
                {'error': 'La notificación ya fue enviada o está en proceso'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Aquí iría la lógica de envío real
        # Por ahora solo actualizamos el estado
        notificacion.estado = 'enviando'
        notificacion.fecha_envio = timezone.now()
        notificacion.save()
        
        # TODO: Implementar envío real con Celery o similar
        logger.info(f"Notificación masiva {notificacion.id} iniciada por {request.user.email}")
        
        return Response({
            'detail': 'Envío iniciado',
            'notificacion': NotificacionMasivaSerializer(notificacion).data
        })


class SesionActivaViewSet(viewsets.ModelViewSet):
    """ViewSet para sesiones activas."""
    queryset = SesionActiva.objects.filter(activa=True)
    serializer_class = SesionActivaSerializer
    permission_classes = [IsSuperAdmin]
    
    def get_queryset(self):
        qs = super().get_queryset()
        usuario_id = self.request.query_params.get('usuario_id')
        if usuario_id:
            qs = qs.filter(usuario_id=usuario_id)
        return qs.order_by('-ultimo_acceso')
    
    @action(detail=False, methods=['post'])
    def forzar_desconexion(self, request):
        """Forzar desconexión de sesiones por seguridad."""
        serializer = ForzarDesconexionSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        
        data = serializer.validated_data
        motivo = data['motivo']
        
        if data.get('sesion_ids'):
            sesiones = SesionActiva.objects.filter(id__in=data['sesion_ids'])
        else:
            sesiones = SesionActiva.objects.filter(usuario_id=data['usuario_id'])
        
        count = sesiones.update(
            activa=False,
            forzar_cierre=True,
            motivo_cierre=motivo
        )
        
        logger.warning(f"{count} sesiones forzadas a cerrar por {request.user.email}. Motivo: {motivo}")
        
        return Response({
            'detail': f'{count} sesiones desconectadas',
            'motivo': motivo
        })
    
    @action(detail=False, methods=['get'])
    def resumen(self, request):
        """Resumen de sesiones activas."""
        qs = self.get_queryset()
        hace_1h = timezone.now() - timedelta(hours=1)
        
        return Response({
            'total_activas': qs.count(),
            'ultimas_1h': qs.filter(ultimo_acceso__gte=hace_1h).count(),
            'por_dispositivo': list(qs.values('dispositivo').annotate(count=Count('id'))),
        })


class MetricaUsoViewSet(viewsets.ModelViewSet):
    """ViewSet para métricas de uso."""
    queryset = MetricaUso.objects.all()
    serializer_class = MetricaUsoSerializer
    permission_classes = [IsSuperAdmin]
    http_method_names = ['get']  # Solo lectura
    
    def get_queryset(self):
        qs = super().get_queryset()
        
        fecha_inicio = self.request.query_params.get('fecha_inicio')
        fecha_fin = self.request.query_params.get('fecha_fin')
        empresa_id = self.request.query_params.get('empresa_id')
        
        if fecha_inicio:
            qs = qs.filter(fecha__gte=fecha_inicio)
        if fecha_fin:
            qs = qs.filter(fecha__lte=fecha_fin)
        if empresa_id:
            qs = qs.filter(empresa_id=empresa_id)
        
        return qs.order_by('-fecha')
    
    @action(detail=False, methods=['get'])
    def dashboard(self, request):
        """Obtener datos para dashboard de métricas."""
        dias = int(request.query_params.get('dias', 30))
        fecha_inicio = timezone.now().date() - timedelta(days=dias)
        
        metricas = MetricaUso.objects.filter(
            fecha__gte=fecha_inicio
        ).order_by('fecha')
        
        # Calcular totales
        totales = metricas.aggregate(
            total_usuarios=Sum('usuarios_activos'),
            total_logins=Sum('logins'),
            total_acciones=Sum('acciones_realizadas'),
            total_errores=Sum('errores'),
        )
        
        return Response({
            'periodo': {'dias': dias, 'desde': fecha_inicio},
            'totales': totales,
            'metricas_diarias': MetricaUsoSerializer(metricas, many=True).data
        })


class ReportesGlobalesViewSet(viewsets.ViewSet):
    """ViewSet para generación de reportes globales."""
    permission_classes = [IsSuperAdmin]
    
    @action(detail=False, methods=['get'])
    def uso_sistema(self, request):
        """Reporte de uso del sistema."""
        dias = int(request.query_params.get('dias', 30))
        fecha_inicio = timezone.now() - timedelta(days=dias)
        
        logs = LogAuditoria.objects.filter(fecha__gte=fecha_inicio)
        
        return Response({
            'periodo': {'dias': dias},
            'total_acciones': logs.count(),
            'por_accion': list(logs.values('accion').annotate(count=Count('id')).order_by('-count')[:10]),
            'por_entidad': list(logs.values('entidad').annotate(count=Count('id')).order_by('-count')[:10]),
            'por_usuario': list(logs.values('usuario_id').annotate(count=Count('id')).order_by('-count')[:10]),
        })
    
    @action(detail=False, methods=['get'])
    def seguridad(self, request):
        """Reporte de seguridad."""
        dias = int(request.query_params.get('dias', 7))
        fecha_inicio = timezone.now() - timedelta(days=dias)
        
        alertas = AlertaCritica.objects.filter(creado_el__gte=fecha_inicio)
        
        return Response({
            'periodo': {'dias': dias},
            'total_alertas': alertas.count(),
            'por_tipo': list(alertas.values('tipo').annotate(count=Count('id'))),
            'por_estado': list(alertas.values('estado').annotate(count=Count('id'))),
            'resueltas': alertas.filter(estado='resuelta').count(),
            'pendientes': alertas.filter(estado__in=['nueva', 'en_proceso']).count(),
        })
