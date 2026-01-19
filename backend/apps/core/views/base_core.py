from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.decorators import action 
from rest_framework.response import Response  

from apps.users.permissions import IsSuperAdmin
from apps.users.permissions import IsSuperAdminOrAuditor

from ..models import LogAuditoria, Notification
from ..serializers import LogAuditoriaSerializer, NotificationSerializer
from django.utils import timezone
from datetime import timedelta
from django.utils.dateparse import parse_date # <--- Nuevo, para leer fechas del calendario
from django.db.models import Q # <--- Para búsquedas complejas

class LogAuditoriaViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Vista de solo lectura para logs de auditoría.
    Permite trazar acciones críticas en el sistema.
    """
    queryset = LogAuditoria.objects.all().order_by("-fecha")
    serializer_class = LogAuditoriaSerializer
    
    # OJO: Aquí solo permites a SuperAdmin. 
    # Si quieres que el usuario 'Auditor' vea esto, cambia este permiso.
    permission_classes = [IsAuthenticated, IsSuperAdminOrAuditor]

    def get_queryset(self):
        """
        Sobrescribimos get_queryset para aplicar los mismos filtros
        que usa el resumen en la vista de lista normal.
        """
        qs = LogAuditoria.objects.all().order_by("-fecha")
        
        # Filtro de búsqueda
        search = self.request.query_params.get('search', None)
        if search:
            qs = qs.filter(
                Q(detalles__icontains=search) | 
                Q(accion__icontains=search) | 
                Q(ip__icontains=search)
            )

        # Filtro de entidad
        entidad = self.request.query_params.get('entidad', None)
        if entidad and entidad != 'Todas':
            qs = qs.filter(entidad=entidad)

        # Filtro de fechas
        fecha_inicio = self.request.query_params.get('fecha_inicio', None)
        fecha_fin = self.request.query_params.get('fecha_fin', None)
        
        if fecha_inicio:
            qs = qs.filter(fecha__date__gte=parse_date(fecha_inicio))
        if fecha_fin:
            qs = qs.filter(fecha__date__lte=parse_date(fecha_fin))

        return qs

    @action(detail=False, methods=['get'])
    def intentos_login(self, request):
        
        # Aquí usamos get_queryset base, pero podrías filtrar también
        qs = self.filter_queryset(self.get_queryset())
        
        # Contar éxitos vs fallos
        # Asegúrate que en tu modelo LogAuditoria tengas estas constantes o strings exactos
        exitosos = qs.filter(accion='LOGIN').count()
        fallidos = qs.filter(accion='LOGIN_FALLIDO').count()
        
        return Response({
            "login_exitoso": exitosos,
            "login_fallido": fallidos,
            "total": exitosos + fallidos
        })

    @action(detail=False, methods=['get'])
    def resumen(self, request):
        """
        [HU49] Resumen inteligente para Dashboard.
        Soporta filtros: search, entidad, fecha_inicio, fecha_fin.
        """
        from apps.users.models import User

        # Usamos filter_queryset y get_queryset para reutilizar la lógica de filtros centralizada
        qs = self.filter_queryset(self.get_queryset())

        # El periodo por defecto es de 7 días si no hay fechas explícitas
        fecha_inicio = request.query_params.get('fecha_inicio', None)
        fecha_fin = request.query_params.get('fecha_fin', None)
        dias_param = request.query_params.get('dias', '7')

        if not fecha_inicio and not fecha_fin:
            try:
                dias = int(dias_param)
            except ValueError:
                dias = 7
            fecha_limite = timezone.now() - timedelta(days=dias)
            qs = qs.filter(fecha__gte=fecha_limite)

        # 2. Cálculos en memoria (para evitar conteos cero por nulos)
        logs = list(qs)

        usuarios_ids = {log.usuario_id for log in logs if log.usuario_id}
        entidades_nombres = {log.entidad for log in logs if log.entidad}

        # Agrupar por entidad para widget de actividad
        counts = {}
        for log in logs:
            if log.entidad:
                name = log.entidad.capitalize()
                counts[name] = counts.get(name, 0) + 1
        actividad_por_modulo = [{"modulo": k, "actividad": v} for k, v in counts.items()]

        # Eventos recientes
        eventos_recientes = [{
            "id": str(log.id),
            "accion": log.accion,
            "usuario": str(log.usuario_id) if log.usuario_id else "Sistema",
            "detalle": log.detalles.get('mensaje', '') if isinstance(log.detalles, dict) else str(log.detalles),
            "tiempo": log.fecha.strftime("%I:%M %p")
        } for log in logs[:5]]

        # Alertas críticas
        criticos_labels = ['LOGIN_FALLIDO', 'ERROR', 'ACCESO_DENEGADO', 'BORRADO_MASIVO']
        alertas_criticas = [{
            "tipo": log.accion,
            "usuario": str(log.usuario_id) if log.usuario_id else "Desconocido",
            "tiempo": log.fecha.strftime("Hace %H horas") if (timezone.now() - log.fecha).seconds < 86400 else log.fecha.strftime("%d/%m"),
            "severidad": "alta" if log.accion in ['ERROR', 'BORRADO_MASIVO'] else "media"
        } for log in logs if log.accion in criticos_labels][:3]

        # 3. Métricas extra para evitar 403 en frontend (Auditor no puede listar usuarios)
        total_usuarios = User.objects.filter(is_active=True).count()

        return Response({
            "total_registros": len(logs),
            "usuarios_activos": len(usuarios_ids),
            "total_usuarios_sistema": total_usuarios,
            "entidades": len(entidades_nombres),
            "actividad_por_modulo": actividad_por_modulo,
            "eventos_recientes": eventos_recientes,
            "alertas_criticas_data": alertas_criticas,
            "periodo": "Filtrado" if (fecha_inicio or fecha_fin) else f"Últimos {dias_param if 'dias_param' in locals() else 7} días"
        })


class NotificationViewSet(viewsets.ModelViewSet):
    """
    Gestiona notificaciones por usuario.
    [FEAT] /api/core/notifications/me/ - Devuelve solo las mías.
    """
    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        # Filtramos para que el usuario solo vea sus propias notificaciones
        return Notification.objects.filter(recipient=self.request.user).order_by("-created_at")

    @action(detail=False, methods=['get'])
    def me(self, request):
        """
        Endpoint optimizado para la campana de notificaciones.
        Devuelve el conteo de no leídas y las últimas 20.
        """
        qs = self.get_queryset()
        unread_count = qs.filter(is_read=False).count()
        recent = qs[:20]
        
        return Response({
            "unread_count": unread_count,
            "results": self.get_serializer(recent, many=True).data
        })

    @action(detail=True, methods=['post'])
    def read(self, request, pk=None):
        """Marca una notificación como leída."""
        notif = self.get_object()
        notif.is_read = True
        notif.save()
        return Response({"status": "read"})

    @action(detail=False, methods=['post'])
    def mark_all_read(self, request):
        """Marca todas las notificaciones del usuario como leídas."""
        Notification.objects.filter(recipient=request.user, is_read=False).update(is_read=True)
        return Response({"status": "all_read"})


