"""
Vistas de la aplicación de usuarios.

=== CONCEPTOS APLICADOS ===
- Semana 5: API REST con Django REST Framework
- Semana 6: ORM optimizado con select_related/prefetch_related
- Semana 7: Autenticación JWT y permisos
- Semana 10: Performance (queries optimizadas)
- Semana 11: Clean Code (logging, documentación)
"""
import logging

from django.contrib.auth import get_user_model
from django.db.models import Prefetch
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.views import TokenObtainPairView

from .models import Role, UserRole, EstadoUsuario
from .models_extended import RolPermiso
from .serializers import (
    UserSerializer,
    RoleSerializer,
    UserRoleSerializer,
    CustomTokenObtainPairSerializer,
)
from .permissions import IsSuperAdmin, IsSuperAdminOrEmpresaAdmin

# [CLEAN CODE - Semana 11] Logger profesional en lugar de print()
logger = logging.getLogger('apps.users')

User = get_user_model()


class UserViewSet(viewsets.ModelViewSet):
    """
    ViewSet para gestión de usuarios.
    
    [PERFORMANCE - Semana 10] Queries optimizadas:
    - select_related: Para relaciones ForeignKey (1 query adicional)
    - prefetch_related: Para relaciones ManyToMany (1 query adicional)
    
    Sin optimizar: 1 + N queries (N = número de usuarios)
    Optimizado: 3 queries siempre (constante)
    """
    # [PERFORMANCE] Optimización de queries N+1
    # Nota: empresa_id es un campo simple, no FK; no se usa select_related aquí.
    queryset = User.objects.prefetch_related(
        'roles',  # Trae los roles en 1 query adicional
        Prefetch(
            'usuario_roles',
            queryset=UserRole.objects.select_related('rol'),
        ),
    ).order_by("-creado_el")
    
    serializer_class = UserSerializer
    permission_classes = [IsSuperAdminOrEmpresaAdmin]

    def get_queryset(self):
        """
        Filtra usuarios según el rol del usuario autenticado.
        
        - SuperAdmin: Ve todos los usuarios del sistema
        - Otros roles: Solo ven usuarios de su empresa
        """
        user = self.request.user
        qs = super().get_queryset()
        
        # [PERFORMANCE] Cachear la verificación de rol para evitar queries repetidas
        # Rol SUPERADMIN identificado por nombre, sin constante en modelo
        es_superadmin = user.roles.filter(nombre="SUPERADMIN").exists()
        
        if es_superadmin:
            logger.debug(f"Usuario {user.email} (superadmin) accediendo a todos los usuarios")
            return qs
        if user.empresa_id:
            logger.debug(f"Usuario {user.email} accediendo a usuarios de empresa {user.empresa_id}")
            return qs.filter(empresa_id=user.empresa_id)
        
        logger.warning(f"Usuario {user.email} sin empresa asignada, retornando queryset vacío")
        return qs.none()

    def create(self, request, *args, **kwargs):
        """Crear usuario y asignarle rol si se especifica."""
        rol_nombre = request.data.pop('rol', None) if isinstance(request.data, dict) else None
        
        response = super().create(request, *args, **kwargs)
        
        # Si se especificó un rol, asignarlo
        if rol_nombre and response.status_code == status.HTTP_201_CREATED:
            user = User.objects.get(pk=response.data['id'])
            try:
                role, _ = Role.objects.get_or_create(
                    nombre=rol_nombre,
                    defaults={'descripcion': f'Rol de {rol_nombre}'}
                )
                UserRole.objects.get_or_create(usuario=user, rol=role)
                logger.info(f"Rol '{rol_nombre}' asignado a usuario {user.email}")
            except Exception as e:
                # [CLEAN CODE - Semana 11] Logging en lugar de print
                logger.error(f"Error al asignar rol a {user.email}: {e}", exc_info=True)
        
        return response

    def update(self, request, *args, **kwargs):
        """Actualizar usuario y cambiar rol si se especifica."""
        rol_nombre = request.data.pop('rol', None) if isinstance(request.data, dict) else None
        
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        
        response = super().update(request, *args, **kwargs)
        
        # Si se especificó un rol diferente, actualizarlo
        if rol_nombre:
            try:
                # Obtener o crear el nuevo rol
                new_role, _ = Role.objects.get_or_create(
                    nombre=rol_nombre,
                    defaults={'descripcion': f'Rol de {rol_nombre}'}
                )
                
                # Remover roles anteriores
                UserRole.objects.filter(usuario=instance).delete()
                
                # Asignar nuevo rol
                UserRole.objects.create(usuario=instance, rol=new_role)
                logger.info(f"Rol actualizado a '{rol_nombre}' para usuario {instance.email}")
            except Exception as e:
                # [CLEAN CODE - Semana 11] Logging en lugar de print
                logger.error(f"Error al actualizar rol de {instance.email}: {e}", exc_info=True)
        
        return response

    @action(detail=False, methods=["get"], permission_classes=[IsAuthenticated])
    def me(self, request):
        """
        Devuelve la información del usuario autenticado.
        
        [PERFORMANCE] Optimizamos para incluir el empleado relacionado
        y evitar queries adicionales.
        """
        # Recargar usuario optimizando solo la relación de roles
        user = User.objects.prefetch_related('roles').get(pk=request.user.pk)
        
        serializer = self.get_serializer(user)
        return Response(serializer.data)

    @action(detail=False, methods=["patch", "put"], permission_classes=[IsAuthenticated])
    def update_profile(self, request):
        """Actualiza la información del perfil del usuario autenticado."""
        user = request.user
        serializer = self.get_serializer(user, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=False, methods=["post"], permission_classes=[IsAuthenticated])
    def upload_avatar(self, request):
        """Sube o actualiza el avatar del usuario autenticado."""
        user = request.user
        if 'avatar' not in request.FILES:
            return Response(
                {"error": "No se proporcionó ningún archivo de imagen"},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Eliminar avatar anterior si existe
        if user.avatar:
            user.avatar.delete(save=False)
        
        user.avatar = request.FILES['avatar']
        user.save()
        
        serializer = self.get_serializer(user)
        return Response(serializer.data)

    @action(detail=False, methods=["delete"], permission_classes=[IsAuthenticated])
    def delete_avatar(self, request):
        """Elimina el avatar del usuario autenticado."""
        user = request.user
        if user.avatar:
            user.avatar.delete(save=True)
            return Response({"message": "Avatar eliminado exitosamente"})
        return Response(
            {"error": "El usuario no tiene avatar"},
            status=status.HTTP_404_NOT_FOUND
        )

    @action(detail=True, methods=["post"], permission_classes=[IsSuperAdminOrEmpresaAdmin])
    def assign_role(self, request, pk=None):
        user = self.get_object()
        role_id = request.data.get("role_id")
        if not role_id:
            return Response({"detail": "role_id es requerido"}, status=status.HTTP_400_BAD_REQUEST)

        try:
            role = Role.objects.get(pk=role_id)
        except Role.DoesNotExist:
            return Response({"detail": "Rol no encontrado"}, status=status.HTTP_404_NOT_FOUND)

        UserRole.objects.get_or_create(usuario=user, rol=role)
        return Response({"detail": "Rol asignado correctamente"})

    @action(detail=True, methods=["post"], permission_classes=[IsSuperAdminOrEmpresaAdmin])
    def remove_role(self, request, pk=None):
        user = self.get_object()
        role_id = request.data.get("role_id")
        if not role_id:
            return Response({"detail": "role_id es requerido"}, status=status.HTTP_400_BAD_REQUEST)

        deleted, _ = UserRole.objects.filter(usuario=user, rol_id=role_id).delete()
        if not deleted:
            return Response({"detail": "Relación no encontrada"}, status=status.HTTP_404_NOT_FOUND)
        return Response({"detail": "Rol removido correctamente"})

    @action(detail=True, methods=["post"], permission_classes=[IsSuperAdminOrEmpresaAdmin])
    def cambiar_estado(self, request, pk=None):
        """Cambiar estado del usuario (activo/bloqueado)."""
        user = self.get_object()
        nuevo_estado = request.data.get("estado")
        
        if nuevo_estado not in [EstadoUsuario.ACTIVO, EstadoUsuario.BLOQUEADO]:
            return Response(
                {"detail": "Estado inválido. Use 'activo' o 'bloqueado'"},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # No permitir auto-bloqueo
        if user.id == request.user.id and nuevo_estado == EstadoUsuario.BLOQUEADO:
            return Response(
                {"detail": "No puede bloquearse a sí mismo"},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        estado_anterior = user.estado
        user.estado = nuevo_estado
        user.is_active = (nuevo_estado == EstadoUsuario.ACTIVO)
        user.save()
        
        # Registrar en auditoría
        from apps.core.models import LogAuditoria
        LogAuditoria.objects.create(
            empresa_id=user.empresa_id,
            usuario_id=request.user.id,
            accion='cambio_estado_usuario',
            entidad='User',
            entidad_id=str(user.id),
            detalles={
                'estado_anterior': estado_anterior,
                'estado_nuevo': nuevo_estado,
                'usuario_afectado': user.email
            },
            ip=request.META.get('REMOTE_ADDR')
        )
        
        logger.info(f"Estado de usuario {user.email} cambiado de {estado_anterior} a {nuevo_estado} por {request.user.email}")
        
        return Response({
            "detail": f"Estado actualizado a {nuevo_estado}",
            "usuario": UserSerializer(user).data
        })

    @action(detail=False, methods=["get"], permission_classes=[IsSuperAdminOrEmpresaAdmin])
    def estadisticas(self, request):
        """Obtener estadísticas de usuarios."""
        qs = self.get_queryset()
        
        total = qs.count()
        activos = qs.filter(estado=EstadoUsuario.ACTIVO).count()
        bloqueados = qs.filter(estado=EstadoUsuario.BLOQUEADO).count()
        
        # Contar por rol
        from django.db.models import Count
        por_rol = UserRole.objects.filter(
            usuario__in=qs
        ).values('rol__nombre').annotate(count=Count('id'))
        
        return Response({
            'total': total,
            'activos': activos,
            'bloqueados': bloqueados,
            'por_rol': list(por_rol)
        })


class RoleViewSet(viewsets.ModelViewSet):
    queryset = Role.objects.all().order_by("id")
    serializer_class = RoleSerializer
    permission_classes = [IsSuperAdmin]

    @action(detail=False, methods=["get"], permission_classes=[IsSuperAdmin])
    def templates(self, request):
        """Devuelve plantillas de roles estándar con sus permisos base.

        Este endpoint está pensado para el panel de SuperAdmin, donde se
        necesita mostrar los roles recomendados para empresas clientes
        junto con los permisos que traen por defecto.
        """

        # Solo consideramos los roles estándar definidos en el modelo
        codigos_roles = [
            Role.ROLE_ADMIN_RRHH,
            Role.ROLE_MANAGER,
            Role.ROLE_EMPLEADO,
            Role.ROLE_AUDITOR,
        ]

        roles = (
            self.get_queryset()
            .filter(nombre__in=codigos_roles)
            .prefetch_related("rol_permisos__permiso")
        )

        plantillas = []
        for rol in roles:
            # Usamos la relación intermedia RolPermiso para obtener los
            # permisos asociados al rol de manera explícita.
            permisos_rel = RolPermiso.objects.filter(rol=rol).select_related("permiso")
            permisos = []
            for rel in permisos_rel:
                permiso = rel.permiso
                permisos.append(
                    {
                        "id": permiso.id,
                        "codigo": permiso.codigo,
                        "descripcion": permiso.descripcion,
                    }
                )

            plantillas.append(
                {
                    "id": rol.id,
                    "codigo": rol.nombre,
                    "nombre": rol.nombre,
                    "descripcion": rol.descripcion,
                    "permisos": permisos,
                    "permisos_count": len(permisos),
                }
            )

        return Response(plantillas)


class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer

    def post(self, request, *args, **kwargs):
        """Extiende el login JWT para registrar intentos y disparar alertas."""
        # Importación local para evitar dependencias circulares
        from apps.core.email_service import AlertaMonitor

        ip = request.META.get("REMOTE_ADDR", "")
        user_agent = request.META.get("HTTP_USER_AGENT", "")
        email = request.data.get("email") or ""

        response = super().post(request, *args, **kwargs)

        # Consideramos éxito si el status code es 200
        exitoso = response.status_code == status.HTTP_200_OK

        # Solo registramos si tenemos un email (campo de login)
        if email:
            razon_fallo = None if exitoso else f"status_{response.status_code}"
            # Delegamos el registro y la lógica de alertas al monitor
            AlertaMonitor.registrar_intento_login(
                email=email,
                ip=ip,
                exitoso=exitoso,
                user_agent=user_agent,
                razon_fallo=razon_fallo,
            )

        return response
