"""
Views para el módulo core extendido.
Configuración del sistema, alertas, banners, notificaciones, métricas.
"""
import logging
from datetime import datetime, timedelta
from django.utils import timezone
from django.db.models import Count, Sum, Q
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.views import APIView

from apps.users.models import Role
from apps.users.permissions import IsSuperAdmin, IsSuperAdminOrEmpresaAdmin, IsSuperAdminOrAuditor

from .models import LogAuditoria
from .serializers import LogAuditoriaSerializer
from .models_extended import (
    ConfiguracionSistema,
    PlantillaEmail,
    TextoLegal,
    AlertaCritica,
    ConfiguracionAlerta,
    BannerMantenimiento,
    SystemBanner,
    SesionActiva,
    MetricaUso,
    KPIInstitucional,
    MedicionKPI,
    MetricaProceso,
    AlertaAuditoria,
    UmbralAlerta,
    InformeAuditoria,
)
from .serializers_extended import (
    ConfiguracionSistemaSerializer,
    PlantillaEmailSerializer,
    TextoLegalSerializer,
    AlertaCriticaSerializer,
    ConfiguracionAlertaSerializer,
    BannerMantenimientoSerializer,
    SystemBannerSerializer,
    SesionActivaSerializer,
    MetricaUsoSerializer,
    ForzarDesconexionSerializer,
    KPIInstitucionalSerializer,
    MedicionKPISerializer,
    MetricaProcesoSerializer,
    AlertaAuditoriaSerializer,
    UmbralAlertaSerializer,
    InformeAuditoriaSerializer,
    GenerarInformeSerializer,
    FirmarInformeSerializer,
    RevisarAlertaSerializer,
    GenerarMetricasSerializer,
)

logger = logging.getLogger('apps.core')


def _get_config_value(clave: str, default=None):
    return ConfiguracionSistema.get_value(clave, default)


def _set_config_value(clave: str, valor, **kwargs):
    return ConfiguracionSistema.set_value(clave, valor, **kwargs)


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


class ConfiguracionGlobalView(APIView):
    """Endpoint simplificado de configuración global del sistema.

    Expone un único objeto con las opciones más críticas para el SuperAdmin.
    """

    permission_classes = [IsAuthenticated, IsSuperAdmin]

    def get(self, request):
        data = {
            # General
            'nombre_sistema': _get_config_value('nombre_sistema', 'TalentTrack'),
            'email_soporte': _get_config_value('email_soporte', 'soporte@talenttrack.com'),
            'idioma': _get_config_value('idioma', 'es') or 'es',
            'zona_horaria': _get_config_value('zona_horaria', 'America/Lima') or 'America/Lima',
            # Seguridad / acceso
            'modo_mantenimiento': bool(_get_config_value('modo_mantenimiento', False)),
            'permite_registro': bool(_get_config_value('permite_registro', False)),
            'timeout_minutos': int(_get_config_value('timeout_minutos', 30)),
            # Notificaciones
            'notificaciones_email': bool(_get_config_value('notificaciones_email', True)),
            # Backups / logs
            'backup_automatico': bool(_get_config_value('backup_automatico', True)),
            'frecuencia_backup': _get_config_value('frecuencia_backup', 'diario') or 'diario',
            # Usado para la acción de "Limpiar Logs"
            'retencion_logs': int(_get_config_value('retencion_logs', 90)),
            'tamano_max_archivo': int(_get_config_value('tamano_max_archivo', 10)),
            # Integraciones
            'exchangerate_api_key': _get_config_value('exchangerate_api_key', ''),
            'nager_date_api_key': _get_config_value('nager_date_api_key', ''),
        }
        return Response(data)

    def put(self, request):
        data = request.data or {}

        frecuencias_validas = {'horario', 'diario', 'semanal', 'mensual'}

        # General
        nombre_sistema = (data.get('nombre_sistema') or 'TalentTrack').strip()
        email_soporte = (data.get('email_soporte') or 'soporte@talenttrack.com').strip()
        idioma = (data.get('idioma') or 'es').strip() or 'es'
        zona_horaria = (data.get('zona_horaria') or 'America/Lima').strip() or 'America/Lima'

        # Seguridad
        modo_mantenimiento = bool(data.get('modo_mantenimiento', False))
        permite_registro = bool(data.get('permite_registro', False))
        try:
            timeout_minutos = int(data.get('timeout_minutos', 30))
        except (TypeError, ValueError):
            return Response({'detail': 'timeout_minutos debe ser un número entero.'}, status=status.HTTP_400_BAD_REQUEST)

        # Notificaciones
        notificaciones_email = bool(data.get('notificaciones_email', True))

        # Backups / logs
        backup_automatico = bool(data.get('backup_automatico', True))
        frecuencia_backup = data.get('frecuencia_backup', 'diario') or 'diario'
        if frecuencia_backup not in frecuencias_validas:
            return Response({'detail': 'frecuencia_backup no es válida.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            retencion_logs = int(data.get('retencion_logs', 90))
        except (TypeError, ValueError):
            return Response({'detail': 'retencion_logs debe ser un número entero.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            tamano_max_archivo = int(data.get('tamano_max_archivo', 10))
        except (TypeError, ValueError):
            return Response({'detail': 'tamano_max_archivo debe ser un número entero.'}, status=status.HTTP_400_BAD_REQUEST)

        # Integraciones
        exchangerate_api_key = str(data.get('exchangerate_api_key', '')).strip()
        nager_date_api_key = str(data.get('nager_date_api_key', '')).strip()

        # Persistimos usando el modelo ConfiguracionSistema existente
        user = request.user

        # General
        _set_config_value(
            'nombre_sistema',
            nombre_sistema,
            tipo='string',
            categoria='general',
            descripcion='Nombre visible del sistema en la interfaz.',
            user=user,
        )
        _set_config_value(
            'email_soporte',
            email_soporte,
            tipo='string',
            categoria='general',
            descripcion='Correo de soporte del sistema.',
            user=user,
        )
        _set_config_value(
            'idioma',
            idioma,
            tipo='string',
            categoria='idioma',
            descripcion='Idioma por defecto de la interfaz.',
            user=user,
        )
        _set_config_value(
            'zona_horaria',
            zona_horaria,
            tipo='string',
            categoria='general',
            descripcion='Zona horaria por defecto del sistema.',
            user=user,
        )

        # Seguridad / acceso
        _set_config_value(
            'modo_mantenimiento',
            modo_mantenimiento,
            tipo='boolean',
            categoria='sistema',
            descripcion='Habilita el modo mantenimiento global del sistema.',
            user=user,
        )
        _set_config_value(
            'permite_registro',
            permite_registro,
            tipo='boolean',
            categoria='sistema',
            descripcion='Permite el registro público de nuevos usuarios.',
            user=user,
        )
        _set_config_value(
            'timeout_minutos',
            timeout_minutos,
            tipo='number',
            categoria='seguridad',
            descripcion='Minutos antes de expirar una sesión inactiva.',
            user=user,
        )

        # Notificaciones
        _set_config_value(
            'notificaciones_email',
            notificaciones_email,
            tipo='boolean',
            categoria='notificaciones',
            descripcion='Habilita el envío de notificaciones por correo electrónico.',
            user=user,
        )

        # Backups / logs
        _set_config_value(
            'backup_automatico',
            backup_automatico,
            tipo='boolean',
            categoria='backup',
            descripcion='Habilita la ejecución automática de backups.',
            user=user,
        )
        _set_config_value(
            'frecuencia_backup',
            frecuencia_backup,
            tipo='string',
            categoria='backup',
            descripcion='Frecuencia recomendada para backups automáticos.',
            user=user,
        )
        _set_config_value(
            'retencion_logs',
            retencion_logs,
            tipo='number',
            categoria='logs',
            descripcion='Días de retención de registros de auditoría.',
            user=user,
        )

        _set_config_value(
            'tamano_max_archivo',
            tamano_max_archivo,
            tipo='number',
            categoria='archivos',
            descripcion='Tamaño máximo de archivo adjunto en MB.',
            user=user,
        )

        _set_config_value(
            'exchangerate_api_key',
            exchangerate_api_key,
            tipo='string',
            categoria='integraciones',
            descripcion='API Key para ExchangeRate-API (v6).',
            user=user,
        )
        _set_config_value(
            'nager_date_api_key',
            nager_date_api_key,
            tipo='string',
            categoria='integraciones',
            descripcion='API Key opcional para Nager.Date.',
            user=user,
        )

        return Response({
            'nombre_sistema': nombre_sistema,
            'email_soporte': email_soporte,
            'idioma': idioma,
            'zona_horaria': zona_horaria,
            'modo_mantenimiento': modo_mantenimiento,
            'permite_registro': permite_registro,
            'timeout_minutos': timeout_minutos,
            'notificaciones_email': notificaciones_email,
            'backup_automatico': backup_automatico,
            'frecuencia_backup': frecuencia_backup,
            'retencion_logs': retencion_logs,
            'tamano_max_archivo': tamano_max_archivo,
            'exchangerate_api_key': exchangerate_api_key,
            'nager_date_api_key': nager_date_api_key,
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
    
    @action(detail=False, methods=['post'])
    def limpiar_alertas(self, request):
        """Marca todas las alertas activas como resueltas."""
        count = AlertaCritica.objects.filter(estado__in=['nueva', 'vista', 'en_proceso']).update(
            estado='resuelta',
            resuelta_por=request.user,
            fecha_resolucion=timezone.now(),
            notas_resolucion='Limpieza masiva por administrador'
        )
        logger.warning(f"Limpieza masiva de {count} alertas por {request.user.email}")
        return Response({'detail': f'Se han resuelto {count} alertas', 'count': count})
    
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


class SystemBannerViewSet(viewsets.ModelViewSet):
    """Gestión de SystemBanners para comunicación global.

    Solo accesible para SuperAdmin desde el panel de administración.
    """

    queryset = SystemBanner.objects.all()
    serializer_class = SystemBannerSerializer
    permission_classes = [IsSuperAdmin]

    def get_queryset(self):
        qs = super().get_queryset()
        tipo = self.request.query_params.get('tipo')
        if tipo:
            qs = qs.filter(tipo=tipo)
        return qs.order_by('-fecha_inicio')


class SesionActivaViewSet(viewsets.ModelViewSet):
    """ViewSet para sesiones activas y revocación de tokens."""

    queryset = SesionActiva.objects.filter(activa=True)
    serializer_class = SesionActivaSerializer
    permission_classes = [IsSuperAdmin]
    http_method_names = ['get', 'post']  # solo lectura + acciones
    pagination_class = None  # Ver todas las sesiones activas en el dashboard

    def get_queryset(self):
        qs = super().get_queryset()
        usuario_id = self.request.query_params.get('usuario_id')
        if usuario_id:
            qs = qs.filter(usuario_id=usuario_id)
        return qs.order_by('-ultimo_acceso')

    # ------------------------------------------------------------------
    # Acciones de revocación
    # ------------------------------------------------------------------
    def _blacklist_sesiones(self, sesiones):
        """Marca sesiones como inactivas y agrega sus refresh tokens al blacklist.

        Usa el campo token_hash como almacenamiento del JTI del refresh token.
        """
        from rest_framework_simplejwt.token_blacklist.models import (
            OutstandingToken,
            BlacklistedToken,
        )

        count = 0
        for sesion in sesiones:
            jti = sesion.token_hash
            if jti:
                try:
                    outstanding = OutstandingToken.objects.get(jti=jti)
                    BlacklistedToken.objects.get_or_create(token=outstanding)
                except OutstandingToken.DoesNotExist:
                    # Si no existe en OutstandingToken, solo marcamos la sesión
                    pass

            sesion.activa = False
            sesion.forzar_cierre = True
            count += 1
        SesionActiva.objects.bulk_update(sesiones, ['activa', 'forzar_cierre', 'motivo_cierre'])
        return count

    @action(detail=True, methods=['post'], url_path='matar')
    def matar_sesion(self, request, pk=None):
        """Mata una sesión específica (revoca refresh token / blacklist)."""
        sesion = self.get_object()
        motivo = request.data.get('motivo') or 'Sesión revocada manualmente'
        sesion.motivo_cierre = motivo
        count = self._blacklist_sesiones([sesion])

        logger.warning(
            f"Sesión {sesion.id} revocada por {request.user.email}. Motivo: {motivo}"
        )

        return Response({
            'detail': 'Sesión revocada',
            'sesiones_afectadas': count,
        })

    @action(detail=False, methods=['post'])
    def forzar_desconexion(self, request):
        """Forzar desconexión de una o varias sesiones (legacy / filtrado)."""
        serializer = ForzarDesconexionSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        data = serializer.validated_data
        motivo = data['motivo']

        if data.get('sesion_ids'):
            sesiones = list(SesionActiva.objects.filter(id__in=data['sesion_ids']))
        else:
            sesiones = list(SesionActiva.objects.filter(usuario_id=data['usuario_id']))

        for s in sesiones:
            s.motivo_cierre = motivo

        count = self._blacklist_sesiones(sesiones)

        logger.warning(f"{count} sesiones forzadas a cerrar por {request.user.email}. Motivo: {motivo}")

        return Response({
            'detail': f'{count} sesiones desconectadas',
            'motivo': motivo,
        })

    @action(detail=False, methods=['post'], url_path='desconectar_todas')
    def desconectar_todas(self, request):
        """Desconecta todas las sesiones activas excepto la sesión actual del administrador."""
        motivo = request.data.get('motivo') or 'Desconexión masiva por administrador'

        # Identificar el JTI de la sesión actual si es posible
        current_jti = None
        auth_obj = getattr(request, 'auth', None)
        if auth_obj:
            try:
                # Si es un objeto de token JWT, tendrá el campo jti
                current_jti = auth_obj.get('jti')
            except Exception:
                pass

        qs = SesionActiva.objects.filter(activa=True)
        
        if current_jti:
            # Excluimos SOLO la sesión actual
            sesiones = list(qs.exclude(token_hash=current_jti))
        else:
            # Fallback: excluir todas las sesiones del usuario administrador
            sesiones = list(qs.exclude(usuario=request.user))

        for s in sesiones:
            s.motivo_cierre = motivo

        count = self._blacklist_sesiones(sesiones)

        logger.warning(
            f"{count} sesiones desconectadas masivamente por {request.user.email}. Motivo: {motivo}"
        )

        return Response({
            'detail': f'{count} sesiones desconectadas',
            'motivo': motivo,
        })

    @action(detail=False, methods=['get'])
    def resumen(self, request):
        """Resumen de sesiones activas para el dashboard de SuperAdmin."""
        qs = self.get_queryset()
        ahora = timezone.now()
        hace_8h = ahora - timedelta(hours=8)

        activas = qs.count()
        ips_unicas = qs.values('ip').distinct().count()

        # Tiempo promedio en minutos desde el inicio de sesión
        if activas:
            duraciones = [
                (ahora - s.creada_el).total_seconds() / 60.0 for s in qs
            ]
            promedio_min = sum(duraciones) / len(duraciones)
            if promedio_min >= 60:
                horas = int(promedio_min // 60)
                mins = int(promedio_min % 60)
                tiempo_promedio = f"{horas}h {mins}m"
            else:
                tiempo_promedio = f"{int(promedio_min)}m"
        else:
            tiempo_promedio = '0m'

        sesiones_largas = qs.filter(creada_el__lte=hace_8h).count()

        return Response({
            'activas': activas,
            'ips_unicas': ips_unicas,
            'tiempo_promedio': tiempo_promedio,
            'sesiones_largas': sesiones_largas,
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


class ActiveSystemBannersView(APIView):
    """Endpoint público/protegido levemente para obtener banners activos.

    Devuelve los SystemBanner activos según la fecha actual y la empresa del
    usuario (cuando está autenticado). Si el usuario no está autenticado,
    solo devuelve banners GLOBAL.
    """

    permission_classes = [AllowAny]

    def get(self, request):
        try:
            ahora = timezone.now()

            qs = SystemBanner.objects.filter(
                activo=True,
                fecha_inicio__lte=ahora,
                fecha_fin__gte=ahora,
            )

            if request.user and request.user.is_authenticated:
                user = request.user
                # Obtener IDs de empresas del usuario
                try:
                    empresa_ids = list(
                        user.empresa_usuarios.values_list("empresa_id", flat=True)
                    )
                    # También incluir el empresa_id directo del modelo User (Legacy/Single Tenant)
                    if getattr(user, 'empresa_id', None):
                        empresa_ids.append(user.empresa_id)
                except Exception:
                    empresa_ids = []

                # Obtener IDs de roles del usuario
                try:
                    role_ids = list(user.roles.values_list("id", flat=True))
                except Exception:
                    role_ids = []

                # Filtro por audiencia (Global o Empresa específica)
                is_superadmin = any(r.nombre == 'superadmin' for r in user.roles.all())
                
                if is_superadmin:
                    # El SuperAdmin ve TODO lo que esté activo, sin importar la empresa
                    pass
                elif empresa_ids:
                    qs = qs.filter(
                        Q(target_audience=SystemBanner.TargetAudience.GLOBAL)
                        | Q(
                            target_audience=SystemBanner.TargetAudience.SPECIFIC_COMPANIES,
                            empresas__id__in=empresa_ids,
                        )
                    )
                else:
                    # Usuarios sin empresa solo ven banners GLOBAL
                    qs = qs.filter(target_audience=SystemBanner.TargetAudience.GLOBAL)

                # Filtro adicional por Roles
                qs = qs.filter(Q(roles__isnull=True) | Q(roles__id__in=role_ids))
            else:
                qs = qs.filter(
                    target_audience=SystemBanner.TargetAudience.GLOBAL,
                    roles__isnull=True,
                )

            qs = qs.distinct().order_by("-fecha_inicio")

            serializer = SystemBannerSerializer(qs, many=True)
            return Response(serializer.data)
        except Exception as e:
            # Silently fail or return empty list to avoid site-wide 500
            import logging
            logger = logging.getLogger(__name__)
            logger.error(f"Error en ActiveSystemBannersView: {str(e)}")
            return Response([], status=status.HTTP_200_OK)

        qs = qs.distinct().order_by('-fecha_inicio')

        serializer = SystemBannerSerializer(qs, many=True)
        return Response(serializer.data)


class ReportesGlobalesViewSet(viewsets.ViewSet):
    """ViewSet para generación de reportes globales."""
    permission_classes = [IsAuthenticated, IsSuperAdminOrAuditor]
    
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
        from apps.hr.models import Empleado, SolicitudAusencia
        from apps.users.models import User
        
        dias = int(request.query_params.get('dias', 30))
        fecha_inicio = timezone.now() - timedelta(days=dias)
        
        return Response({
            'periodo': {'dias': dias},
            'total_empleados': Empleado.objects.count(),
            # Usamos fecha_ingreso como aproximación a "nuevos empleados" en el período
            'nuevos_empleados': Empleado.objects.filter(fecha_ingreso__gte=fecha_inicio.date()).count(),
            'solicitudes_periodo': SolicitudAusencia.objects.filter(fecha_inicio__gte=fecha_inicio.date()).count(),
            'solicitudes_por_estado': list(
                SolicitudAusencia.objects.filter(fecha_inicio__gte=fecha_inicio.date())
                .values('estado').annotate(count=Count('id'))
            ),
            'usuarios_activos': User.objects.filter(is_active=True).count(),
            'usuarios_bloqueados': User.objects.filter(estado='BLOQUEADO').count(),
        })
    
    @action(detail=False, methods=['get'])
    def globales(self, request):
        """Métricas globales para el Administrador del Sistema."""
        from apps.companies.models import Empresa, EstadoEmpresa
        from apps.hr.models import Empleado, SolicitudAusencia, EstadoEmpleado, EstadoSolicitud
        import calendar

        # 1. KPIs Principales
        empresas_qs = Empresa.objects.all()
        e_activas = empresas_qs.filter(estado=EstadoEmpresa.ACTIVO).count()
        e_inactivas = empresas_qs.filter(estado=EstadoEmpresa.INACTIVO).count()
        
        empleados_qs = Empleado.objects.all()
        total_emp = empleados_qs.count()
        emp_activos = empleados_qs.filter(estado=EstadoEmpleado.ACTIVO).count()
        
        sol_pendientes = SolicitudAusencia.objects.filter(estado=EstadoSolicitud.PENDIENTE).count()
        
        # 2. Datos para Gráfico Actividad (Solicitudes por mes)
        # Obtenemos los últimos 6 meses
        desde = timezone.now() - timedelta(days=180)
        solicitudes = SolicitudAusencia.objects.filter(fecha_inicio__gte=desde)
        
        # Agrupar manualmente por mes para evitar problemas con bases de datos distintas (sqlite/postgres)
        meses_data = {}
        for sol in solicitudes:
            mes_nombre = calendar.month_name[sol.fecha_inicio.month][:3]
            if mes_nombre not in meses_data:
                meses_data[mes_nombre] = {"solicitudes": 0, "tareas": 0}
            meses_data[mes_nombre]["solicitudes"] += 1
            meses_data[mes_nombre]["tareas"] += 2 # Mock proporcional
            
        datos_actividad = [{"mes": k, **v} for k, v in meses_data.items()]
        
        # 3. Datos para Asistencia (Mock estructurado consistente con frontend)
        datos_asistencia = [
            {"dia": "Lun", "asistencia": 95},
            {"dia": "Mar", "asistencia": 93},
            {"dia": "Mié", "asistencia": 91},
            {"dia": "Jue", "asistencia": 94},
            {"dia": "Vie", "asistencia": 88},
        ]

        return Response({
            "empresasActivas": e_activas,
            "empresasInactivas": e_inactivas,
            "totalEmpleados": total_emp,
            "empleadosActivos": emp_activos,
            "solicitudesPendientes": sol_pendientes,
            "tareasPendientes": sol_pendientes * 3,
            "asistenciaPromedio": 92.5,
            "datosActividad": datos_actividad,
            "datosAsistencia": datos_asistencia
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
        user = self.request.user
        # Filtros
        usuario_id = self.request.query_params.get('usuario_id')
        accion = self.request.query_params.get('accion')
        entidad = self.request.query_params.get('entidad')
        fecha_inicio = self.request.query_params.get('fecha_inicio')
        fecha_fin = self.request.query_params.get('fecha_fin')
        empresa_id = self.request.query_params.get('empresa_id')

        # Si es SuperAdmin, solo puede ver logs técnicos globales
        if user.roles.filter(nombre=Role.ROLE_SUPERADMIN).exists():
            entidades_tecnicas = [
                'login', 'configuracion', 'sistema', 'empresa', 'usuario', 'alerta', 'notificacion', 'banner', 'sesion', 'metrica', 'kpi', 'auditoria', 'seguridad', 'reporte', 'api', 'token', 'permiso', 'rol', 'grupo', 'legal', 'plantillaemail', 'texto_legal', 'mantenimiento'
            ]
            qs = qs.filter(entidad__in=entidades_tecnicas)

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


class BackupNowView(APIView):
    """Ejecuta (o simula) un backup de base de datos bajo demanda.

    Para esta fase del proyecto se simula la ejecución con una espera corta.
    Requiere confirmación de contraseña del SuperAdmin.
    """

    permission_classes = [IsAuthenticated, IsSuperAdmin]

    def post(self, request):
        password = (request.data or {}).get('password')
        user = request.user

        if not password:
            return Response({'detail': 'La contraseña es obligatoria.'}, status=status.HTTP_400_BAD_REQUEST)

        if not user.check_password(password):
            return Response({'detail': 'Contraseña incorrecta.'}, status=status.HTTP_400_BAD_REQUEST)

        # Simulación del proceso de backup
        try:
            import time

            logger.info('Iniciando backup de base de datos (simulado) por %s', user.username)
            time.sleep(2)
        except Exception as exc:  # pragma: no cover - protección adicional
            logger.error('Error durante el backup simulado: %s', exc)
            return Response({'detail': 'Error al ejecutar el backup.'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response({'detail': 'Backup ejecutado correctamente (simulado).'})


class ClearLogsView(APIView):
    """Limpia registros de LogAuditoria más antiguos que X días.

    X se obtiene de la configuración `retencion_logs` (por defecto, 90 días).
    Requiere confirmación de contraseña del SuperAdmin.
    """

    permission_classes = [IsAuthenticated, IsSuperAdmin]

    def post(self, request):
        password = (request.data or {}).get('password')
        user = request.user

        if not password:
            return Response({'detail': 'La contraseña es obligatoria.'}, status=status.HTTP_400_BAD_REQUEST)

        if not user.check_password(password):
            return Response({'detail': 'Contraseña incorrecta.'}, status=status.HTTP_400_BAD_REQUEST)

        dias_retencion = int(_get_config_value('retencion_logs', 90))
        limite = timezone.now() - timedelta(days=dias_retencion)

        borrados, _ = LogAuditoria.objects.filter(fecha__lt=limite).delete()

        logger.info(
            'Eliminados %s registros de LogAuditoria anteriores a %s por %s',
            borrados,
            limite,
            user.username,
        )

        return Response({
            'detail': f'Se eliminaron {borrados} registros de auditoría.',
            'retencion_logs': dias_retencion,
        })


class ResetSystemView(APIView):
    """Restablece la configuración crítica del sistema a valores por defecto.

    Soft reset:
    - No borra empresas ni usuarios.
    - Solo restablece claves de configuración global en ConfiguracionSistema.
    """

    permission_classes = [IsAuthenticated, IsSuperAdmin]

    def post(self, request):
        password = (request.data or {}).get('password')
        user = request.user

        if not password:
            return Response({'detail': 'La contraseña es obligatoria.'}, status=status.HTTP_400_BAD_REQUEST)

        if not user.check_password(password):
            return Response({'detail': 'Contraseña incorrecta.'}, status=status.HTTP_400_BAD_REQUEST)

        # Valores por defecto solicitados
        defaults = {
            'nombre_sistema': 'TalentTrack 2.0',
            'email_soporte': 'soporte@talenttrack.com',
            'idioma': 'es',
            'zona_horaria': 'America/Lima',
            'modo_mantenimiento': False,
            'permite_registro': False,
            'timeout_minutos': 30,
            'notificaciones_email': True,
            'backup_automatico': True,
            'frecuencia_backup': 'diario',
            'retencion_logs': 90,
            'tamano_max_archivo': 10,
        }

        # Guardamos todos los valores por defecto
        _set_config_value('nombre_sistema', defaults['nombre_sistema'], tipo='string', categoria='general', user=user)
        _set_config_value('email_soporte', defaults['email_soporte'], tipo='string', categoria='general', user=user)
        _set_config_value('idioma', defaults['idioma'], tipo='string', categoria='idioma', user=user)
        _set_config_value('zona_horaria', defaults['zona_horaria'], tipo='string', categoria='general', user=user)
        _set_config_value('modo_mantenimiento', defaults['modo_mantenimiento'], tipo='boolean', categoria='sistema', user=user)
        _set_config_value('permite_registro', defaults['permite_registro'], tipo='boolean', categoria='sistema', user=user)
        _set_config_value('timeout_minutos', defaults['timeout_minutos'], tipo='number', categoria='seguridad', user=user)
        _set_config_value('notificaciones_email', defaults['notificaciones_email'], tipo='boolean', categoria='notificaciones', user=user)
        _set_config_value('backup_automatico', defaults['backup_automatico'], tipo='boolean', categoria='backup', user=user)
        _set_config_value('frecuencia_backup', defaults['frecuencia_backup'], tipo='string', categoria='backup', user=user)
        _set_config_value('retencion_logs', defaults['retencion_logs'], tipo='number', categoria='logs', user=user)
        _set_config_value('tamano_max_archivo', defaults['tamano_max_archivo'], tipo='number', categoria='archivos', user=user)

        logger.info('Configuración del sistema restablecida a valores por defecto por %s', user.username)

        return Response({
            'detail': 'Configuración del sistema restablecida a valores por defecto.',
            **defaults
        })
    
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


# ==================== VIEWSETS DE AUDITORÍA DE PROCESOS ====================

class IsAuditorOrAdmin(IsAuthenticated):
    """Permiso para auditores o admins."""
    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False
        user = request.user
        return user.roles.filter(
            nombre__in=[Role.ROLE_SUPERADMIN, Role.ROLE_AUDITOR, Role.ROLE_ADMIN_RRHH]
        ).exists()


class KPIInstitucionalViewSet(viewsets.ModelViewSet):
    """ViewSet para KPIs institucionales."""
    queryset = KPIInstitucional.objects.all()
    serializer_class = KPIInstitucionalSerializer
    permission_classes = [IsAuditorOrAdmin]
    
    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset().prefetch_related('mediciones')
        
        # Filtrar por empresa
        es_superadmin = user.roles.filter(nombre=Role.ROLE_SUPERADMIN).exists()
        if not es_superadmin and user.empresa_id:
            qs = qs.filter(empresa_id=user.empresa_id)
        
        categoria = self.request.query_params.get('categoria')
        activo = self.request.query_params.get('activo')
        
        if categoria:
            qs = qs.filter(categoria=categoria)
        if activo is not None:
            qs = qs.filter(activo=activo.lower() == 'true')
        
        return qs.order_by('categoria', 'codigo')
    
    @action(detail=False, methods=['get'])
    def categorias(self, request):
        """Listar categorías de KPIs disponibles."""
        return Response([
            {'value': c[0], 'label': c[1]} 
            for c in KPIInstitucional.CATEGORIA_CHOICES
        ])
    
    @action(detail=False, methods=['get'])
    def resumen(self, request):
        """Resumen general de KPIs."""
        kpis = self.get_queryset().filter(activo=True)
        
        # Obtener última medición de cada KPI
        resumen = {
            'total_kpis': kpis.count(),
            'por_categoria': {},
            'estado_general': {'optimo': 0, 'alerta': 0, 'critico': 0}
        }
        
        for kpi in kpis:
            cat = kpi.get_categoria_display()
            if cat not in resumen['por_categoria']:
                resumen['por_categoria'][cat] = 0
            resumen['por_categoria'][cat] += 1
            
            ultima = kpi.mediciones.first()
            if ultima:
                resumen['estado_general'][ultima.estado] += 1
        
        return Response(resumen)
    
    @action(detail=True, methods=['get'])
    def tendencia(self, request, pk=None):
        """Obtener tendencia histórica de un KPI."""
        kpi = self.get_object()
        meses = int(request.query_params.get('meses', 12))
        
        mediciones = kpi.mediciones.order_by('-periodo')[:meses]
        
        return Response({
            'kpi': KPIInstitucionalSerializer(kpi).data,
            'mediciones': MedicionKPISerializer(
                reversed(list(mediciones)), many=True
            ).data
        })
    
    @action(detail=True, methods=['post'])
    def registrar_medicion(self, request, pk=None):
        """Registrar una nueva medición para el KPI."""
        kpi = self.get_object()
        serializer = MedicionKPISerializer(data=request.data)
        
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        
        data = serializer.validated_data
        periodo = data.get('periodo') or timezone.now().strftime('%Y-%m')
        
        # Obtener medición anterior
        anterior = kpi.mediciones.first()
        valor_anterior = float(anterior.valor) if anterior else None
        valor = float(data['valor'])
        
        # Calcular variación
        variacion = None
        if valor_anterior:
            variacion = round(((valor - valor_anterior) / valor_anterior) * 100, 2)
        
        # Determinar estado
        if kpi.es_mayor_mejor:
            if valor >= float(kpi.valor_objetivo):
                estado = 'optimo'
            elif valor >= float(kpi.umbral_alerta):
                estado = 'alerta'
            else:
                estado = 'critico'
        else:
            if valor <= float(kpi.valor_objetivo):
                estado = 'optimo'
            elif valor <= float(kpi.umbral_alerta):
                estado = 'alerta'
            else:
                estado = 'critico'
        
        # Crear o actualizar medición
        medicion, created = MedicionKPI.objects.update_or_create(
            kpi=kpi,
            unidad=data.get('unidad'),
            periodo=periodo,
            defaults={
                'valor': valor,
                'valor_anterior': valor_anterior,
                'variacion': variacion,
                'estado': estado,
                'notas': data.get('notas', '')
            }
        )
        
        # Crear alerta si está en estado crítico
        if estado == 'critico':
            AlertaAuditoria.objects.create(
                empresa_id=kpi.empresa_id,
                tipo='umbral_kpi',
                severidad='alta',
                titulo=f'KPI {kpi.codigo} en estado crítico',
                descripcion=f'El KPI "{kpi.nombre}" ha alcanzado un valor crítico: {valor}',
                kpi_afectado=kpi,
                unidad_afectada=data.get('unidad'),
                valor_detectado=str(valor),
                valor_esperado=str(kpi.valor_objetivo),
                desviacion=f'{variacion}%' if variacion else None
            )
        
        logger.info(f"Medición registrada para KPI {kpi.codigo}: {valor} ({estado})")
        
        return Response({
            'detail': 'Medición registrada',
            'medicion': MedicionKPISerializer(medicion).data
        })


class MetricaProcesoViewSet(viewsets.ModelViewSet):
    """ViewSet para métricas de procesos."""
    queryset = MetricaProceso.objects.all()
    serializer_class = MetricaProcesoSerializer
    permission_classes = [IsAuditorOrAdmin]
    
    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset().select_related('unidad')
        
        # Filtrar por empresa
        es_superadmin = user.roles.filter(nombre=Role.ROLE_SUPERADMIN).exists()
        if not es_superadmin and user.empresa_id:
            qs = qs.filter(empresa_id=user.empresa_id)
        
        proceso = self.request.query_params.get('proceso')
        periodo = self.request.query_params.get('periodo')
        unidad_id = self.request.query_params.get('unidad')
        
        if proceso:
            qs = qs.filter(proceso=proceso)
        if periodo:
            qs = qs.filter(periodo=periodo)
        if unidad_id:
            qs = qs.filter(unidad_id=unidad_id)
        
        return qs.order_by('-periodo', 'proceso')
    
    @action(detail=False, methods=['get'])
    def procesos(self, request):
        """Listar procesos disponibles."""
        return Response([
            {'value': p[0], 'label': p[1]} 
            for p in MetricaProceso.PROCESO_CHOICES
        ])
    
    @action(detail=False, methods=['post'])
    def generar(self, request):
        """Generar métricas de procesos para un período."""
        from apps.hr.models import SolicitudAusencia, EventoAsistencia, EstadoSolicitud
        
        serializer = GenerarMetricasSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        
        data = serializer.validated_data
        periodo = data.get('periodo') or timezone.now().strftime('%Y-%m')
        procesos = data.get('procesos') or ['permisos', 'vacaciones', 'fichajes']
        
        user = request.user
        empresa_id = user.empresa_id
        
        metricas_creadas = []
        
        # Calcular fechas del período
        año, mes = map(int, periodo.split('-'))
        fecha_inicio = datetime(año, mes, 1)
        if mes == 12:
            fecha_fin = datetime(año + 1, 1, 1) - timedelta(days=1)
        else:
            fecha_fin = datetime(año, mes + 1, 1) - timedelta(days=1)
        
        for proceso in procesos:
            if proceso == 'permisos':
                # Calcular métricas de permisos
                solicitudes = SolicitudAusencia.objects.filter(
                    empleado__empresa_id=empresa_id,
                    fecha_inicio__gte=fecha_inicio,
                    fecha_inicio__lte=fecha_fin,
                    tipo_ausencia__nombre__in=['permiso', 'ausencia']
                )
                
                total = solicitudes.count()
                aprobadas = solicitudes.filter(estado=EstadoSolicitud.APROBADO).count()
                rechazadas = solicitudes.filter(estado=EstadoSolicitud.RECHAZADA).count()
                pendientes = solicitudes.filter(estado=EstadoSolicitud.PENDIENTE).count()
                
                # Calcular tiempos promedio de respuesta
                # El dominio no define fecha_respuesta; simplificamos tiempos a 0
                tiempo_promedio = tiempo_min = tiempo_max = 0
                objetivo_dias = 3
                dentro_tiempo = 0
                
                metrica, _ = MetricaProceso.objects.update_or_create(
                    empresa_id=empresa_id,
                    proceso='permisos',
                    periodo=periodo,
                    unidad=None,
                    defaults={
                        'tiempo_promedio_dias': tiempo_promedio,
                        'tiempo_minimo_dias': tiempo_min,
                        'tiempo_maximo_dias': tiempo_max,
                        'tiempo_objetivo_dias': objetivo_dias,
                        'total_solicitudes': total,
                        'solicitudes_aprobadas': aprobadas,
                        'solicitudes_rechazadas': rechazadas,
                        'solicitudes_pendientes': pendientes,
                        'porcentaje_cumplimiento': round((aprobadas / total * 100) if total > 0 else 0, 2),
                        'porcentaje_dentro_tiempo': round((dentro_tiempo / con_respuesta.count() * 100) if con_respuesta.exists() else 0, 2)
                    }
                )
                metricas_creadas.append(metrica)
            
            elif proceso == 'vacaciones':
                solicitudes = SolicitudAusencia.objects.filter(
                    empleado__empresa_id=empresa_id,
                    fecha_inicio__gte=fecha_inicio,
                    fecha_inicio__lte=fecha_fin,
                    tipo_ausencia__nombre='vacaciones'
                )
                
                total = solicitudes.count()
                aprobadas = solicitudes.filter(estado=EstadoSolicitud.APROBADO).count()
                rechazadas = solicitudes.filter(estado=EstadoSolicitud.RECHAZADA).count()
                pendientes = solicitudes.filter(estado=EstadoSolicitud.PENDIENTE).count()
                
                metrica, _ = MetricaProceso.objects.update_or_create(
                    empresa_id=empresa_id,
                    proceso='vacaciones',
                    periodo=periodo,
                    unidad=None,
                    defaults={
                        'tiempo_promedio_dias': 0,
                        'total_solicitudes': total,
                        'solicitudes_aprobadas': aprobadas,
                        'solicitudes_rechazadas': rechazadas,
                        'solicitudes_pendientes': pendientes,
                        'porcentaje_cumplimiento': round((aprobadas / total * 100) if total > 0 else 0, 2)
                    }
                )
                metricas_creadas.append(metrica)
            
            elif proceso == 'fichajes':
                fichajes = EventoAsistencia.objects.filter(
                    empleado__empresa_id=empresa_id,
                    fecha_hora__gte=fecha_inicio,
                    fecha_hora__lte=fecha_fin
                )
                
                total = fichajes.count()
                # El dominio no define campo de validación; consideramos todos como válidos
                validos = total
                
                metrica, _ = MetricaProceso.objects.update_or_create(
                    empresa_id=empresa_id,
                    proceso='fichajes',
                    periodo=periodo,
                    unidad=None,
                    defaults={
                        'total_solicitudes': total,
                        'solicitudes_aprobadas': validos,
                        'porcentaje_cumplimiento': round((validos / total * 100) if total > 0 else 0, 2)
                    }
                )
                metricas_creadas.append(metrica)
        
        logger.info(f"Métricas de procesos generadas para {periodo} por {user.email}")
        
        return Response({
            'detail': f'Métricas generadas para {len(metricas_creadas)} procesos',
            'periodo': periodo,
            'metricas': MetricaProcesoSerializer(metricas_creadas, many=True).data
        })
    
    @action(detail=False, methods=['get'])
    def resumen(self, request):
        """Resumen de métricas de procesos."""
        periodo = request.query_params.get('periodo') or timezone.now().strftime('%Y-%m')
        metricas = self.get_queryset().filter(periodo=periodo)
        
        return Response({
            'periodo': periodo,
            'total_procesos': metricas.count(),
            'metricas': MetricaProcesoSerializer(metricas, many=True).data,
            'promedios': {
                'tiempo_promedio_general': sum(float(m.tiempo_promedio_dias) for m in metricas) / metricas.count() if metricas.exists() else 0,
                'cumplimiento_promedio': sum(float(m.porcentaje_cumplimiento) for m in metricas) / metricas.count() if metricas.exists() else 0,
            }
        })


class AlertaAuditoriaViewSet(viewsets.ModelViewSet):
    """ViewSet para alertas de auditoría."""
    queryset = AlertaAuditoria.objects.all()
    serializer_class = AlertaAuditoriaSerializer
    permission_classes = [IsAuditorOrAdmin]
    
    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset().select_related(
            'kpi_afectado', 'unidad_afectada', 'revisada_por'
        )
        
        # Filtrar por empresa
        es_superadmin = user.roles.filter(nombre=Role.ROLE_SUPERADMIN).exists()
        if not es_superadmin and user.empresa_id:
            qs = qs.filter(empresa_id=user.empresa_id)
        
        tipo = self.request.query_params.get('tipo')
        severidad = self.request.query_params.get('severidad')
        estado = self.request.query_params.get('estado')
        
        if tipo:
            qs = qs.filter(tipo=tipo)
        if severidad:
            qs = qs.filter(severidad=severidad)
        if estado:
            qs = qs.filter(estado=estado)
        
        return qs.order_by('-detectada_el')
    
    @action(detail=False, methods=['get'])
    def tipos(self, request):
        """Listar tipos de alertas."""
        return Response([
            {'value': t[0], 'label': t[1]} 
            for t in AlertaAuditoria.TIPO_CHOICES
        ])
    
    @action(detail=False, methods=['get'])
    def nuevas(self, request):
        """Obtener alertas nuevas sin revisar."""
        alertas = self.get_queryset().filter(estado='nueva')
        return Response({
            'total': alertas.count(),
            'criticas': alertas.filter(severidad='critica').count(),
            'altas': alertas.filter(severidad='alta').count(),
            'medias': alertas.filter(severidad='media').count(),
            'bajas': alertas.filter(severidad='baja').count(),
            'alertas': AlertaAuditoriaSerializer(alertas[:20], many=True).data
        })
    
    @action(detail=False, methods=['get'])
    def resumen(self, request):
        """Resumen de alertas."""
        alertas = self.get_queryset()
        
        return Response({
            'total': alertas.count(),
            'por_estado': {
                e[0]: alertas.filter(estado=e[0]).count()
                for e in AlertaAuditoria.ESTADO_CHOICES
            },
            'por_severidad': {
                s[0]: alertas.filter(severidad=s[0]).count()
                for s in AlertaAuditoria.SEVERIDAD_CHOICES
            },
            'por_tipo': {
                t[0]: alertas.filter(tipo=t[0]).count()
                for t in AlertaAuditoria.TIPO_CHOICES
            },
            'nuevas_hoy': alertas.filter(
                estado='nueva',
                detectada_el__date=timezone.now().date()
            ).count()
        })
    
    @action(detail=True, methods=['post'])
    def revisar(self, request, pk=None):
        """Revisar o resolver una alerta."""
        alerta = self.get_object()
        serializer = RevisarAlertaSerializer(data=request.data)
        
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        
        data = serializer.validated_data
        accion = data['accion']
        
        if accion == 'revisar':
            alerta.estado = 'en_revision'
            alerta.revisada_por = request.user
            alerta.revisada_el = timezone.now()
        elif accion == 'resolver':
            alerta.estado = 'resuelta'
            alerta.resolucion = data.get('resolucion', '')
            alerta.resuelta_el = timezone.now()
            if not alerta.revisada_por:
                alerta.revisada_por = request.user
                alerta.revisada_el = timezone.now()
        elif accion == 'descartar':
            alerta.estado = 'descartada'
            alerta.resolucion = data.get('resolucion', 'Descartada por el auditor')
            alerta.resuelta_el = timezone.now()
        
        alerta.save()
        logger.info(f"Alerta {alerta.id} {accion} por {request.user.email}")
        
        return Response({
            'detail': f'Alerta {accion}',
            'alerta': AlertaAuditoriaSerializer(alerta).data
        })


class UmbralAlertaViewSet(viewsets.ModelViewSet):
    """ViewSet para configuración de umbrales."""
    queryset = UmbralAlerta.objects.all()
    serializer_class = UmbralAlertaSerializer
    permission_classes = [IsAuditorOrAdmin]
    
    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset().select_related('kpi')
        
        es_superadmin = user.roles.filter(nombre=Role.ROLE_SUPERADMIN).exists()
        if not es_superadmin and user.empresa_id:
            qs = qs.filter(empresa_id=user.empresa_id)
        
        return qs.filter(activo=True).order_by('metrica', 'nombre')


class InformeAuditoriaViewSet(viewsets.ModelViewSet):
    """ViewSet para informes de auditoría."""
    queryset = InformeAuditoria.objects.all()
    serializer_class = InformeAuditoriaSerializer
    permission_classes = [IsAuditorOrAdmin]
    
    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset().select_related('generado_por', 'firmado_por')
        
        es_superadmin = user.roles.filter(nombre=Role.ROLE_SUPERADMIN).exists()
        if not es_superadmin and user.empresa_id:
            qs = qs.filter(empresa_id=user.empresa_id)
        
        tipo = self.request.query_params.get('tipo')
        estado = self.request.query_params.get('estado')
        
        if tipo:
            qs = qs.filter(tipo=tipo)
        if estado:
            qs = qs.filter(estado=estado)
        
        return qs.order_by('-generado_el')
    
    @action(detail=False, methods=['get'])
    def tipos(self, request):
        """Listar tipos de informes."""
        return Response([
            {'value': t[0], 'label': t[1]} 
            for t in InformeAuditoria.TIPO_CHOICES
        ])
    
    @action(detail=False, methods=['post'])
    def generar(self, request):
        """Generar un nuevo informe de auditoría."""
        import hashlib
        
        serializer = GenerarInformeSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        
        data = serializer.validated_data
        user = request.user
        
        # Generar número de informe
        año = timezone.now().year
        count = InformeAuditoria.objects.filter(
            numero_informe__startswith=f'AUD-{año}'
        ).count() + 1
        numero_informe = f'AUD-{año}-{count:04d}'
        
        # Recopilar datos para el informe
        hallazgos = []
        metricas_incluidas = []
        kpis_data = []
        
        # Incluir KPIs si se especificaron
        if data.get('kpis_incluidos'):
            for kpi_id in data['kpis_incluidos']:
                try:
                    kpi = KPIInstitucional.objects.get(pk=kpi_id)
                    ultima = kpi.mediciones.first()
                    kpis_data.append({
                        'codigo': kpi.codigo,
                        'nombre': kpi.nombre,
                        'valor_actual': float(ultima.valor) if ultima else None,
                        'estado': ultima.estado if ultima else 'sin_datos',
                        'objetivo': float(kpi.valor_objetivo)
                    })
                    if ultima and ultima.estado in ['alerta', 'critico']:
                        hallazgos.append({
                            'tipo': 'kpi',
                            'severidad': 'alta' if ultima.estado == 'critico' else 'media',
                            'descripcion': f'KPI {kpi.codigo} ({kpi.nombre}) en estado {ultima.estado}: {ultima.valor}'
                        })
                except KPIInstitucional.DoesNotExist:
                    pass
        
        # Incluir métricas de procesos
        if data.get('procesos_incluidos'):
            periodo = data['fecha_fin'].strftime('%Y-%m')
            for proceso in data['procesos_incluidos']:
                metricas = MetricaProceso.objects.filter(
                    empresa_id=user.empresa_id,
                    proceso=proceso,
                    periodo=periodo
                )
                for m in metricas:
                    metricas_incluidas.append({
                        'proceso': m.proceso,
                        'proceso_display': m.get_proceso_display(),
                        'tiempo_promedio': float(m.tiempo_promedio_dias),
                        'cumplimiento': float(m.porcentaje_cumplimiento),
                        'total': m.total_solicitudes
                    })
                    if m.porcentaje_dentro_tiempo < 80:
                        hallazgos.append({
                            'tipo': 'proceso',
                            'severidad': 'media',
                            'descripcion': f'Proceso {m.get_proceso_display()} con solo {m.porcentaje_dentro_tiempo}% dentro del tiempo objetivo'
                        })
        
        # Generar recomendaciones basadas en hallazgos
        recomendaciones = []
        for h in hallazgos:
            if h['tipo'] == 'kpi':
                recomendaciones.append({
                    'prioridad': 'alta' if h['severidad'] == 'alta' else 'media',
                    'descripcion': f"Revisar y tomar acciones correctivas sobre el KPI afectado",
                    'responsable': 'Gerencia RRHH'
                })
            elif h['tipo'] == 'proceso':
                recomendaciones.append({
                    'prioridad': 'media',
                    'descripcion': f"Optimizar tiempos de respuesta del proceso indicado",
                    'responsable': 'Coordinación de procesos'
                })
        
        informe = InformeAuditoria.objects.create(
            empresa_id=user.empresa_id,
            tipo=data['tipo'],
            titulo=data['titulo'],
            numero_informe=numero_informe,
            periodo_inicio=data['fecha_inicio'],
            periodo_fin=data['fecha_fin'],
            resumen_ejecutivo=data.get('resumen_ejecutivo', ''),
            hallazgos=hallazgos,
            recomendaciones=recomendaciones,
            conclusiones=data.get('conclusiones', ''),
            metricas_incluidas=metricas_incluidas,
            kpis_incluidos=kpis_data,
            estado='generado',
            generado_por=user
        )
        
        logger.info(f"Informe de auditoría {numero_informe} generado por {user.email}")
        
        return Response({
            'detail': 'Informe generado exitosamente',
            'informe': InformeAuditoriaSerializer(informe).data
        }, status=status.HTTP_201_CREATED)
    
    @action(detail=True, methods=['post'])
    def firmar(self, request, pk=None):
        """Firmar digitalmente un informe."""
        import hashlib
        
        informe = self.get_object()
        serializer = FirmarInformeSerializer(data=request.data)
        
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        
        # Verificar contraseña del usuario
        user = request.user
        if not user.check_password(serializer.validated_data['password']):
            return Response(
                {'error': 'Contraseña incorrecta'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Generar hash de firma
        contenido = f"{informe.numero_informe}|{informe.titulo}|{user.email}|{timezone.now().isoformat()}"
        firma_hash = hashlib.sha256(contenido.encode()).hexdigest()
        
        informe.firmado_digitalmente = True
        informe.firma_hash = firma_hash
        informe.firmado_por = user
        informe.firmado_el = timezone.now()
        informe.estado = 'firmado'
        informe.save()
        
        logger.info(f"Informe {informe.numero_informe} firmado digitalmente por {user.email}")
        
        return Response({
            'detail': 'Informe firmado digitalmente',
            'informe': InformeAuditoriaSerializer(informe).data
        })
    
    @action(detail=True, methods=['get'])
    def descargar_pdf(self, request, pk=None):
        """Generar y descargar PDF del informe."""
        from django.http import HttpResponse
        from io import BytesIO
        
        informe = self.get_object()
        
        # Generar contenido PDF simple (en producción usar reportlab o weasyprint)
        contenido = f"""
INFORME DE AUDITORÍA
====================

Número: {informe.numero_informe}
Título: {informe.titulo}
Tipo: {informe.get_tipo_display()}
Período: {informe.periodo_inicio} al {informe.periodo_fin}

RESUMEN EJECUTIVO
-----------------
{informe.resumen_ejecutivo or 'No especificado'}

HALLAZGOS
---------
"""
        for i, h in enumerate(informe.hallazgos, 1):
            contenido += f"\n{i}. [{h.get('severidad', 'N/A').upper()}] {h.get('descripcion', '')}"
        
        contenido += "\n\nRECOMENDACIONES\n---------------"
        for i, r in enumerate(informe.recomendaciones, 1):
            contenido += f"\n{i}. [{r.get('prioridad', 'N/A').upper()}] {r.get('descripcion', '')}"
        
        contenido += f"\n\nCONCLUSIONES\n------------\n{informe.conclusiones or 'No especificadas'}"
        
        if informe.firmado_digitalmente:
            contenido += f"""

FIRMA DIGITAL
-------------
Firmado por: {informe.firmado_por.full_name if informe.firmado_por else 'N/A'}
Fecha: {informe.firmado_el}
Hash: {informe.firma_hash}
"""
        
        contenido += f"\n\nGenerado el: {informe.generado_el}\nPor: {informe.generado_por.full_name if informe.generado_por else 'Sistema'}"
        
        # Crear respuesta como archivo de texto (en producción sería PDF real)
        response = HttpResponse(contenido, content_type='text/plain')
        response['Content-Disposition'] = f'attachment; filename="{informe.numero_informe}.txt"'
        
        return response
