from django.contrib.auth import get_user_model
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.db import transaction

from apps.users.models import Role, UserRole
from apps.users.permissions import IsSuperAdmin, IsSuperAdminOrEmpresaAdmin
from .models import Empresa, UnidadOrganizacional, Puesto
from .serializers import (
	EmpresaSerializer,
	UnidadOrganizacionalSerializer,
	PuestoSerializer,
)


User = get_user_model()


class EmpresaViewSet(viewsets.ModelViewSet):
	queryset = Empresa.objects.all().order_by("-creada_el")
	serializer_class = EmpresaSerializer
	permission_classes = [IsSuperAdmin]

	def create(self, request, *args, **kwargs):
		"""Crear empresa y opcionalmente su administrador de RRHH."""
		with transaction.atomic():
			# Crear empresa
			serializer = self.get_serializer(data=request.data)
			serializer.is_valid(raise_exception=True)
			empresa = serializer.save()

			# Crear admin RRHH si se proporcionan los datos
			admin_data = request.data.get('admin_rrhh')
			if admin_data and admin_data.get('email') and admin_data.get('password'):
				email = admin_data.get('email')
				password = admin_data.get('password')
				username = admin_data.get('username', email.split('@')[0])
				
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
					empresa=empresa,
				)
				
				# Asignar rol admin_rrhh
				role, _ = Role.objects.get_or_create(
					empresa=None,
					nombre=Role.ROLE_ADMIN_RRHH,
					defaults={"descripcion": "Admin de RRHH"},
				)
				UserRole.objects.get_or_create(usuario=user, rol=role)

			headers = self.get_success_headers(serializer.data)
			return Response(
				serializer.data,
				status=status.HTTP_201_CREATED,
				headers=headers
			)

	@action(detail=True, methods=["get"], permission_classes=[IsSuperAdmin])
	def usuarios(self, request, pk=None):
		"""Listar todos los usuarios de una empresa con sus roles."""
		empresa = self.get_object()
		from apps.users.serializers import UserSerializer
		usuarios = empresa.usuarios.all()
		serializer = UserSerializer(usuarios, many=True)
		return Response(serializer.data)

	@action(detail=True, methods=["post"], permission_classes=[IsSuperAdmin])
	def activar(self, request, pk=None):
		empresa = self.get_object()
		empresa.estado = Empresa.ESTADO_ACTIVO
		empresa.save(update_fields=["estado"])
		return Response({"detail": "Empresa activada"})

	@action(detail=True, methods=["post"], permission_classes=[IsSuperAdmin])
	def desactivar(self, request, pk=None):
		empresa = self.get_object()
		empresa.estado = Empresa.ESTADO_INACTIVO
		empresa.save(update_fields=["estado"])
		return Response({"detail": "Empresa desactivada"})

	@action(detail=True, methods=["post"], permission_classes=[IsSuperAdmin])
	def asignar_logo(self, request, pk=None):
		empresa = self.get_object()
		logo_url = request.data.get("logo_url")
		if not logo_url:
			return Response({"detail": "logo_url es requerido"}, status=status.HTTP_400_BAD_REQUEST)
		empresa.logo_url = logo_url
		empresa.save(update_fields=["logo_url"])
		return Response({"detail": "Logo actualizado"})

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
			empresa=empresa,
		)

		# Rol admin_rrhh para esta empresa (o global si prefieres)
		role, _ = Role.objects.get_or_create(
			empresa=None,
			nombre=Role.ROLE_ADMIN_RRHH,
			defaults={"descripcion": "Admin de RRHH"},
		)
		UserRole.objects.get_or_create(usuario=user, rol=role)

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


class PuestoViewSet(viewsets.ModelViewSet):
	queryset = Puesto.objects.all().order_by("nombre")
	serializer_class = PuestoSerializer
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
from django.db.models import Count, Q
from datetime import datetime, timedelta


@api_view(['GET'])
@permission_classes([IsAuthenticated, IsSuperAdmin])
def estadisticas_dashboard(request):
	"""Obtiene estadísticas del dashboard para SuperAdmin con datos reales de la base de datos."""
	
	# Total de empresas
	total_empresas = Empresa.objects.count()
	empresas_activas = Empresa.objects.filter(estado=Empresa.ESTADO_ACTIVO).count()
	empresas_inactivas = Empresa.objects.filter(estado=Empresa.ESTADO_INACTIVO).count()
	
	# Total de empleados
	total_empleados = User.objects.filter(is_active=True).count()
	
	# Estadísticas de empresas por tamaño (basado en número de empleados)
	empresas_pequenas = 0
	empresas_medianas = 0
	empresas_grandes = 0
	
	for empresa in Empresa.objects.all():
		num_empleados = User.objects.filter(empresa=empresa).count()
		if num_empleados <= 50:
			empresas_pequenas += 1
		elif num_empleados <= 200:
			empresas_medianas += 1
		else:
			empresas_grandes += 1
	
	# Crecimiento mensual (últimos 4 meses)
	hoy = datetime.now()
	crecimiento_mensual = []
	meses_nombres = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
	
	for i in range(3, -1, -1):
		fecha_inicio = (hoy - timedelta(days=30 * i)).replace(day=1)
		fecha_fin = (fecha_inicio + timedelta(days=32)).replace(day=1) - timedelta(days=1)
		
		empresas_mes = Empresa.objects.filter(creada_el__gte=fecha_inicio, creada_el__lte=fecha_fin).count()
		empleados_mes = User.objects.filter(creado_el__gte=fecha_inicio, creado_el__lte=fecha_fin).count()
		
		crecimiento_mensual.append({
			'mes': meses_nombres[fecha_inicio.month - 1],
			'empresas': empresas_mes,
			'empleados': empleados_mes
		})
	
	# Roles de usuarios
	distribución_roles = {}
	for role in Role.objects.all():
		count = UserRole.objects.filter(rol=role).count()
		distribución_roles[role.nombre] = count
	
	# Empresas registradas recientemente (últimos 30 días)
	fecha_30_dias = hoy - timedelta(days=30)
	empresas_nuevas = Empresa.objects.filter(creada_el__gte=fecha_30_dias).count()
	
	# Usuarios nuevos (últimos 30 días)
	usuarios_nuevos = User.objects.filter(creado_el__gte=fecha_30_dias).count()
	
	# Calcular tendencia (comparar con mes anterior)
	fecha_60_dias = hoy - timedelta(days=60)
	empresas_mes_anterior = Empresa.objects.filter(
		creada_el__gte=fecha_60_dias, 
		creada_el__lt=fecha_30_dias
	).count()
	
	tendencia_empresas = 0
	if empresas_mes_anterior > 0:
		tendencia_empresas = round(((empresas_nuevas - empresas_mes_anterior) / empresas_mes_anterior) * 100, 1)
	
	return Response({
		'totalEmpresas': total_empresas,
		'empresasActivas': empresas_activas,
		'empresasInactivas': empresas_inactivas,
		'totalEmpleados': total_empleados,
		'empresasNuevas': empresas_nuevas,
		'usuariosNuevos': usuarios_nuevos,
		'tendenciaEmpresas': tendencia_empresas,
		'empresasPorTamano': [
			{'nombre': 'Pequeñas (1-50)', 'valor': empresas_pequenas, 'color': '#d51f36'},
			{'nombre': 'Medianas (51-200)', 'valor': empresas_medianas, 'color': '#e94b5f'},
			{'nombre': 'Grandes (201+)', 'valor': empresas_grandes, 'color': '#f27a8a'},
		],
		'crecimientoMensual': crecimiento_mensual,
		'distribucionRoles': distribución_roles,
		'attendanceRate': 94,  # TODO: Implementar cuando tengamos modelo de asistencia
		'pendingRequests': 0,  # TODO: Implementar cuando tengamos modelo de solicitudes
	})

