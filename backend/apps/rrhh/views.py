"""
Vistas de la aplicación de RRHH.

=== CONCEPTOS APLICADOS ===
- Semana 5: API REST con Django REST Framework
- Semana 6: ORM optimizado con select_related/prefetch_related
- Semana 7: Permisos y autorización
- Semana 10: Performance (queries optimizadas)
- Semana 11: Clean Code (logging, documentación)
"""
import logging

from rest_framework import viewsets, status, serializers
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.utils import timezone
from django.db.models import Q
from datetime import datetime, date

from .models import RegistroAsistencia, SolicitudPermiso, Tarea, Documento
from django.db import connection
from apps.hr.models import Empleado
from apps.users.permissions import IsEmpresaOperativa
from .serializers import (
    EmpleadoSerializer, RegistroAsistenciaSerializer, 
    SolicitudPermisoSerializer, TareaSerializer, DocumentoSerializer
)

# [CLEAN CODE - Semana 11] Logger profesional
logger = logging.getLogger('apps.rrhh')


class EmpleadoViewSet(viewsets.ModelViewSet):
    """
    ViewSet para gestionar empleados.
    
    [PERFORMANCE - Semana 10] Queries optimizadas con select_related
    para evitar el problema N+1.
    """
    # [PERFORMANCE] Optimización: traer usuario, empresa y puesto en la misma query
    queryset = Empleado.objects.all().select_related(
        'sucursal',
        'puesto'
    )
    serializer_class = EmpleadoSerializer
    permission_classes = [IsEmpresaOperativa]
    
    def get_queryset(self):
        """
        Filtrar empleados por empresa del usuario.
        
        [SEGURIDAD - Semana 7] Multitenancy: cada empresa solo ve sus empleados
        """
        user = self.request.user
        queryset = super().get_queryset()
        
        # Superadmin no puede acceder
        if user.roles.filter(nombre='superadmin').exists():
            logger.warning(f"Intento de acceso de Superadmin {user.email} a empleados - denegado")
            return queryset.none()
        
        # Admin RRHH, Managers y otros roles solo ven empleados de su empresa
        if user.empresa_id:
            logger.debug(f"Usuario {user.email} accediendo a empleados de empresa {user.empresa_id}")
            return queryset.filter(empresa_id=user.empresa_id)
        
        # Si no tiene empresa asignada, no puede ver empleados
        logger.warning(f"Usuario {user.email} sin empresa, retornando queryset vacío")
        return queryset.none()

    def create(self, request, *args, **kwargs):
        """Crear empleado respetando el cupo de la licencia de la empresa.

        Si la empresa no tiene cupo disponible, devuelve 400 y genera
        una alerta de negocio para el SuperAdmin.
        """
        from apps.companies.models import Empresa
        from apps.core.models_extended import AlertaCritica

        user = request.user
        empresa_id = getattr(user, "empresa_id", None)
        if not empresa_id:
            return super().create(request, *args, **kwargs)

        try:
            empresa = Empresa.objects.get(id=empresa_id)
        except Empresa.DoesNotExist:
            return super().create(request, *args, **kwargs)

        # Se asume que Empresa tiene campos numero_empleados_actuales y limite_empleados
        limite = getattr(empresa, "limite_empleados", None)
        actuales = getattr(empresa, "numero_empleados_actuales", None)

        if limite is not None and actuales is not None and actuales >= limite:
            # Crear alerta de negocio tipo WARNING para SuperAdmin
            AlertaCritica.objects.create(
                empresa=empresa,
                tipo="error_sistema",
                titulo="Empresa sin cupo para nuevos empleados",
                descripcion=(
                    f"La empresa {empresa.razon_social} intentó registrar un empleado, "
                    f"pero ha alcanzado el límite de su licencia ({limite} empleados)."
                ),
                prioridad="media",
                usuario_afectado=user,
                detalles={
                    "empresa_id": str(empresa.id),
                    "limite_empleados": limite,
                    "numero_empleados_actuales": actuales,
                },
            )

            return Response(
                {"detail": "La empresa ha alcanzado el límite de empleados de su licencia."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Si hay cupo, proceder con la creación normal
        return super().create(request, *args, **kwargs)
    
    @action(detail=False, methods=['get', 'patch', 'put'])
    def mi_perfil(self, request):
        """Obtener o actualizar el perfil del empleado actual."""
        user = request.user
        
        # Buscar empleado asociado
        try:
            empleado = Empleado.objects.get(usuario=user)
        except Empleado.DoesNotExist:
            return Response(
                {'error': 'No existe perfil de empleado para este usuario'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        if request.method == 'GET':
            serializer = self.get_serializer(empleado)
            return Response(serializer.data)
        
        # PUT o PATCH - actualizar perfil
        partial = request.method == 'PATCH'
        serializer = self.get_serializer(empleado, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        
        return Response(serializer.data)


class RegistroAsistenciaViewSet(viewsets.ModelViewSet):
    """ViewSet para gestionar registros de asistencia."""
    
    queryset = RegistroAsistencia.objects.all()
    serializer_class = RegistroAsistenciaSerializer
    permission_classes = [IsEmpresaOperativa]
    
    def get_queryset(self):
        """Filtrar registros por usuario y empresa."""
        user = self.request.user
        queryset = super().get_queryset()
        
        # Filtros de query params
        usuario_id = self.request.query_params.get('usuarioId')
        fecha_inicio = self.request.query_params.get('fecha_inicio')
        fecha_fin = self.request.query_params.get('fecha_fin')
        
        # Superadmin no puede acceder
        if user.roles.filter(nombre='superadmin').exists():
            logger.warning(f"Intento de acceso de Superadmin {user.email} a asistencia - denegado")
            return queryset.none()
        # Admin RRHH y managers ven de su empresa
        elif user.roles.filter(nombre__in=['admin_rrhh', 'manager']).exists():
            if hasattr(user, 'empresa') and user.empresa:
                queryset = queryset.filter(empleado__empresa=user.empresa)
        # Empleados solo ven los suyos
        elif hasattr(user, 'empleado'):
            queryset = queryset.filter(empleado=user.empleado)
        else:
            return queryset.none()
        
        # Aplicar filtros adicionales
        if usuario_id:
            queryset = queryset.filter(empleado__usuario_id=usuario_id)
        
        if fecha_inicio:
            queryset = queryset.filter(fecha__gte=fecha_inicio)
        
        if fecha_fin:
            queryset = queryset.filter(fecha__lte=fecha_fin)
        
        return queryset.select_related('empleado', 'empleado__usuario')
    
    @action(detail=False, methods=['post'])
    def registrar_entrada(self, request):
        """Registrar entrada del empleado."""
        user = request.user
        
        if not hasattr(user, 'empleado'):
            return Response(
                {'error': 'Usuario no tiene empleado asociado'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        hoy = date.today()
        
        # Verificar si ya tiene registro hoy
        registro_existente = RegistroAsistencia.objects.filter(
            empleado=user.empleado,
            fecha=hoy
        ).first()
        
        if registro_existente:
            return Response(
                {'error': 'Ya existe un registro de asistencia para hoy'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Crear registro
        registro = RegistroAsistencia.objects.create(
            empleado=user.empleado,
            fecha=hoy,
            hora_entrada=timezone.now().time()
        )
        
        serializer = self.get_serializer(registro)
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    
    @action(detail=False, methods=['post'])
    def registrar_salida(self, request):
        """Registrar salida del empleado."""
        user = request.user
        
        if not hasattr(user, 'empleado'):
            return Response(
                {'error': 'Usuario no tiene empleado asociado'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        hoy = date.today()
        
        # Buscar registro de hoy
        registro = RegistroAsistencia.objects.filter(
            empleado=user.empleado,
            fecha=hoy
        ).first()
        
        if not registro:
            return Response(
                {'error': 'No existe registro de entrada para hoy'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        if registro.hora_salida:
            return Response(
                {'error': 'Ya se registró la salida para hoy'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Actualizar hora de salida
        registro.hora_salida = timezone.now().time()
        registro.save()
        
        serializer = self.get_serializer(registro)
        return Response(serializer.data)


class SolicitudPermisoViewSet(viewsets.ModelViewSet):
    """ViewSet para gestionar solicitudes de permisos."""
    
    queryset = SolicitudPermiso.objects.all()
    serializer_class = SolicitudPermisoSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        """Filtrar solicitudes por usuario y empresa."""
        user = self.request.user
        queryset = super().get_queryset()
        
        # Superadmin no filtra por empresa si no tiene empresa_id
        is_superadmin = user.roles.filter(nombre='superadmin').exists()
        
        # Filtros de query params
        estado = self.request.query_params.get('estado')
        tipo = self.request.query_params.get('tipo')
        
        # Multitenancy
        # Si no es superadmin, aplicar multitenancy estricto
        if not is_superadmin:
            if getattr(user, 'empresa_id', None):
                queryset = queryset.filter(empleado__empresa_id=user.empresa_id)
            else:
                return queryset.none()

        # Filtro por roles
        # Admin RRHH y managers ven todas las de su empresa
        if user.roles.filter(nombre__in=['admin_rrhh', 'manager']).exists():
            pass
        # Empleados solo ven los suyos
        elif hasattr(user, 'empleado'):
            queryset = queryset.filter(empleado=user.empleado)
        # Búsqueda por email si no tiene atributo 'empleado' (vínculo dinámico)
        else:
            queryset = queryset.filter(empleado__email=user.email)
        
        # Aplicar filtros adicionales
        if estado:
            queryset = queryset.filter(estado=estado)
        
        if tipo:
            queryset = queryset.filter(tipo_solicitud=tipo)
        
        return queryset.select_related('empleado', 'empleado__usuario', 'aprobado_por')

    @action(detail=False, methods=['get'], url_path='me')
    def me(self, request):
        """Devuelve las solicitudes del empleado logueado."""
        try:
            user = request.user
            from apps.hr.models.empleado import Empleado
            # Búsqueda robusta del perfil del empleado vinculado
            empleado = Empleado.objects.filter(email=user.email, empresa_id=user.empresa_id).first()
            
            if not empleado:
                return Response([], status=status.HTTP_200_OK)
            
            queryset = self.get_queryset().filter(empleado=empleado)
            serializer = self.get_serializer(queryset, many=True)
            return Response(serializer.data)
        except Exception as e:
            logger.error(f"Error en SolicitudPermisoViewSet.me: {str(e)}")
            return Response([], status=status.HTTP_200_OK)
    
    def perform_create(self, serializer):
        # 1. Obtenemos el usuario que está haciendo la petición
        user = self.request.user

        # 2. Intentamos buscar su perfil de empleado asociado
        # (Ajusta 'empleado' si en tu modelo User el related_name es 'empleado_profile')
        empleado = getattr(user, 'empleado', None) 

        # 3. Validación de seguridad: Si no es empleado, no puede pedir vacaciones
        if not empleado:
            from rest_framework.exceptions import ValidationError
            raise ValidationError({"error": "Tu usuario no tiene un perfil de empleado asignado."})

        # 4. Guardamos la solicitud inyectando el empleado automáticamente
        serializer.save(empleado=empleado)
    
    def perform_create(self, serializer):
        """Asociar solicitud al empleado del usuario."""
        user = self.request.user
        
        if not hasattr(user, 'empleado'):
            raise serializers.ValidationError('Usuario no tiene empleado asociado')
        
        serializer.save(empleado=user.empleado)
    
    @action(detail=True, methods=['post'])
    def aprobar(self, request, pk=None):
        """Aprobar una solicitud de permiso."""
        solicitud = self.get_object()
        user = request.user
        
        # Verificar permisos
        if not user.roles.filter(nombre__in=['admin_rrhh', 'manager']).exists():
            return Response(
                {'error': 'No tiene permisos para aprobar solicitudes'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        if solicitud.estado != 'pendiente':
            return Response(
                {'error': f'La solicitud ya está {solicitud.estado}'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Aprobar
        solicitud.estado = 'aprobado'
        solicitud.aprobado_por = user
        solicitud.fecha_respuesta = timezone.now()
        solicitud.save()
        
        serializer = self.get_serializer(solicitud)
        return Response(serializer.data)
    
    @action(detail=True, methods=['post'])
    def rechazar(self, request, pk=None):
        """Rechazar una solicitud de permiso."""
        solicitud = self.get_object()
        user = request.user
        
        # Verificar permisos
        if not user.roles.filter(nombre__in=['admin_rrhh', 'manager']).exists():
            return Response(
                {'error': 'No tiene permisos para rechazar solicitudes'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        if solicitud.estado != 'pendiente':
            return Response(
                {'error': f'La solicitud ya está {solicitud.estado}'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Rechazar
        solicitud.estado = 'rechazado'
        solicitud.aprobado_por = user
        solicitud.fecha_respuesta = timezone.now()
        solicitud.save()
        
        serializer = self.get_serializer(solicitud)
        return Response(serializer.data)


class TareaViewSet(viewsets.ModelViewSet):
    """ViewSet para gestionar tareas."""
    
    queryset = Tarea.objects.all().order_by('-creado_el')
    serializer_class = TareaSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        """Filtrar tareas por usuario y empresa."""
        user = self.request.user
        queryset = super().get_queryset()
        
        # Superadmin no filtra por empresa si no tiene empresa_id
        is_superadmin = user.roles.filter(nombre='superadmin').exists()
        
        # Si no es superadmin, aplicar multitenancy estricto
        if not is_superadmin:
            if getattr(user, 'empresa_id', None):
                queryset = queryset.filter(empresa_id=user.empresa_id)
            else:
                return queryset.none()

        # Filtros de query params
        estado = self.request.query_params.get('estado')
        prioridad = self.request.query_params.get('prioridad')
        asignado_a = self.request.query_params.get('asignadoA')
        
        # Filtro por roles
        # Admin RRHH y managers ven todas las de su empresa
        if user.roles.filter(nombre__in=['admin_rrhh', 'manager']).exists():
            pass # Ya filtradas por empresa_id arriba
        # Empleados solo ven asignadas a ellos o creadas por ellos
        else:
            queryset = queryset.filter(
                Q(asignado_a=user) | Q(creado_por=user)
            )
        
        # Aplicar filtros adicionales
        if estado:
            estado_map = {
                'Pending': Tarea.ESTADO_PENDIENTE,
                'In Progress': Tarea.ESTADO_EN_PROGRESO,
                'Completed': Tarea.ESTADO_COMPLETADA,
                'Cancelled': Tarea.ESTADO_CANCELADA,
            }
            estado_filtrado = estado_map.get(estado, estado)
            queryset = queryset.filter(estado=estado_filtrado)
        
        if prioridad:
            prioridad_map = {
                'Low': Tarea.PRIORIDAD_BAJA,
                'Medium': Tarea.PRIORIDAD_MEDIA,
                'High': Tarea.PRIORIDAD_ALTA,
            }
            prioridad_filtrada = prioridad_map.get(prioridad, prioridad)
            queryset = queryset.filter(prioridad=prioridad_filtrada)
        
        if asignado_a:
            queryset = queryset.filter(asignado_a_id=asignado_a)
        
        return queryset.select_related('asignado_a', 'creado_por')
    
    def perform_create(self, serializer):
        """Asociar tarea al usuario creador y su empresa."""
        user = self.request.user
        empresa_id = getattr(user, 'empresa_id', None)

        if not empresa_id:
            with connection.cursor() as cursor:
                cursor.execute("SELECT id FROM empresa LIMIT 1")
                row = cursor.fetchone()
                empresa_id = row[0] if row else None

        if not empresa_id:
            raise serializers.ValidationError('No existe una empresa válida para crear la tarea')

        serializer.save(creado_por=user, empresa_id=empresa_id)
    
    @action(detail=True, methods=['post'])
    def completar(self, request, pk=None):
        """Marcar tarea como completada."""
        tarea = self.get_object()
        
        if tarea.estado == Tarea.ESTADO_COMPLETADA:
            return Response(
                {'error': 'La tarea ya está completada'},
                status=status.HTTP_400_BAD_REQUEST
            )
            
        tarea.estado = Tarea.ESTADO_COMPLETADA
        tarea.completada_el = timezone.now()
        tarea.progreso = 100
        tarea.save()
        
        return Response({'status': 'tarea completada'})

    @action(detail=False, methods=['get'])
    def me(self, request):
        """Devuelve las tareas asignadas al usuario logueado o perfil vinculado."""
        try:
            user = request.user
            # Intentar obtener el empleado vinculado por email y empresa
            from apps.hr.models.empleado import Empleado
            empleado = Empleado.objects.filter(email=user.email, empresa_id=user.empresa_id).first()
            
            # Las tareas en Tarea.modelo están asignadas a User (asignado_a)
            # pero filtramos por empresa para seguridad.
            queryset = self.get_queryset().filter(asignado_a=user)
            serializer = self.get_serializer(queryset, many=True)
            return Response(serializer.data)
        except Exception as e:
            logger.error(f"Error en TareaViewSet.me: {str(e)}")
            return Response([], status=status.HTTP_200_OK)
    
    @action(detail=True, methods=['post'])
    def iniciar(self, request, pk=None):
        """Marcar tarea como en progreso."""
        tarea = self.get_object()
        
        if tarea.estado != Tarea.ESTADO_PENDIENTE:
            return Response(
                {'error': f'La tarea ya está en estado {tarea.estado}'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        tarea.estado = Tarea.ESTADO_EN_PROGRESO
        tarea.save()
        
        serializer = self.get_serializer(tarea)
        return Response(serializer.data)


class DocumentoViewSet(viewsets.ModelViewSet):
    """ViewSet para gestionar documentos."""
    
    queryset = Documento.objects.all()
    serializer_class = DocumentoSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        """Filtrar documentos por usuario y empresa."""
        user = self.request.user
        queryset = super().get_queryset()
        
        # Superadmin no filtra por empresa si no tiene empresa_id
        is_superadmin = user.roles.filter(nombre='superadmin').exists()
        
        # Filtros de query params
        tipo = self.request.query_params.get('tipo')
        empleado_id = self.request.query_params.get('empleadoId')
        
        # Multitenancy
        # Si no es superadmin, aplicar multitenancy estricto
        if not is_superadmin:
            if getattr(user, 'empresa_id', None):
                queryset = queryset.filter(empresa_id=user.empresa_id)
            else:
                return queryset.none()

        # Filtro por roles
        # Admin RRHH, managers y AUDITORES ven todas las de su empresa
        if user.roles.filter(nombre__in=['admin_rrhh', 'manager', 'auditor']).exists():
            pass
        # Empleados solo ven los suyos
        elif hasattr(user, 'empleado'):
            queryset = queryset.filter(empleado=user.empleado)
        # Búsqueda por email si no tiene atributo 'empleado'
        else:
            queryset = queryset.filter(empleado__email=user.email)
        
        # Aplicar filtros adicionales
        if tipo:
            queryset = queryset.filter(tipo=tipo)
        
        if empleado_id:
            queryset = queryset.filter(empleado_id=empleado_id)
        
        return queryset.select_related('empleado', 'empresa', 'subido_por')

    @action(detail=False, methods=['get'], url_path='me')
    def me(self, request):
        """Devuelve los documentos del empleado logueado."""
        try:
            user = request.user
            from apps.hr.models.empleado import Empleado
            # Búsqueda robusta del perfil del empleado vinculado
            empleado = Empleado.objects.filter(email=user.email, empresa_id=user.empresa_id).first()
            
            if not empleado:
                return Response([], status=status.HTTP_200_OK)
            
            queryset = self.get_queryset().filter(empleado=empleado)
            serializer = self.get_serializer(queryset, many=True)
            return Response(serializer.data)
        except Exception as e:
            logger.error(f"Error en DocumentoViewSet.me: {str(e)}")
            return Response([], status=status.HTTP_200_OK)
    
    def perform_create(self, serializer):
        """Asociar documento al usuario que lo sube y su empresa."""
        user = self.request.user
        empresa_id = getattr(user, 'empresa_id', None)
        serializer.save(subido_por=user, empresa_id=empresa_id)
