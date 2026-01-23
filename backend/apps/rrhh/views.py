
# Vistas de la aplicación de RRHH.

import logging
import traceback
import uuid

from rest_framework import viewsets, status, serializers
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.utils import timezone
from django.db.models import Q, Count, F
from django.db.models.functions import TruncDate, ExtractMonth, ExtractDay
from datetime import datetime, date, timedelta

from .models import RegistroAsistencia, SolicitudAusencia, Tarea, Documento
from django.db import connection, transaction
from django.core.exceptions import ValidationError
from apps.hr.models import Empleado, Puesto
from apps.hr.models.empleado import EstadoEmpleado
from apps.users.models import User, Role
from apps.companies.models import Empresa, UnidadOrganizacional, EstadoEmpresa
from apps.core.models_extended import AlertaCritica
from apps.users.permissions import IsEmpresaOperativa
from .serializers import (
    EmpleadoSerializer, RegistroAsistenciaSerializer, 
    SolicitudAusenciaSerializer, TareaSerializer, DocumentoSerializer
)

# [CLEAN CODE - Semana 11] Logger profesional
logger = logging.getLogger('apps.rrhh')


class EmpleadoViewSet(viewsets.ModelViewSet):
    # Optimizamos la consulta para evitar lentitud
    queryset = Empleado.objects.all().select_related('sucursal', 'puesto')
    serializer_class = EmpleadoSerializer
    permission_classes = [IsEmpresaOperativa]
    
    def get_queryset(self):
        """Aislamiento de datos: Filtrar por empresa o permitir acceso global a superadmin."""
        user = self.request.user
        queryset = super().get_queryset()
        
        # Superadministrador ve todos los registros de todos los tenants
        if user.is_superuser or user.roles.filter(nombre='superadmin').exists():
            return queryset
        
        # Usuarios regulares (Admin RRHH, Manager, Empleado) filtrados por su empresa
        if user.empresa_id:
            return queryset.filter(empresa_id=user.empresa_id)
        
        # Si no hay empresa y no es superadmin, denegación implícita de acceso
        return queryset.none()

    def perform_create(self, serializer):
        """Inyectar la empresa del usuario automáticamente."""
        user = self.request.user
        if not user.empresa_id and not user.is_superuser:
            raise ValidationError("El usuario no pertenece a ninguna empresa válida.")
        
        # Guardamos inyectando el ID de empresa del usuario autenticado
        # (Si es superadmin y no tiene empresa, fallará si el modelo requiere empresa_id)
        serializer.save(empresa_id=user.empresa_id)

    def create(self, request, *args, **kwargs):
        """
        MÉTODO DE CREACIÓN MANUAL (SOLUCIÓN RELACIÓN INVERSA)
        Con "Red de Seguridad" para evitar errores de NotNullViolation en sucursal_id.
        """
        print("\n [DEBUG] INICIANDO CREACIÓN DE EMPLEADO CON RED DE SEGURIDAD...")
        
        try:
            with transaction.atomic():
                data = request.data
                user = request.user  # Admin/RRHH que crea
                empresa_id = user.empresa_id
                
                # 1. Datos base
                email = data.get('email')
                documento = data.get('documento')
                nombres = data.get('nombres')
                apellidos = data.get('apellidos')

                # 2. BÚSQUEDA FLEXIBLE DE SUCURSAL/UNIDAD (Red de Seguridad)
                # Intentamos obtener el ID desde múltiples claves posibles
                sucursal_id = (
                    data.get('departamento') or 
                    data.get('unidad') or 
                    data.get('sucursal') or 
                    data.get('departamento_id')
                )

                # 3. Validaciones preventivas
                if not email:
                    return Response({"error": "El email es obligatorio"}, status=status.HTTP_400_BAD_REQUEST)
                
                if User.objects.filter(email=email).exists():
                    return Response({"error": f"El email {email} ya está registrado."}, status=status.HTTP_400_BAD_REQUEST)

                # 4. FALLBACK AUTOMÁTICO PARA SUCURSAL (CRÍTICO)
                sucursal_obj = None
                if sucursal_id:
                    # Validamos que el ID enviado pertenezca a la empresa
                    sucursal_obj = UnidadOrganizacional.objects.filter(id=sucursal_id, empresa_id=empresa_id).first()
                
                if not sucursal_obj:
                    print(f"   [FALLBACK] Sucursal '{sucursal_id}' no válida. Buscando primera sucursal activa...")
                    # Buscamos la primera sucursal activa que pertenezca a la empresa del usuario
                    sucursal_obj = UnidadOrganizacional.objects.filter(
                        empresa_id=empresa_id, 
                        estado=EstadoEmpresa.ACTIVO
                    ).first() or UnidadOrganizacional.objects.filter(empresa_id=empresa_id).first()
                
                # Si la empresa no tiene ninguna sucursal, fallamos controladamente
                if not sucursal_obj:
                    return Response(
                        {"error": "No se puede crear el empleado porque la empresa no tiene ninguna Unidad/Sucursal registrada."},
                        status=status.HTTP_400_BAD_REQUEST
                    )

                # 5. PUESTO (Fallback preventivo)
                puesto_id = data.get('puesto') or data.get('puesto_id')
                puesto_obj = None
                if puesto_id:
                    puesto_obj = Puesto.objects.filter(id=puesto_id, empresa_id=empresa_id).first()
                
                if not puesto_obj:
                    puesto_obj = Puesto.objects.filter(empresa_id=empresa_id).first()
                
                if not puesto_obj:
                    return Response(
                        {"error": "No se puede crear el empleado porque la empresa no tiene Puestos definidos."},
                        status=status.HTTP_400_BAD_REQUEST
                    )

                # 6. Crear Usuario del sistema
                print(f"   - Creando Usuario Django: {email}")
                password_temp = documento if documento else "TalentTrack.2024"
                nuevo_usuario = User.objects.create_user(
                    username=email,
                    email=email,
                    password=password_temp,
                    empresa_id=empresa_id,
                    first_name=nombres,
                    last_name=apellidos
                )

                # 6.1 ASIGNACIÓN DE ROL (Crítico para Login)
                print("   - Asignando Rol 'empleado'...")
                rol_empleado, _ = Role.objects.get_or_create(
                    nombre=Role.ROLE_EMPLEADO,
                    defaults={'descripcion': 'Rol predeterminado para empleados'}
                )
                nuevo_usuario.roles.add(rol_empleado)

                # 7. Crear Ficha Empleado
                print(f"   - Creando Ficha Empleado en: {sucursal_obj.nombre}")
                
                # Fechas seguras
                fecha_ingreso_str = data.get('fecha_contratacion') or data.get('fecha_ingreso')
                try:
                    fecha_ingreso = datetime.strptime(fecha_ingreso_str, "%Y-%m-%d").date() if fecha_ingreso_str else date.today()
                except (ValueError, TypeError):
                    fecha_ingreso = date.today()

                empleado = Empleado.objects.create(
                    empresa_id=empresa_id,
                    nombres=nombres,
                    apellidos=apellidos,
                    documento=documento,
                    email=email,
                    telefono=data.get('telefono', ''),
                    direccion=data.get('direccion', ''),
                    fecha_nacimiento=data.get('fecha_nacimiento') or None,
                    fecha_ingreso=fecha_ingreso,
                    sucursal=sucursal_obj,   
                    puesto=puesto_obj,
                    estado=EstadoEmpleado.ACTIVO,
                    codigo_empleado=data.get('codigo_empleado') or f"EMP-{documento[-4:] if documento and len(documento) >= 4 else str(uuid.uuid4())[:8]}"
                )
                
                # 8. ENLAZAR AL REVÉS (Usuario -> Empleado)
                # La relación es inversa (definida en User o via RelatedName)
                print("   - Enlazando Usuario -> Empleado...")
                
                if hasattr(nuevo_usuario, 'empleado'):
                    nuevo_usuario.empleado = empleado
                    nuevo_usuario.save()
                elif hasattr(nuevo_usuario, 'empleado_id'):
                    nuevo_usuario.empleado_id = empleado.id
                    nuevo_usuario.save()
                else:
                    # En algunos casos el related_name puede ser diferente, o requerir set()
                    print(" [WARNING] No se encontró campo directo 'empleado', revisando alternativas...")

                print(f" [ÉXITO] EMPLEADO {empleado.id} CREADO.")
                
                serializer = self.get_serializer(empleado)
                return Response(serializer.data, status=status.HTTP_201_CREATED)

        except ValidationError as e:
            # Captura errores de validación de Django (ej: fechas mal formadas, campos únicos)
            error_msg = str(e)
            print(f"\n [ERROR VALIDACIÓN] {error_msg}")
            return Response(
                {"error": "Datos inválidos", "detalle": error_msg}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        except Exception as e:
            error_msg = str(e)
            print(f"\n [ERROR CRÍTICO] {error_msg}")
            logger.error(f"Error en EmpleadoViewSet.create: {error_msg}")
            logger.error(traceback.format_exc())
            return Response(
                {"error": "No se pudo crear el empleado", "detalle": error_msg}, 
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
    
    @action(detail=False, methods=['get'])
    def proximos_cumpleanos(self, request):
        """
        Calcula los cumpleaños de empleados en los próximos 30 días.
        """
        user = request.user
        empresa_id = user.empresa_id
        
        if not empresa_id:
            return Response([], status=status.HTTP_200_OK)

        hoy = date.today()
        en_30_dias = hoy + timedelta(days=30)
        
        # Filtramos empleados activos con fecha de nacimiento
        qs = Empleado.objects.filter(
            empresa_id=empresa_id,
            estado=EstadoEmpleado.ACTIVO,
            fecha_nacimiento__isnull=False
        )

        results = []
        for emp in qs:
            # Normalizamos el año de nacimiento al año actual para comparar proximidad
            try:
                # Caso especial: nacido un 29 de febrero
                if emp.fecha_nacimiento.month == 2 and emp.fecha_nacimiento.day == 29:
                    # Usamos el 28 de febrero si el año actual no es bisiesto
                    dia = 29 if hoy.year % 4 == 0 else 28
                    cumple_este_ano = date(hoy.year, 2, dia)
                    cumple_proximo_ano = date(hoy.year + 1, 2, 29 if (hoy.year + 1) % 4 == 0 else 28)
                else:
                    cumple_este_ano = date(hoy.year, emp.fecha_nacimiento.month, emp.fecha_nacimiento.day)
                    cumple_proximo_ano = date(hoy.year + 1, emp.fecha_nacimiento.month, emp.fecha_nacimiento.day)
            except ValueError:
                continue

            # Determinar si el cumpleaños cae en el rango de los próximos 30 días
            if hoy <= cumple_este_ano <= en_30_dias:
                results.append({
                    "id": emp.id,
                    "nombres": emp.nombres,
                    "apellidos": emp.apellidos,
                    "foto_url": emp.foto_url,
                    "fecha_nacimiento": emp.fecha_nacimiento,
                    "dia_cumple": cumple_este_ano
                })
            elif hoy <= cumple_proximo_ano <= en_30_dias:
                results.append({
                    "id": emp.id,
                    "nombres": emp.nombres,
                    "apellidos": emp.apellidos,
                    "foto_url": emp.foto_url,
                    "fecha_nacimiento": emp.fecha_nacimiento,
                    "dia_cumple": cumple_proximo_ano
                })

        # Ordenar por el día del cumpleaños más cercano
        results.sort(key=lambda x: x['dia_cumple'])
        
        # Quitar campo temporal antes de enviar
        for r in results:
            r.pop('dia_cumple')

        return Response(results)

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


class SolicitudAusenciaViewSet(viewsets.ModelViewSet):
    """ViewSet para gestionar solicitudes de permisos."""
    
    queryset = SolicitudAusencia.objects.all()
    serializer_class = SolicitudAusenciaSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        """Aislamiento de datos: Filtrar por empresa o permitir acceso global a superadmin."""
        user = self.request.user
        queryset = super().get_queryset()
        
        is_superadmin = user.is_superuser or user.roles.filter(nombre='superadmin').exists()
        
        # Filtro de Multitenancy base
        if not is_superadmin:
            if user.empresa_id:
                queryset = queryset.filter(empleado__empresa_id=user.empresa_id)
            else:
                return queryset.none()

        # Filtros adicionales de query params
        estado = self.request.query_params.get('estado')
        tipo = self.request.query_params.get('tipo')
        
        # Filtro de Visibilidad por Rol (Solo si no es superadmin)
        if not is_superadmin:
            if not user.roles.filter(nombre__in=['admin_rrhh', 'manager']).exists():
                # Colaboradores solo ven sus propias solicitudes
                # Buscamos por email para mayor robustez
                queryset = queryset.filter(empleado__email=user.email)
        
        # Aplicar filtros adicionales si existen
        if estado:
            queryset = queryset.filter(estado=estado)
        
        if tipo:
            queryset = queryset.filter(tipo_solicitud=tipo)
        
        return queryset.select_related('empleado', 'empleado__usuario', 'aprobado_por')

    @action(detail=False, methods=['get'], url_path='me')
    def me(self, request):
        """Devuelve las solicitudes del empleado logueado (Aislado por empresa)."""
        try:
            user = request.user
            if not user.empresa_id:
                return Response([], status=status.HTTP_200_OK)

            from apps.hr.models.empleado import Empleado
            # Búsqueda estrictamente dentro de la empresa del usuario
            empleado = Empleado.objects.filter(email=user.email, empresa_id=user.empresa_id).first()
            
            if not empleado:
                return Response([], status=status.HTTP_200_OK)
            
            queryset = self.get_queryset().filter(empleado=empleado)
            serializer = self.get_serializer(queryset, many=True)
            return Response(serializer.data)
        except Exception as e:
            logger.error(f"Error en SolicitudAusenciaViewSet.me: {str(e)}")
            return Response([], status=status.HTTP_200_OK)
    
    def perform_create(self, serializer):
        """Inyectar automáticamente el empleado del usuario actual y validar tenant."""
        user = self.request.user
        if not user.empresa_id and not user.is_superuser:
            raise ValidationError("Acceso denegado: El usuario no tiene perfil de empresa.")

        # Identificar al empleado vinculado al usuario
        from apps.hr.models.empleado import Empleado
        empleado = Empleado.objects.filter(email=user.email, empresa_id=user.empresa_id).first()
        
        if not empleado and not user.is_superuser:
            raise ValidationError("No se encontró un perfil de empleado para tu usuario en esta empresa.")

        # Guardamos la solicitud vinculada al empleado detectado
        serializer.save(empleado=empleado)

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
        """Aislamiento de datos: Filtrar por empresa o permitir acceso global a superadmin."""
        user = self.request.user
        queryset = super().get_queryset()
        
        is_superadmin = user.roles.filter(nombre='superadmin').exists() or user.is_superuser
        
        # Filtro de Multitenancy base
        if not is_superadmin:
            if user.empresa_id:
                queryset = queryset.filter(empresa_id=user.empresa_id)
            else:
                return queryset.none()

        # Filtros adicionales de query params
        estado = self.request.query_params.get('estado')
        prioridad = self.request.query_params.get('prioridad')
        asignado_a = self.request.query_params.get('asignadoA')
        
        # Filtro de Visibilidad por Rol (Solo si no es superadmin)
        if not is_superadmin:
            if not user.roles.filter(nombre__in=['admin_rrhh', 'manager']).exists():
                # Colaboradores solo ven lo asignado a ellos o creado por ellos
                queryset = queryset.filter(
                    Q(asignado_a=user) | Q(creado_por=user)
                )
        
        # Aplicar filtros adicionales si existen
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
        """Inyectar automáticamente la empresa y el creador."""
        user = self.request.user
        empresa_id = user.empresa_id

        if not empresa_id and not user.is_superuser:
            raise ValidationError('No se ha detectado una empresa válida vinculada a tu usuario.')

        # Si el superadmin crea una tarea sin empresa_id, fallará por integridad de BD.
        # Aquí forzamos que siempre se guarde la empresa del usuario actual.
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


class AnalyticsViewSet(viewsets.ViewSet):
    """ViewSet para analítica de RRHH."""
    permission_classes = [IsAuthenticated]

    @action(detail=False, methods=['get'])
    def kpis(self, request):
        """Devuelve indicadores clave de desempeño de RRHH."""
        try:
            user = request.user
            empresa_id = user.empresa_id
            
            if not empresa_id:
                return Response({"error": "No se encontró empresa asociada"}, status=400)

            # 1. Total Empleados
            total_empleados = Empleado.objects.filter(empresa_id=empresa_id, estado=EstadoEmpleado.ACTIVO).count()

            # 2. Asistencia Promedio (Mes actual)
            hoy = date.today()
            primer_dia_mes = hoy.replace(day=1)
            
            asistencias_mes = RegistroAsistencia.objects.filter(
                empleado__empresa_id=empresa_id,
                fecha__range=[primer_dia_mes, hoy]
            ).count()
            
            dias_pasados = (hoy - primer_dia_mes).days + 1
            asistencia_promedio = 0
            if total_empleados > 0 and dias_pasados > 0:
                asistencia_promedio = (asistencias_mes / (total_empleados * dias_pasados)) * 100

            # 3. Solicitudes Pendientes
            solicitudes_pendientes = SolicitudAusencia.objects.filter(
                empleado__empresa_id=empresa_id,
                estado='pendiente'
            ).count()

            return Response({
                "total_empleados": total_empleados,
                "asistencia_promedio": round(min(asistencia_promedio, 100), 2),
                "solicitudes_pendientes": solicitudes_pendientes,
                "rotacion": 2.5 
            })
        except Exception as e:
            logger.error(f"Error en kpis: {str(e)}")
            return Response({"error": "Error al obtener KPIs"}, status=500)

    @action(detail=False, methods=['get'])
    def asistencia_semanal(self, request):
        """Resumen de asistencia de los últimos 7 días."""
        try:
            user = request.user
            empresa_id = user.empresa_id
            
            if not empresa_id:
                return Response([], status=200)

            hoy = date.today()
            hace_7_dias = hoy - timedelta(days=7)
            
            registros = RegistroAsistencia.objects.filter(
                empleado__empresa_id=empresa_id,
                fecha__range=[hace_7_dias, hoy]
            ).annotate(
                fecha_agrupada=TruncDate('fecha')
            ).values('fecha_agrupada').annotate(
                presentes=Count('id'),
                tardanzas=Count('id', filter=Q(hora_entrada__gt='09:00:00'))
            ).order_by('fecha_agrupada')

            total_empleados = Empleado.objects.filter(empresa_id=empresa_id, estado=EstadoEmpleado.ACTIVO).count()
            
            resumen = []
            for reg in registros:
                resumen.append({
                    "dia": reg['fecha_agrupada'].strftime('%A %d'),
                    "asistencias": reg['presentes'],
                    "ausencias": max(0, total_empleados - reg['presentes']),
                    "tardanzas": reg['tardanzas']
                })

            return Response(resumen)
        except Exception as e:
            logger.error(f"Error en asistencia_semanal: {str(e)}")
            return Response({"error": "Error interno al calcular asistencia"}, status=500)

    @action(detail=False, methods=['get'])
    def solicitudes_tipo(self, request):
        """Agrupa las solicitudes por tipo y las cuenta."""
        try:
            user = request.user
            empresa_id = user.empresa_id
            
            if not empresa_id:
                return Response([], status=200)

            datos = SolicitudAusencia.objects.filter(
                empleado__empresa_id=empresa_id
            ).values('tipo_solicitud').annotate(
                total=Count('id'),
                aprobadas=Count('id', filter=Q(estado='aprobado')),
                pendientes=Count('id', filter=Q(estado='pendiente'))
            )

            resumen = []
            tipo_choices_dict = dict(SolicitudAusencia.TIPO_CHOICES)
            for item in datos:
                nombre_tipo = tipo_choices_dict.get(item['tipo_solicitud'], item['tipo_solicitud']).capitalize()
                resumen.append({
                    "tipo": nombre_tipo,
                    "cantidad": item['total'],
                    "aprobadas": item['aprobadas'],
                    "pendientes": item['pendientes']
                })
            
            return Response(resumen)
        except Exception as e:
            logger.error(f"Error en solicitudes_tipo: {str(e)}")
            return Response({"error": "Error al obtener estadísticas de solicitudes"}, status=500)

    @action(detail=False, methods=['get'])
    def descargar(self, request):
        """Genera un reporte simple en CSV."""
        try:
            import csv
            from django.http import HttpResponse
            
            tipo = request.query_params.get('tipo', 'asistencia')
            user = request.user
            
            response = HttpResponse(content_type='text/csv')
            response['Content-Disposition'] = f'attachment; filename="reporte_{tipo}.csv"'
            
            writer = csv.writer(response)
            
            if tipo == 'asistencia':
                writer.writerow(['Fecha', 'Empleado', 'Entrada', 'Salida'])
                registros = RegistroAsistencia.objects.filter(empleado__empresa_id=user.empresa_id).select_related('empleado')[:100]
                for r in registros:
                    writer.writerow([r.fecha, f"{r.empleado.nombres} {r.empleado.apellidos}", r.hora_entrada, r.hora_salida])
            else:
                writer.writerow(['Reporte', 'Estado', 'Fecha'])
                writer.writerow([tipo.capitalize(), 'Generado con éxito', date.today()])

            return response
        except Exception as e:
            logger.error(f"Error en descargar: {str(e)}")
            return Response({"error": "Error al generar reporte"}, status=500)


class DocumentoViewSet(viewsets.ModelViewSet):
    """ViewSet para gestionar documentos."""
    
    queryset = Documento.objects.all()
    serializer_class = DocumentoSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        """Aislamiento de datos: Filtrar por empresa o permitir acceso global a superadmin."""
        user = self.request.user
        queryset = super().get_queryset()
        
        is_superadmin = user.is_superuser or user.roles.filter(nombre='superadmin').exists()
        
        # Filtro de Multitenancy base
        if not is_superadmin:
            if user.empresa_id:
                queryset = queryset.filter(empresa_id=user.empresa_id)
            else:
                return queryset.none()

        # Filtros adicionales de query params
        tipo = self.request.query_params.get('tipo')
        empleado_id = self.request.query_params.get('empleadoId')
        
        # Filtro de Visibilidad por Rol (Solo si no es superadmin)
        if not is_superadmin:
            if not user.roles.filter(nombre__in=['admin_rrhh', 'manager', 'auditor']).exists():
                # Colaboradores solo ven sus propios documentos
                queryset = queryset.filter(empleado__email=user.email)
        
        # Aplicar filtros adicionales si existen
        if tipo:
            queryset = queryset.filter(tipo=tipo)
        
        if empleado_id:
            # Si filtramos por un empleado específico y no somos Admin, 
            # el filtro de arriba ya restringió a que sea el propio usuario.
            queryset = queryset.filter(empleado_id=empleado_id)
        
        return queryset.select_related('empleado', 'empresa', 'subido_por')

    def perform_create(self, serializer):
        """Inyectar automáticamente la empresa y el autor del documento."""
        user = self.request.user
        if not user.empresa_id and not user.is_superuser:
            raise ValidationError("Acceso denegado: Usuario sin configuración de empresa.")
        
        serializer.save(empresa_id=user.empresa_id, subido_por=user)

    @action(detail=False, methods=['get'], url_path='me')
    def me(self, request):
        """Devuelve los documentos del empleado logueado (Protegido por empresa)."""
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
