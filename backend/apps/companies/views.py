from apps.core.models import LogAuditoria
from django.contrib.auth import get_user_model
from django.db import transaction
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.users.models import Role, UserRole
from apps.users.permissions import IsSuperAdmin, IsSuperAdminOrEmpresaAdmin
from .models import Empresa, UnidadOrganizacional, EstadoEmpresa, EmpresaUsuario
from .serializers import EmpresaSerializer, UnidadOrganizacionalSerializer


User = get_user_model()


class EmpresaViewSet(viewsets.ModelViewSet):

	queryset = Empresa.objects.all().order_by("-fecha_creacion")
	serializer_class = EmpresaSerializer
	permission_classes = [IsSuperAdmin]

	def update(self, request, *args, **kwargs):
		response = super().update(request, *args, **kwargs)
		empresa = self.get_object()
		LogAuditoria.objects.create(
			empresa_id=empresa.id,
			usuario_id=request.user.id,
			accion="MODIFICAR_EMPRESA",
			entidad="Empresa",
			entidad_id=str(empresa.id),
			detalles={"cambios": request.data},
			ip=request.META.get("REMOTE_ADDR"),
		)
		return response

	def create(self, request, *args, **kwargs):
		"""Crear empresa y su administrador de RRHH (obligatorio)."""
		admin_data = request.data.get("admin_rrhh")
		if not admin_data or not admin_data.get("email") or not admin_data.get("password"):
			return Response(
				{"detail": "El bloque 'admin_rrhh' con email y password es obligatorio para crear una empresa."},
				status=status.HTTP_400_BAD_REQUEST,
			)
		with transaction.atomic():
			# Crear empresa
			serializer = self.get_serializer(data=request.data)
			serializer.is_valid(raise_exception=True)
			empresa = serializer.save()

			email = admin_data.get("email")
			password = admin_data.get("password")
			username = admin_data.get("username", email.split("@")[0])

			if User.objects.filter(email=email).exists():
				return Response(
					{"detail": "Ya existe un usuario con ese email"},
					status=status.HTTP_400_BAD_REQUEST,
				)

			# Crear usuario admin
			user = User.objects.create_user(
				email=email,
				password=password,
				username=username,
			)

			# Asignar rol admin_rrhh
			role, _ = Role.objects.get_or_create(
				nombre=Role.ROLE_ADMIN_RRHH,
				defaults={"descripcion": "Admin de RRHH"},
			)
			UserRole.objects.get_or_create(usuario=user, rol=role)
			EmpresaUsuario.objects.get_or_create(
				empresa=empresa,
				usuario=user,
				defaults={"rol_principal": role},
			)

			headers = self.get_success_headers(serializer.data)
			return Response(
				serializer.data,
				status=status.HTTP_201_CREATED,
				headers=headers
			)

	@action(detail=True, methods=["get"], permission_classes=[IsSuperAdmin])
	def usuarios(self, request, pk=None):
		"""Listar usuarios asociados a una empresa mediante EmpresaUsuario."""
		empresa = self.get_object()
		from apps.users.serializers import UserSerializer
		usuarios = User.objects.filter(empresa_usuarios__empresa=empresa).distinct()
		serializer = UserSerializer(usuarios, many=True)
		return Response(serializer.data)

	@action(detail=True, methods=["post"], permission_classes=[IsSuperAdmin])
	def activar(self, request, pk=None):
		empresa = self.get_object()
		empresa.estado = EstadoEmpresa.ACTIVO
		empresa.save(update_fields=["estado"])
		# Restaurar acceso a todos los usuarios de la empresa
		User.objects.filter(empresa_usuarios__empresa=empresa).update(is_active=True)
		LogAuditoria.objects.create(
			empresa_id=empresa.id,
			usuario_id=request.user.id,
			accion="ACTIVAR_EMPRESA",
			entidad="Empresa",
			entidad_id=str(empresa.id),
			detalles={"mensaje": f"SuperAdmin activó la empresa {empresa.razon_social}"},
			ip=request.META.get("REMOTE_ADDR"),
		)
		return Response({"detail": "Empresa activada"})

	@action(detail=True, methods=["post"], permission_classes=[IsSuperAdmin])
	def desactivar(self, request, pk=None):
		empresa = self.get_object()
		empresa.estado = EstadoEmpresa.INACTIVO
		empresa.save(update_fields=["estado"])
		# Bloquear acceso a todos los usuarios de la empresa
		User.objects.filter(empresa_usuarios__empresa=empresa).update(is_active=False)
		LogAuditoria.objects.create(
			empresa_id=empresa.id,
			usuario_id=request.user.id,
			accion="DESACTIVAR_EMPRESA",
			entidad="Empresa",
			entidad_id=str(empresa.id),
			detalles={"mensaje": f"SuperAdmin desactivó la empresa {empresa.razon_social}"},
			ip=request.META.get("REMOTE_ADDR"),
		)
		return Response({"detail": "Empresa desactivada"})

	@action(detail=True, methods=["post"], permission_classes=[IsSuperAdmin])
	def crear_admin_empresa(self, request, pk=None):
		"""Crear usuario administrador de empresa y asignar rol admin_rrhh."""

		empresa = self.get_object()
		email = request.data.get("email")
		password = request.data.get("password")
		username = request.data.get("username")

		if not email or not password:
			return Response(
				{"detail": "email y password son requeridos"},
				status=status.HTTP_400_BAD_REQUEST,
			)

		if User.objects.filter(email=email).exists():
			return Response(
				{"detail": "Ya existe un usuario con ese email"},
				status=status.HTTP_400_BAD_REQUEST,
			)

		user = User.objects.create_user(
			email=email,
			password=password,
			username=username,
		)

		# Rol admin_rrhh para esta empresa (o global si prefieres)
		role, _ = Role.objects.get_or_create(
			nombre=Role.ROLE_ADMIN_RRHH,
			defaults={"descripcion": "Admin de RRHH"},
		)
		UserRole.objects.get_or_create(usuario=user, rol=role)
		EmpresaUsuario.objects.get_or_create(
			empresa=empresa,
			usuario=user,
			defaults={"rol_principal": role},
		)

		return Response(
			{
				"detail": "Usuario administrador creado",
				"user_id": str(user.id),
			},
			status=status.HTTP_201_CREATED,
		)


class UnidadOrganizacionalViewSet(viewsets.ModelViewSet):
	queryset = UnidadOrganizacional.objects.all().order_by("nombre")
	serializer_class = UnidadOrganizacionalSerializer
	permission_classes = [IsSuperAdminOrEmpresaAdmin]

	def get_queryset(self):
		user = self.request.user
		qs = super().get_queryset()
		if user.roles.filter(nombre=Role.ROLE_SUPERADMIN).exists():
			return qs
		if user.empresa_id:
			return qs.filter(empresa_id=user.empresa_id)
		return qs.none()


from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from datetime import datetime, timedelta


@api_view(["GET"])
@permission_classes([IsAuthenticated, IsSuperAdmin])
def estadisticas_dashboard(request):
	"""Obtiene estadísticas básicas del dashboard para SuperAdmin."""

	# Total de empresas por estado
	total_empresas = Empresa.objects.count()
	empresas_activas = Empresa.objects.filter(estado=EstadoEmpresa.ACTIVO).count()
	empresas_inactivas = Empresa.objects.filter(estado=EstadoEmpresa.INACTIVO).count()

	# Total de empleados activos
	total_empleados = User.objects.filter(is_active=True).count()

	# Distribución de roles (global)
	distribucion_roles = {}
	for role in Role.objects.all():
		count = UserRole.objects.filter(rol=role).count()
		distribucion_roles[role.nombre] = count

	# Crecimiento mensual (últimos 4 meses) basado en fecha_creacion/creado_el
	hoy = datetime.now()
	crecimiento_mensual = []
	meses_nombres = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"]

	for i in range(3, -1, -1):
		fecha_inicio = (hoy - timedelta(days=30 * i)).replace(day=1)
		fecha_fin = (fecha_inicio + timedelta(days=32)).replace(day=1) - timedelta(days=1)

		empresas_mes = Empresa.objects.filter(
			fecha_creacion__gte=fecha_inicio, fecha_creacion__lte=fecha_fin
		).count()
		empleados_mes = User.objects.filter(
			creado_el__gte=fecha_inicio, creado_el__lte=fecha_fin
		).count()

		crecimiento_mensual.append(
			{
				"mes": meses_nombres[fecha_inicio.month - 1],
				"empresas": empresas_mes,
				"empleados": empleados_mes,
			}
		)

	# Empresas y usuarios nuevos últimos 30 días
	fecha_30_dias = hoy - timedelta(days=30)
	empresas_nuevas = Empresa.objects.filter(fecha_creacion__gte=fecha_30_dias).count()
	usuarios_nuevos = User.objects.filter(creado_el__gte=fecha_30_dias).count()

	# Tendencia de empresas respecto al mes anterior
	fecha_60_dias = hoy - timedelta(days=60)
	empresas_mes_anterior = Empresa.objects.filter(
		fecha_creacion__gte=fecha_60_dias,
		fecha_creacion__lt=fecha_30_dias,
	).count()

	tendencia_empresas = 0
	if empresas_mes_anterior > 0:
		tendencia_empresas = round(
			((empresas_nuevas - empresas_mes_anterior) / empresas_mes_anterior) * 100, 1
		)

	# Por ahora no segmentamos por tamaño real de plantilla
	empresas_pequenas = 0
	empresas_medianas = 0
	empresas_grandes = 0

	return Response(
		{
			"totalEmpresas": total_empresas,
			"empresasActivas": empresas_activas,
			"empresasInactivas": empresas_inactivas,
			"totalEmpleados": total_empleados,
			"empresasNuevas": empresas_nuevas,
			"usuariosNuevos": usuarios_nuevos,
			"tendenciaEmpresas": tendencia_empresas,
			"empresasPorTamano": [
				{"nombre": "Pequeñas (1-50)", "valor": empresas_pequenas, "color": "#d51f36"},
				{"nombre": "Medianas (51-200)", "valor": empresas_medianas, "color": "#e94b5f"},
				{"nombre": "Grandes (201+)", "valor": empresas_grandes, "color": "#f27a8a"},
			],
			"crecimientoMensual": crecimiento_mensual,
			"distribucionRoles": distribucion_roles,
			"attendanceRate": 94,  # TODO: Implementar cuando tengamos modelo de asistencia
			"pendingRequests": 0,  # TODO: Implementar cuando tengamos modelo de solicitudes
		}
	)

