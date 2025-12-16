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
from .serializers import LogAuditoriaSerializer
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
        
        # Actualizar estado a enviando
        notificacion.estado = 'enviando'
        notificacion.save()
        
        # Enviar emails realmente
        from .email_service import EmailService
        
        try:
            resultado = EmailService.enviar_notificacion_masiva(notificacion)
            
            logger.info(f"Notificación masiva {notificacion.id} completada por {request.user.email}: {resultado}")
            
            return Response({
                'detail': 'Envío completado',
                'enviados': resultado['enviados'],
                'fallidos': resultado['fallidos'],
                'notificacion': NotificacionMasivaSerializer(notificacion).data
            })
        except Exception as e:
            notificacion.estado = 'fallida'
            notificacion.save()
            logger.error(f"Error en notificación masiva {notificacion.id}: {e}")
            return Response(
                {'error': f'Error durante el envío: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
    
    @action(detail=False, methods=['post'])
    def enviar_a_admins_rrhh(self, request):
        """Enviar notificación a todos los administradores de RRHH."""
        asunto = request.data.get('asunto')
        mensaje = request.data.get('mensaje')
        
        if not asunto or not mensaje:
            return Response(
                {'error': 'asunto y mensaje son requeridos'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Crear notificación masiva
        notificacion = NotificacionMasiva.objects.create(
            asunto=asunto,
            mensaje=mensaje,
            canal='email',
            destinatarios_tipo='admins_rrhh',
            destinatarios_filtro={},
            enviado_por=request.user
        )
        
        # Enviar
        from .email_service import EmailService
        resultado = EmailService.enviar_notificacion_masiva(notificacion)
        
        return Response({
            'detail': 'Notificación enviada a administradores de RRHH',
            'enviados': resultado['enviados'],
            'fallidos': resultado['fallidos']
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
    
    @action(detail=False, methods=['get'])
    def empleados(self, request):
        """Reporte de empleados por empresa."""
        from apps.rrhh.models import Empleado, SolicitudPermiso
        from apps.users.models import User
        
        dias = int(request.query_params.get('dias', 30))
        fecha_inicio = timezone.now() - timedelta(days=dias)
        
        return Response({
            'periodo': {'dias': dias},
            'total_empleados': Empleado.objects.count(),
            'nuevos_empleados': Empleado.objects.filter(creado_el__gte=fecha_inicio).count(),
            'solicitudes_periodo': SolicitudPermiso.objects.filter(fecha_solicitud__gte=fecha_inicio.date()).count(),
            'solicitudes_por_estado': list(
                SolicitudPermiso.objects.filter(fecha_solicitud__gte=fecha_inicio.date())
                .values('estado').annotate(count=Count('id'))
            ),
            'usuarios_activos': User.objects.filter(is_active=True).count(),
            'usuarios_bloqueados': User.objects.filter(estado='bloqueado').count(),
        })
    
    @action(detail=False, methods=['get'])
    def exportar_logs(self, request):
        """Exportar logs de auditoría en formato JSON."""
        dias = int(request.query_params.get('dias', 7))
        fecha_inicio = timezone.now() - timedelta(days=dias)
        
        logs = LogAuditoria.objects.filter(fecha__gte=fecha_inicio).order_by('-fecha')[:1000]
        
        data = []
        for log in logs:
            data.append({
                'id': str(log.id),
                'fecha': log.fecha.isoformat(),
                'usuario_id': str(log.usuario_id) if log.usuario_id else None,
                'accion': log.accion,
                'entidad': log.entidad,
                'entidad_id': log.entidad_id,
                'detalles': log.detalles,
                'ip': log.ip,
            })
        
        return Response({
            'periodo': {'dias': dias},
            'total': len(data),
            'logs': data
        })


class AuditoriaViewSet(viewsets.ReadOnlyModelViewSet):
    """
    ViewSet para auditoría - acceso para rol Auditor.
    Permite consultar todos los registros de actividad del sistema.
    """
    queryset = LogAuditoria.objects.all().order_by('-fecha')
    serializer_class = LogAuditoriaSerializer
    permission_classes = [IsAuthenticated]
    
    def get_permissions(self):
        """Permite acceso a SuperAdmin y Auditor."""
        from apps.users.permissions import IsSuperAdminOrAuditor
        return [IsSuperAdminOrAuditor()]
    
    def get_queryset(self):
        qs = super().get_queryset()
        
        # Filtros
        usuario_id = self.request.query_params.get('usuario_id')
        accion = self.request.query_params.get('accion')
        entidad = self.request.query_params.get('entidad')
        fecha_inicio = self.request.query_params.get('fecha_inicio')
        fecha_fin = self.request.query_params.get('fecha_fin')
        empresa_id = self.request.query_params.get('empresa_id')
        
        if usuario_id:
            qs = qs.filter(usuario_id=usuario_id)
        if accion:
            qs = qs.filter(accion__icontains=accion)
        if entidad:
            qs = qs.filter(entidad__icontains=entidad)
        if fecha_inicio:
            qs = qs.filter(fecha__gte=fecha_inicio)
        if fecha_fin:
            qs = qs.filter(fecha__lte=fecha_fin)
        if empresa_id:
            qs = qs.filter(empresa_id=empresa_id)
        
        return qs
    
    @action(detail=False, methods=['get'])
    def resumen(self, request):
        """Resumen de actividad del sistema."""
        dias = int(request.query_params.get('dias', 7))
        fecha_inicio = timezone.now() - timedelta(days=dias)
        
        qs = self.get_queryset().filter(fecha__gte=fecha_inicio)
        
        return Response({
            'periodo': {'dias': dias},
            'total_registros': qs.count(),
            'acciones_mas_frecuentes': list(
                qs.values('accion').annotate(count=Count('id')).order_by('-count')[:10]
            ),
            'entidades_mas_afectadas': list(
                qs.values('entidad').annotate(count=Count('id')).order_by('-count')[:10]
            ),
            'usuarios_mas_activos': list(
                qs.values('usuario_id').annotate(count=Count('id')).order_by('-count')[:10]
            ),
            'actividad_por_dia': list(
                qs.extra({'dia': "date(fecha)"})
                .values('dia').annotate(count=Count('id')).order_by('dia')
            ),
        })
    
    @action(detail=False, methods=['get'])
    def intentos_login(self, request):
        """Ver intentos de login (exitosos y fallidos)."""
        from apps.users.models_extended import IntentoLogin
        
        dias = int(request.query_params.get('dias', 7))
        fecha_inicio = timezone.now() - timedelta(days=dias)
        
        intentos = IntentoLogin.objects.filter(fecha__gte=fecha_inicio).order_by('-fecha')
        
        # Agrupar por estado
        exitosos = intentos.filter(exitoso=True).count()
        fallidos = intentos.filter(exitoso=False).count()
        
        # Top IPs con más fallos
        ips_sospechosas = list(
            intentos.filter(exitoso=False)
            .values('ip').annotate(count=Count('id'))
            .order_by('-count')[:10]
        )
        
        return Response({
            'periodo': {'dias': dias},
            'total_intentos': intentos.count(),
            'exitosos': exitosos,
            'fallidos': fallidos,
            'tasa_fallo': round(fallidos / max(intentos.count(), 1) * 100, 2),
            'ips_sospechosas': ips_sospechosas,
            'ultimos_intentos': [
                {
                    'email': i.email,
                    'exitoso': i.exitoso,
                    'ip': i.ip,
                    'fecha': i.fecha.isoformat(),
                    'razon_fallo': i.razon_fallo
                }
                for i in intentos[:50]
            ]
        })
    
    @action(detail=False, methods=['get'])
    def alertas_seguridad(self, request):
        """Ver alertas de seguridad para auditoría."""
        dias = int(request.query_params.get('dias', 30))
        fecha_inicio = timezone.now() - timedelta(days=dias)
        
        alertas = AlertaCritica.objects.filter(creado_el__gte=fecha_inicio).order_by('-creado_el')
        
        return Response({
            'periodo': {'dias': dias},
            'total_alertas': alertas.count(),
            'por_tipo': list(alertas.values('tipo').annotate(count=Count('id'))),
            'por_estado': list(alertas.values('estado').annotate(count=Count('id'))),
            'por_prioridad': list(alertas.values('prioridad').annotate(count=Count('id'))),
            'alertas': AlertaCriticaSerializer(alertas[:100], many=True).data
        })
    
    @action(detail=False, methods=['get'])
    def sesiones(self, request):
        """Ver información de sesiones para auditoría."""
        sesiones = SesionActiva.objects.all().order_by('-ultimo_acceso')
        
        activas = sesiones.filter(activa=True).count()
        forzadas_cerrar = sesiones.filter(forzar_cierre=True).count()
        
        return Response({
            'total_sesiones': sesiones.count(),
            'activas': activas,
            'cerradas_forzosamente': forzadas_cerrar,
            'por_dispositivo': list(
                sesiones.values('dispositivo').annotate(count=Count('id'))
            ),
            'sesiones_activas': SesionActivaSerializer(
                sesiones.filter(activa=True)[:50], many=True
            ).data
        })
