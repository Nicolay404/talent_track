from django.utils import timezone
from django.db.models import Q, Avg
from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.hr.models import (
    JornadaCalculada,
    SolicitudAusencia,
    EstadoSolicitud,
    TipoAusencia,
    CatalogoTipoContrato,
    Empleado,
    Puesto,
)
from apps.hr.serializers import (
    JornadaAsistenciaSerializer,
    SolicitudAusenciaSerializer,
    TipoAusenciaSerializer,
    CatalogoTipoContratoSerializer,
    PuestoSerializer,
)
from apps.hr.serializers.empleado import EmpleadoSerializer
from apps.users.models import Role
from apps.users.permissions import (
    IsSuperAdminOrAdminRRHH, 
    IsSuperAdminOrAdminRRHHOrManager,
    IsAuditor
)


class EmpleadoViewSet(viewsets.ModelViewSet):
    """ViewSet para la gestión de empleados en el módulo HR."""
    serializer_class = EmpleadoSerializer
    permission_classes = [permissions.IsAuthenticated, IsSuperAdminOrAdminRRHHOrManager | IsAuditor]

    def get_queryset(self):
        user = self.request.user
        
        # SuperAdmin y Auditor tienen visión GLOBAL
        es_global = user.is_superuser or user.roles.filter(
            nombre__in=[Role.ROLE_SUPERADMIN, Role.ROLE_AUDITOR]
        ).exists()

        if es_global:
            queryset = Empleado.objects.all()
            # Filtro opcional por empresa si se pasa en query params
            emp_id = self.request.query_params.get('empresa_id')
            if emp_id:
                queryset = queryset.filter(empresa_id=emp_id)
        else:
            empresa_id = getattr(user, 'empresa_id', None)
            if not empresa_id:
                return Empleado.objects.none()
            queryset = Empleado.objects.filter(empresa_id=empresa_id)

        # Privacidad: No superusuarios no ven datos de superusuarios (excepto si son superusuarios ellos mismos)
        if not user.is_superuser:
            queryset = queryset.exclude(usuario__is_superuser=True)
        
        # Filtro por manager (Portal del Manager)
        manager_id = self.request.query_params.get('manager_id')
        if manager_id:
            queryset = queryset.filter(manager_id=manager_id)
            
        return queryset.select_related('puesto', 'sucursal')

    @action(detail=False, methods=['get'])
    def posibles_managers(self, request):
        """Lista de empleados que pueden ser managers (Managers o Admin RRHH)."""
        user = self.request.user
        empresa_id = getattr(user, 'empresa_id', None)
        if not empresa_id:
            return Response([])

        # Filtramos empleados cuya cuenta de usuario tenga el rol de manager o rrhh
        qs = Empleado.objects.filter(
            empresa_id=empresa_id,
            usuario__usuario_roles__rol__nombre__in=['manager', 'admin_rrhh']
        ).distinct()

        serializer = self.get_serializer(qs, many=True)
        return Response(serializer.data)

    def perform_create(self, serializer):
        user = self.request.user
        empleado = serializer.save(empresa_id=user.empresa_id)
        
        # Notificación al Manager si se asignó uno
        if empleado.manager and empleado.manager.email:
            try:
                from apps.core.email_service import EmailService
                EmailService.enviar_email(
                    destinatario=empleado.manager.email,
                    asunto="Nuevo integrante en tu equipo - TalentTrack",
                    mensaje_texto=f"Hola {empleado.manager.nombres},\n\nTe informamos que {empleado.get_nombre_completo()} ha sido asignado a tu equipo.\n\nSaludos,\nEquipo de RRHH",
                    mensaje_html=f"""
                        <div style="font-family: sans-serif; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
                            <h2 style="color: #E11D48;">¡Nuevo integrante en tu equipo!</h2>
                            <p>Hola <strong>{empleado.manager.nombres}</strong>,</p>
                            <p>Te damos la bienvenida a <strong>{empleado.get_nombre_completo()}</strong> como nuevo integrante de tu equipo de trabajo.</p>
                            <div style="background-color: #F8FAFC; padding: 15px; border-radius: 8px; margin-top: 20px;">
                                <p><strong>Email:</strong> {empleado.email}</p>
                                <p><strong>Fecha de Ingreso:</strong> {empleado.fecha_ingreso}</p>
                            </div>
                            <p style="margin-top: 20px; color: #64748B; font-size: 0.9em;">Este es un mensaje automático de TalentTrack.</p>
                        </div>
                    """
                )
            except Exception as e:
                print(f"Error al enviar notificación al manager: {e}")

    def perform_update(self, serializer):
        old_instance = self.get_object()
        new_instance = serializer.save()
        
        if old_instance.puesto_id != new_instance.puesto_id:
            from apps.core.models import LogAuditoria
            LogAuditoria.objects.create(
                empresa_id=self.request.user.empresa_id,
                usuario_id=self.request.user.id,
                accion="CAMBIO_CARGO",
                entidad="Empleado",
                entidad_id=str(new_instance.id),
                detalles={
                    "modulo": "RH",
                    "info": f"Colaborador {new_instance.get_nombre_completo()} cambió de {old_instance.puesto} a {new_instance.puesto}"
                }
            )

    @action(detail=False, methods=['get'])
    def mi_perfil(self, request):
        """Busca el empleado asociado al usuario logueado."""
        user = request.user
        # Primero intentamos por relación directa
        empleado = self.get_queryset().filter(usuario=user).first()
        
        # Si no hay link directo (FK), buscamos por email como red de seguridad
        if not empleado:
            empleado = self.get_queryset().filter(email__iexact=user.email).first()

        if not empleado:
            return Response({"error": "No existe un perfil de empleado para este usuario"}, status=404)
        serializer = self.get_serializer(empleado)
        return Response(serializer.data)


class JornadaAsistenciaViewSet(viewsets.ReadOnlyModelViewSet):
    """Vista de solo lectura para jornadas de asistencia calculadas.

    Pensada para el panel de Admin RRHH (AsistenciaPage) y Manager (Equipo).
    """

    serializer_class = JornadaAsistenciaSerializer
    permission_classes = [permissions.IsAuthenticated, IsSuperAdminOrAdminRRHHOrManager | IsAuditor]

    def get_queryset(self):
        user = self.request.user
        empresa_id = getattr(user, 'empresa_id', None)
        
        # Auditor y SuperAdmin tienen visión global
        es_global = user.is_superuser or user.usuario_roles.filter(
            rol__nombre__in=[Role.ROLE_SUPERADMIN, Role.ROLE_AUDITOR]
        ).exists()

        if not es_global and not empresa_id:
            return JornadaCalculada.objects.none()

        qs = JornadaCalculada.objects.select_related("empleado")
        
        if not es_global:
            qs = qs.filter(empresa_id=empresa_id)
        else:
            # Si es global pero pasa empresaId por query param, filtrar
            emp_id_param = self.request.query_params.get("empresaId")
            if emp_id_param:
                qs = qs.filter(empresa_id=emp_id_param)

        # Filtro de Privacidad: No superusuarios no ven datos de superusuarios
        if not user.is_superuser:
            qs = qs.exclude(empleado__usuario__is_superuser=True)

        # --- Filtro para MANAGERS ---
        is_manager = user.usuario_roles.filter(rol__nombre__iexact='manager').exists()
        is_admin = user.usuario_roles.filter(rol__nombre__in=[Role.ROLE_ADMIN_RRHH, Role.ROLE_SUPERADMIN]).exists()
        is_auditor = user.usuario_roles.filter(rol__nombre=Role.ROLE_AUDITOR).exists()
        
        if is_manager and not is_admin and not is_auditor:
            # Solo ver subordinados
            qs = qs.filter(empleado__manager__usuario=user)
            # Solo subordinados directos
            empleado_manager = Empleado.objects.filter(usuario=user, empresa_id=empresa_id).first()
            if empleado_manager:
                qs = qs.filter(empleado__manager=empleado_manager)
            else:
                return qs.none()

        # Filtros opcionales de query params
        empleado_id = self.request.query_params.get("usuarioId")
        fecha_inicio = self.request.query_params.get("fechaInicio")
        fecha_fin = self.request.query_params.get("fechaFin")

        if empleado_id:
            qs = qs.filter(empleado_id=empleado_id)
        if fecha_inicio:
            qs = qs.filter(fecha__gte=fecha_inicio)
        if fecha_fin:
            qs = qs.filter(fecha__lte=fecha_fin)

        return qs

    @action(detail=False, methods=['get'])
    def stats(self, request):
        """
        Calcula estadísticas reales basándose en las jornadas calculadas del mes actual.
        """
        user = self.request.user
        hoy = timezone.now()
        inicio_mes = hoy.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        
        qs = JornadaCalculada.objects.filter(
            empresa_id=user.empresa_id,
            fecha__gte=inicio_mes.date()
        )

        if not user.is_superuser:
            qs = qs.exclude(empleado__usuario__is_superuser=True)

        total_dias = qs.count()
        promedio_minutos = qs.aggregate(Avg('minutos_trabajados'))['minutos_trabajados__avg'] or 0
        tardanzas_count = qs.filter(minutos_tardanza__gt=0).count()
        
        puntualidad_pct = 0
        if total_dias > 0:
            puntualidad_pct = (total_dias - tardanzas_count) / total_dias * 100

        return Response({
            "total_dias": total_dias,
            "promedio_horas": round(promedio_minutos / 60, 1),
            "puntualidad_pct": round(puntualidad_pct, 1),
            "tardanzas_count": tardanzas_count,
            "total_eventos_mes": total_dias  # Aproximación basada en jornadas
        })


class SolicitudAusenciaViewSet(viewsets.ModelViewSet):
    """CRUD básico de solicitudes de ausencia.

    Incluye acciones para aprobar y rechazar solicitudes.
    """

    serializer_class = SolicitudAusenciaSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        
        # Auditor y SuperAdmin tienen visión global
        es_global = user.is_superuser or user.usuario_roles.filter(
            rol__nombre__in=[Role.ROLE_SUPERADMIN, Role.ROLE_AUDITOR]
        ).exists()

        qs = SolicitudAusencia.objects.select_related("empleado", "tipo_ausencia").order_by(
            "-fecha_inicio"
        )

        if not es_global:
            if user.empresa_id:
                qs = qs.filter(
                    Q(empleado__empresa_id=user.empresa_id) | Q(empresa_id=user.empresa_id)
                )
        else:
            # Si es global pero pasa empresaId por query param, filtrar
            emp_id_param = self.request.query_params.get("empresaId")
            if emp_id_param:
                qs = qs.filter(Q(empleado__empresa_id=emp_id_param) | Q(empresa_id=emp_id_param))

        # Filtro Multinivel Jerárquico
        is_manager = user.usuario_roles.filter(rol__nombre__iexact='manager').exists()
        is_rrhh = user.usuario_roles.filter(rol__nombre__in=[Role.ROLE_ADMIN_RRHH, Role.ROLE_SUPERADMIN]).exists()
        is_auditor = user.usuario_roles.filter(rol__nombre=Role.ROLE_AUDITOR).exists()

        from apps.hr.models.ausencia import FlujoAprobacion

        if is_rrhh or is_auditor:
            # Ven todo lo de su empresa (o global si corresponde)
            pass
        elif is_manager:
            # Manager ve sus propias solicitudes O las de sus subordinados
            qs = qs.filter(Q(empleado__usuario=user) | Q(empleado__manager__usuario=user))
            # Opcional: restringir flujo si se desea, pero generalmente un manager ve su historial propio también.
        else:
            # Empleado (u otros) solo ve sus propias solicitudes
            qs = qs.filter(empleado__usuario=user)
        
        # Privacidad: No superusuarios no ven datos de superusuarios
        if not user.is_superuser:
            qs = qs.exclude(empleado__usuario__is_superuser=True)

        estado = self.request.query_params.get("estado")
        if estado:
            # El frontend envía valores en minúsculas (pendiente/aprobado/rechazado)
            estado = estado.upper()
            if estado in EstadoSolicitud.values:
                qs = qs.filter(estado=estado)

        tipo = self.request.query_params.get("tipo")
        if tipo:
            qs = qs.filter(tipo_ausencia__nombre__icontains=tipo)

        return qs

    def perform_create(self, serializer):
        user = self.request.user
        serializer.save(empresa_id=user.empresa_id)

    @action(detail=False, methods=['get', 'post'], url_path='me')
    def me(self, request):
        """Acciones para el empleado logueado sobre sus propias solicitudes."""
        try:
            user = request.user
            from apps.hr.models.empleado import Empleado
            
            # Encontrar empleado por email y empresa (vínculo lógico)
            empleado = Empleado.objects.filter(email=user.email, empresa_id=user.empresa_id).first()
            
            if not empleado:
                return Response([], status=status.HTTP_200_OK)

            if request.method == 'GET':
                qs = self.get_queryset().filter(empleado=empleado)
                serializer = self.get_serializer(qs, many=True)
                return Response(serializer.data)
            
            elif request.method == 'POST':
                # Mapeo de tipos de solicitud del frontend al modelo
                tipo_key = request.data.get('tipo_solicitud', 'vacation')
                tipo_map = {
                    'vacation': 'Vacaciones',
                    'sickLeave': 'Permiso Médico',
                    'personal': 'Permiso Personal',
                    'other': 'Otros'
                }
                nombre_tipo = tipo_map.get(tipo_key, 'Vacaciones')
                tipo_obj = TipoAusencia.objects.filter(nombre__icontains=nombre_tipo, empresa_id=user.empresa_id).first()
                if not tipo_obj:
                    tipo_obj = TipoAusencia.objects.filter(empresa_id=user.empresa_id).first()

                serializer = self.get_serializer(data=request.data)
                serializer.is_valid(raise_exception=True)
                
                solicitud = serializer.save(
                    empleado=empleado,
                    tipo_ausencia=tipo_obj,
                    empresa_id=user.empresa_id,
                    estado=EstadoSolicitud.PENDIENTE,
                    motivo=request.data.get('motivo', '')
                )
                solicitud.calcular_dias_habiles()
                solicitud.save()
                return Response(self.get_serializer(solicitud).data, status=status.HTTP_201_CREATED)
        except Exception as e:
            logger.error(f"Error en SolicitudAusenciaViewSet.me: {str(e)}")
            return Response([], status=status.HTTP_200_OK)

    @action(detail=True, methods=["post"], url_path="aprobar")
    def aprobar(self, request, pk=None):
        solicitud = self.get_object()
        if solicitud.estado != EstadoSolicitud.PENDIENTE:
            return Response(
                {"detail": "Solo se pueden aprobar solicitudes en estado pendiente."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        solicitud.estado = EstadoSolicitud.APROBADO
        solicitud.aprobado_por = request.user
        solicitud.fecha_respuesta = timezone.now()
        solicitud.save()

        # Auditoría
        from apps.core.models import LogAuditoria
        LogAuditoria.objects.create(
            empresa_id=getattr(request.user, 'empresa_id', None),
            usuario_id=request.user.id,
            accion="APROBACION_AUSENCIA",
            detalles={
                "info": f"Solicitud {solicitud.id} aprobada por {request.user.email}",
                "modulo": "RH"
            },
            ip=request.META.get('REMOTE_ADDR')
        )

        serializer = self.get_serializer(solicitud)
        return Response(serializer.data)

    @action(detail=True, methods=["post"], url_path="escalar")
    def escalar(self, request, pk=None):
        """Escala la solicitud a RRHH después de un rechazo o por necesidad del Manager."""
        solicitud = self.get_object()
        
        from apps.hr.models.ausencia import FlujoAprobacion, EstadoSolicitud
        
        solicitud.flujo_actual = FlujoAprobacion.RRHH
        solicitud.escalada = True
        solicitud.estado = EstadoSolicitud.PENDIENTE # Reiniciar a pendiente para RRHH
        solicitud.save()

        # Auditoría
        from apps.core.models import LogAuditoria
        LogAuditoria.objects.create(
            empresa_id=getattr(request.user, 'empresa_id', None),
            usuario_id=request.user.id,
            accion="ESCALACION_AUSENCIA",
            detalles={
                "info": f"Solicitud {solicitud.id} escalada a RRHH por {request.user.email}",
                "modulo": "RH"
            },
            ip=request.META.get('REMOTE_ADDR')
        )

        return Response({"status": "solicitud escalada a RRHH"}, status=status.HTTP_200_OK)

    @action(detail=True, methods=["post"], url_path="rechazar")
    def rechazar(self, request, pk=None):
        solicitud = self.get_object()
        if solicitud.estado != EstadoSolicitud.PENDIENTE:
            return Response(
                {"detail": "Solo se pueden rechazar solicitudes en estado pendiente."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        razon = request.data.get("razon", "")
        solicitud.estado = EstadoSolicitud.RECHAZADO
        solicitud.aprobado_por = request.user
        solicitud.fecha_respuesta = timezone.now()
        solicitud.save()

        # Auditoría
        from apps.core.models import LogAuditoria
        LogAuditoria.objects.create(
            empresa_id=getattr(request.user, 'empresa_id', None),
            usuario_id=request.user.id,
            accion="RECHAZO_AUSENCIA",
            detalles={
                "info": f"Solicitud {solicitud.id} rechazada por {request.user.email}. Razón: {razon}",
                "modulo": "RH"
            },
            ip=request.META.get('REMOTE_ADDR')
        )

        serializer = self.get_serializer(solicitud)
        return Response(serializer.data)


class TipoAusenciaViewSet(viewsets.ModelViewSet):
    """CRUD para el catálogo de tipos de ausencia.
    
    Solo SuperAdmin puede gestionar los tipos de ausencia globales.
    Incluye filtrado por empresa_id para multitenancy.
    """
    
    serializer_class = TipoAusenciaSerializer
    
    def get_permissions(self):
        # Permitir lectura a cualquier usuario autenticado
        if self.request.method in permissions.SAFE_METHODS:
            return [permissions.IsAuthenticated()]
        # Escritura restringida a Admin/Auditor
        return [permissions.IsAuthenticated(), (IsSuperAdminOrAdminRRHH | IsAuditor)()]

    def get_queryset(self):
        user = self.request.user
        # Auditor y SuperAdmin tienen visión global
        es_global = user.is_superuser or user.usuario_roles.filter(
            rol__nombre__in=[Role.ROLE_SUPERADMIN, Role.ROLE_AUDITOR]
        ).exists()

        if es_global:
            return TipoAusencia.objects.all().order_by('nombre')

        # Los tipos de ausencia se filtran por empresa del usuario + los globales
        empresa_id = getattr(user, 'empresa_id', None)
        return TipoAusencia.objects.filter(
            Q(empresa_id=empresa_id) | Q(empresa_id__isnull=True)
        ).order_by('nombre')
    
    def perform_create(self, serializer):
        user = self.request.user
        # Si es superadmin/global, puede crear sin empresa_id (será global)
        es_global = user.is_superuser or user.usuario_roles.filter(
            rol__nombre=Role.ROLE_SUPERADMIN
        ).exists()
        
        if es_global:
            serializer.save(empresa_id=None)
        else:
            serializer.save(empresa_id=user.empresa_id)
    
    def perform_update(self, serializer):
        user = self.request.user
        es_global = user.is_superuser or user.usuario_roles.filter(
            rol__nombre=Role.ROLE_SUPERADMIN
        ).exists()
        
        if es_global and 'empresa_id' not in serializer.validated_data:
             serializer.save() # Mantiene lo que tiene
        else:
             serializer.save(empresa_id=user.empresa_id)


class CatalogoTipoContratoViewSet(viewsets.ModelViewSet):
    """CRUD para el catálogo de tipos de contrato.
    
    Solo SuperAdmin puede gestionar los tipos de contrato disponibles globalmente.
    """
    
    serializer_class = CatalogoTipoContratoSerializer
    permission_classes = [permissions.IsAuthenticated, IsSuperAdminOrAdminRRHH]
    
    def get_queryset(self):
        qs = CatalogoTipoContrato.objects.all().order_by('nombre')
        return qs


class PuestoViewSet(viewsets.ModelViewSet):
    """ViewSet para la gestión de Puestos/Cargos."""
    serializer_class = PuestoSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        user = self.request.user
        empresa_id = getattr(user, 'empresa_id', None)
        if not empresa_id:
            return Puesto.objects.none()
        
        queryset = Puesto.objects.filter(empresa_id=empresa_id).order_by('nombre')
        
        if user.is_superuser or user.roles.filter(nombre='superadmin').exists():
            return queryset
            
        # Mapeo de jerarquía (Igual al definido en EmpleadoViewSet)
        # Mayor nivel = Mayor rango
        HIERARCHY = {
            'superadmin': 100,
            'admin_rrhh': 80,
            'auditor': 70,
            'manager': 60,
            'empleado': 20,
        }
        
        user_roles = user.roles.all().values_list('nombre', flat=True)
        user_level = max([HIERARCHY.get(r, 0) for r in user_roles]) if user_roles else 0
        
        # Filtro de seguridad: No ver puestos de nivel igual o superior (según pedido)
        # "no deberian ver ni modificar los de roles superiores"
        # "manager (60) solo gestione empleados (20)"
        # "rrhh (80) gestione manager (60) y empleados (20)"
        
        allowed_roles = [role for role, level in HIERARCHY.items() if level < user_level]
        return queryset.filter(rol_asociado__in=allowed_roles)

    def perform_create(self, serializer):
        user = self.request.user
        rol_puesto = serializer.validated_data.get('rol_asociado', 'empleado')
        
        # Validar jerarquía antes de guardar
        HIERARCHY = {'superadmin': 100, 'admin_rrhh': 80, 'auditor': 70, 'manager': 60, 'empleado': 20}
        user_roles = user.roles.all().values_list('nombre', flat=True)
        user_level = max([HIERARCHY.get(r, 0) for r in user_roles]) if user_roles else 0
        puesto_level = HIERARCHY.get(rol_puesto, 20)
        
        if not user.is_superuser and puesto_level >= user_level:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("No tienes permisos para crear un cargo con nivel jerárquico igual o superior al tuyo.")
            
        serializer.save(empresa_id=user.empresa_id)
        # Auditoría
        from apps.core.models import LogAuditoria
        LogAuditoria.objects.create(
            empresa_id=user.empresa_id,
            usuario_id=user.id,
            accion="CREACION_PUESTO",
            detalles={
                "info": f"Puesto {serializer.validated_data.get('nombre')} creado",
                "modulo": "RH"
            }
        )

    def perform_update(self, serializer):
        user = self.request.user
        rol_puesto = serializer.validated_data.get('rol_asociado')
        
        if rol_puesto:
            HIERARCHY = {'superadmin': 100, 'admin_rrhh': 80, 'auditor': 70, 'manager': 60, 'empleado': 20}
            user_roles = user.roles.all().values_list('nombre', flat=True)
            user_level = max([HIERARCHY.get(r, 0) for r in user_roles]) if user_roles else 0
            puesto_level = HIERARCHY.get(rol_puesto, 20)

            if not user.is_superuser and puesto_level >= user_level:
                from rest_framework.exceptions import PermissionDenied
                raise PermissionDenied("No tienes permisos para asignar un nivel jerárquico igual o superior al tuyo.")

        serializer.save()
