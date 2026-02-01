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
from django.contrib.auth.tokens import default_token_generator
from django.core.mail import send_mail
from django.db.models import Prefetch, Q
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView

from .models import Role, UserRole, EstadoUsuario
from apps.companies.models import EmpresaUsuario
from .models_extended import RolPermiso
from .serializers import (
    UserSerializer,
    RoleSerializer,
    UserRoleSerializer,
    CustomTokenObtainPairSerializer,
)
from .permissions import (
    IsSuperAdmin, 
    IsSuperAdminOrAdminRRHH, 
    IsSuperAdminOrAdminRRHHOrManager,
    IsAuditor
)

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
    permission_classes = [IsSuperAdminOrAdminRRHHOrManager | IsAuditor]

    def get_queryset(self):
        """
        Filtra usuarios según el rol del usuario autenticado.
        """
        user = self.request.user
        qs = super().get_queryset()
        
        # SuperAdmin y Auditor tienen visión GLOBAL
        es_global = user.is_superuser or user.roles.filter(
            nombre__in=[Role.ROLE_SUPERADMIN, Role.ROLE_AUDITOR]
        ).exists()
        
        if es_global:
            # [OPTIMIZACIÓN] Si es global, permitimos filtrar por empresa y rol
            empresa_id = self.request.query_params.get('empresa_id')
            role_id = self.request.query_params.get('role_id')
            
            if empresa_id:
                qs = qs.filter(empresa_id=empresa_id)
            
            if role_id:
                qs = qs.filter(roles__id=role_id)
                
            return qs
            
        if hasattr(user, 'empresa_id') and user.empresa_id:
            # logger.debug(f"Usuario {user.email} accediendo a usuarios de empresa {user.empresa_id}")
            return qs.filter(empresa_id=user.empresa_id)

        # Si no tiene empresa_id, intentar resolver por relación EmpresaUsuario
        if user.roles.filter(nombre__in=[Role.ROLE_ADMIN_RRHH, Role.ROLE_MANAGER]).exists():
            empresa_ids = list(
                EmpresaUsuario.objects.filter(usuario=user).values_list('empresa_id', flat=True)
            )
            if empresa_ids:
                return qs.filter(
                    Q(empresa_id__in=empresa_ids) | Q(empresa_usuarios__empresa_id__in=empresa_ids)
                ).distinct()
        
        print(f"[WARNING] Usuario {user.email} sin empresa y no es superadmin. Retornando vacío.")
        return qs.none()

    def create(self, request, *args, **kwargs):
        """Crear usuario y asignarle rol si se especifica."""
        # [FIX] NO usar pop() en request.data porque puede ser inmutable (QueryDict)
        rol_nombre = request.data.get('rol')
        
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
        # [FIX] NO usar pop() en request.data porque puede ser inmutable (QueryDict)
        rol_nombre = request.data.get('rol')
        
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

    @action(detail=True, methods=["post"], permission_classes=[IsSuperAdminOrAdminRRHH])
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

    @action(detail=True, methods=["post"], permission_classes=[IsSuperAdminOrAdminRRHH])
    def remove_role(self, request, pk=None):
        user = self.get_object()
        role_id = request.data.get("role_id")
        if not role_id:
            return Response({"detail": "role_id es requerido"}, status=status.HTTP_400_BAD_REQUEST)

        deleted, _ = UserRole.objects.filter(usuario=user, rol_id=role_id).delete()
        if not deleted:
            return Response({"detail": "Relación no encontrada"}, status=status.HTTP_404_NOT_FOUND)
        return Response({"detail": "Rol removido correctamente"})

    @action(detail=True, methods=["post"], permission_classes=[IsSuperAdminOrAdminRRHH])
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

    @action(detail=False, methods=["get"], permission_classes=[IsSuperAdminOrAdminRRHH])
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
    permission_classes = [IsSuperAdminOrAdminRRHH]

    def get_queryset(self):
        """Aislamiento de roles por empresa."""
        user = self.request.user
        if user.is_superuser or user.roles.filter(nombre='superadmin').exists():
            return Role.objects.all().order_by("id")
        
        from django.db.models import Q
        return Role.objects.filter(
            Q(empresa_id=user.empresa_id) | Q(empresa_id__isnull=True)
        ).order_by("id")

    @action(detail=False, methods=["get"], permission_classes=[IsAuthenticated])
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


class PasswordResetRequestView(APIView):
    """
    Vista para solicitar la recuperación de contraseña.
    Genera un token seguro y envía un link por email.
    """
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get('email')
        if not email:
            return Response(
                {"error": "El correo electrónico es requerido."}, 
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            user = User.objects.get(email=email)
            
            # Generar token seguro y ID codificado
            token = default_token_generator.make_token(user)
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            
            # Construir el link (Frontend URL)
            reset_url = f"http://localhost:5173/reset-password/{uid}/{token}"
            
            # Contenido del correo
            subject = "Recuperación de Contraseña - TalentTrack"
            message = (
                f"Hola {user.first_name or user.email},\n\n"
                f"Has solicitado restablecer tu contraseña en TalentTrack.\n"
                f"Haz clic en el enlace a continuación para continuar:\n\n"
                f"{reset_url}\n\n"
                f"Si no solicitaste este cambio, puedes ignorar este correo de forma segura.\n"
                f"El enlace expirará en 24 horas por motivos de seguridad."
            )
            
            # Enviar correo (usará el backend configurado en settings.py)
            send_mail(
                subject,
                message,
                None,  # Usa EMAIL_HOST_USER por defecto
                [email],
                fail_silently=False,
            )
            logger.info(f"Email de recuperación enviado a: {email}")

        except User.DoesNotExist:
            # Por seguridad (prevención de enumeración de usuarios), 
            # respondemos 200 OK aunque el usuario no exista.
            logger.warning(f"Solicitud de recuperación para email no registrado: {email}")
            
        return Response({
            "message": "Si el correo electrónico existe en nuestra base de datos, recibirás un enlace de recuperación en unos minutos."
        }, status=status.HTTP_200_OK)


class PasswordResetConfirmView(APIView):
    """
    Vista para confirmar el restablecimiento de contraseña.
    Valida el token y el UID, y actualiza la contraseña del usuario.
    """
    permission_classes = [AllowAny]

    def post(self, request):
        uidb64 = request.data.get('uidb64')
        token = request.data.get('token')
        password = request.data.get('password')

        if not all([uidb64, token, password]):
            return Response(
                {"error": "Todos los campos son obligatorios (uidb64, token, password)."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            # Decodificar UID y buscar usuario
            uid = force_str(urlsafe_base64_decode(uidb64))
            user = User.objects.get(pk=uid)
        except (TypeError, ValueError, OverflowError, User.DoesNotExist):
            user = None

        if user is not None and default_token_generator.check_token(user, token):
            # El token es válido, cambiar contraseña
            user.set_password(password)
            user.save()
            logger.info(f"Contraseña restablecida exitosamente para el usuario: {user.email}")
            return Response(
                {"message": "Tu contraseña ha sido restablecida con éxito. Ya puedes iniciar sesión."},
                status=status.HTTP_200_OK
            )
        else:
            logger.warning(f"Intento fallido de restablecimiento de contraseña con token inválido para uid: {uidb64}")
            return Response(
                {"error": "El enlace de recuperación es inválido o ha expirado."},
                status=status.HTTP_400_BAD_REQUEST
            )
