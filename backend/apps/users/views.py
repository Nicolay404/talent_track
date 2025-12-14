from django.contrib.auth import get_user_model
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.views import TokenObtainPairView

from .models import Role, UserRole
from .serializers import UserSerializer, RoleSerializer, UserRoleSerializer, CustomTokenObtainPairSerializer
from .permissions import IsSuperAdmin, IsSuperAdminOrEmpresaAdmin


User = get_user_model()


class UserViewSet(viewsets.ModelViewSet):
	queryset = User.objects.all().order_by("-creado_el")
	serializer_class = UserSerializer
	permission_classes = [IsSuperAdminOrEmpresaAdmin]

	def get_queryset(self):
		user = self.request.user
		qs = super().get_queryset()
		# SuperAdmin ve todos; otros solo usuarios de su empresa
		if user.roles.filter(nombre=Role.ROLE_SUPERADMIN).exists():
			return qs
		if user.empresa_id:
			return qs.filter(empresa_id=user.empresa_id)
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
					empresa=None,
					nombre=rol_nombre,
					defaults={'descripcion': f'Rol de {rol_nombre}'}
				)
				UserRole.objects.get_or_create(usuario=user, rol=role)
			except Exception as e:
				print(f"Error al asignar rol: {e}")
		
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
					empresa=None,
					nombre=rol_nombre,
					defaults={'descripcion': f'Rol de {rol_nombre}'}
				)
				
				# Remover roles anteriores
				UserRole.objects.filter(usuario=instance).delete()
				
				# Asignar nuevo rol
				UserRole.objects.create(usuario=instance, rol=new_role)
			except Exception as e:
				print(f"Error al actualizar rol: {e}")
		
		return response

	@action(detail=False, methods=["get"], permission_classes=[IsAuthenticated])
	def me(self, request):
		"""Devuelve la información del usuario autenticado."""
		serializer = self.get_serializer(request.user)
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


class RoleViewSet(viewsets.ModelViewSet):
	queryset = Role.objects.all().order_by("id")
	serializer_class = RoleSerializer
	permission_classes = [IsSuperAdmin]


class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer


