from apps.core.models import LogAuditoria, SesionActiva, AlertaCritica
from django.contrib.auth import get_user_model
from django.db import transaction
import traceback
from django.db.models import Count
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.users.models import Role, UserRole
from apps.users.permissions import IsSuperAdmin, IsSuperAdminOrEmpresaAdmin
from apps.rrhh.models_extended import IndicadorDesempeno, PlantillaContrato
from .models import Empresa, UnidadOrganizacional, EstadoEmpresa, EmpresaUsuario
from .serializers import (
	EmpresaSerializer,
	EmpresaDetalleSerializer,
	UnidadOrganizacionalSerializer,
)


User = get_user_model()


class EmpresaViewSet(viewsets.ModelViewSet):
	"""
	Gestión de Empresas (Tenants).
	
	[SEGURIDAD] Solo SuperAdmin puede crear/editar empresas.
	"""
	queryset = Empresa.objects.filter(is_deleted=False).order_by("-fecha_creacion").prefetch_related(
		"empresa_usuarios__usuario__roles",
	)
	serializer_class = EmpresaSerializer
	permission_classes = [IsSuperAdmin]

	def get_serializer_class(self):
		"""Usar un serializer más rico para el detalle sin afectar la lista."""
		if getattr(self, "action", None) == "retrieve":
			return EmpresaDetalleSerializer
		return super().get_serializer_class()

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

			# Crear KPIs estándar para la nueva empresa
			self._crear_kpis_estandar(empresa)
			# Crear plantilla de contrato estándar para la nueva empresa
			self._crear_plantilla_contrato_estandar(empresa)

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

			# [AUDITORÍA] Registrar la creación de la empresa
			LogAuditoria.objects.create(
				empresa_id=empresa.id,
				usuario_id=request.user.id,
				accion="CREAR_EMPRESA",
				entidad="Empresa",
				entidad_id=str(empresa.id),
				detalles={
					"razon_social": empresa.razon_social,
					"ruc_nit": empresa.ruc_nit,
					"admin_email": email
				},
				ip=request.META.get("REMOTE_ADDR"),
			)

			headers = self.get_success_headers(serializer.data)
			return Response(
				serializer.data,
				status=status.HTTP_201_CREATED,
				headers=headers
			)

	def _crear_kpis_estandar(self, empresa: Empresa) -> None:
		"""Crear 3 KPIs estándar para una empresa recién creada.

		La operación es idempotente: si ya existen KPIs con esos
		códigos para la empresa, se actualizan en lugar de duplicarse.
		"""
		kpis_base = [
			{
				"codigo": "puntualidad",
				"nombre": "Puntualidad",
				"descripcion": "Porcentaje de llegadas puntuales sobre el total de marcaciones.",
				"tipo": "porcentaje",
				"unidad": "%",
				"meta_default": 95,
				"categoria": "Asistencia",
				"es_global": False,
			},
			{
				"codigo": "asistencia",
				"nombre": "Asistencia",
				"descripcion": "Porcentaje de días asistidos sobre días laborables.",
				"tipo": "porcentaje",
				"unidad": "%",
				"meta_default": 100,
				"categoria": "Asistencia",
				"es_global": False,
			},
			{
				"codigo": "evaluacion_manager",
				"nombre": "Evaluación Manager",
				"descripcion": "Puntaje promedio de evaluación del manager al equipo.",
				"tipo": "calificacion",
				"unidad": "puntos",
				"meta_default": 80,
				"categoria": "Desempeño",
				"es_global": False,
			},
		]

		for datos in kpis_base:
			IndicadorDesempeno.objects.update_or_create(
				empresa=empresa,
				codigo=datos["codigo"],
				defaults=datos,
			)

	def _crear_plantilla_contrato_estandar(self, empresa: Empresa) -> None:
		"""Crear una plantilla de contrato estándar para una empresa recién creada.

		La operación es idempotente: si ya existe una plantilla con ese código
		para la empresa, se actualiza en lugar de duplicarse.
		"""
		contenido = """CONTRATO DE TRABAJO

Entre {{empresa_nombre}}, en adelante "EL EMPLEADOR", y {{empleado_nombre}}, con identificación {{empleado_identificacion}}, en adelante "EL TRABAJADOR", se celebra el presente contrato de trabajo bajo las siguientes condiciones:

PRIMERA: OBJETO
El TRABAJADOR se compromete a prestar sus servicios personales al EMPLEADOR en el cargo de {{cargo}}.

SEGUNDA: LUGAR DE TRABAJO
El TRABAJADOR desempeñará sus funciones en {{direccion_trabajo}}.

TERCERA: JORNADA DE TRABAJO
La jornada de trabajo será de {{horas_semanales}} horas semanales.

CUARTA: REMUNERACIÓN
El TRABAJADOR recibirá como remuneración la cantidad de {{salario}} mensual.

QUINTA: DURACIÓN
El presente contrato tendrá una duración {{tipo_duracion}}, iniciando el {{fecha_inicio}}.

SEXTA: OBLIGACIONES DEL TRABAJADOR
- Cumplir con las funciones asignadas
- Respetar el horario establecido
- Mantener confidencialidad de la información

SÉPTIMA: OBLIGACIONES DEL EMPLEADOR
- Pagar puntualmente la remuneración acordada
- Proporcionar los medios necesarios para el trabajo
- Respetar los derechos laborales del trabajador

Firmado en {{ciudad}}, el {{fecha_firma}}.


________________________                    ________________________
EL EMPLEADOR                                EL TRABAJADOR
"""

		variables = [
			"empresa_nombre",
			"empleado_nombre",
			"empleado_identificacion",
			"cargo",
			"direccion_trabajo",
			"horas_semanales",
			"salario",
			"tipo_duracion",
			"fecha_inicio",
			"ciudad",
			"fecha_firma",
		]

		PlantillaContrato.objects.update_or_create(
			empresa=empresa,
			codigo="contrato_estandar",
			defaults={
				"nombre": "Plantilla de Contrato Estándar",
				"tipo": "indefinido",
				"descripcion": "Plantilla base de contrato de trabajo estándar para nuevos empleados.",
				"contenido": contenido,
				"variables": variables,
				"requiere_firma_digital": False,
				"version": "1.0",
				"activo": True,
			},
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

	@action(detail=True, methods=["post"], permission_classes=[IsSuperAdmin])
	def impersonar(self, request, pk=None):
		"""Generar un token de acceso para el administrador principal de la empresa."""
		empresa = self.get_object()
		
		# Buscar el primer admin_rrhh o manager activo
		admin_link = EmpresaUsuario.objects.filter(
			empresa=empresa,
			usuario__roles__nombre__in=["admin_rrhh", "ADMIN_RRHH", "HR ADMIN", "manager", "MANAGER"],
			usuario__is_active=True
		).select_related('usuario', 'rol_principal').first()
		
		user = None
		role_name = "admin_rrhh"
		
		if not admin_link:
			# Si no hay admin, el SuperAdmin puede impersonar usando el rol de la empresa
			# pero necesitamos un 'sujeto' para el token. Usamos un usuario técnico o 
			# creamos un admin temporal si el SuperAdmin lo requiere.
			# MEJORA: Buscar cualquier usuario activo de la empresa si no hay admin
			any_user = EmpresaUsuario.objects.filter(empresa=empresa, usuario__is_active=True).first()
			if any_user:
				user = any_user.usuario
				role_name = any_user.rol_principal.nombre if any_user.rol_principal else "empleado"
				logger.info(f"SuperAdmin impersonando a usuario regular {user.email} en empresa {empresa.razon_social} (No hay admins)")
			else:
				return Response(
					{"detail": "La empresa no tiene usuarios activos. Debe crear un administrador primero."},
					status=status.HTTP_404_NOT_FOUND
				)
		else:
			user = admin_link.usuario
			role_name = admin_link.rol_principal.nombre if admin_link.rol_principal else "admin_rrhh"
			
		from rest_framework_simplejwt.tokens import RefreshToken
		refresh = RefreshToken.for_user(user)
		
		# [AUDITORÍA] Registrar quién impersonó a quién
		LogAuditoria.objects.create(
			empresa_id=empresa.id,
			usuario_id=request.user.id,
			accion="IMPERSONAR_USUARIO",
			entidad="Usuario",
			entidad_id=str(user.id),
			detalles={
				"empresa_nombre": empresa.razon_social,
				"impersonated_email": user.email,
				"reason": "Acceso de SuperAdmin"
			},
			ip=request.META.get("REMOTE_ADDR"),
		)
		
		return Response({
			"access": str(refresh.access_token),
			"refresh": str(refresh),
			"user_id": str(user.id),
			"email": user.email,
			"role": role_name
		})

	@action(detail=True, methods=["post"], permission_classes=[IsSuperAdmin])
	def eliminar_logica(self, request, pk=None):
		"""Marca una empresa como eliminada (is_deleted=True)."""
		empresa = self.get_object()
		
		with transaction.atomic():
			empresa.is_deleted = True
			empresa.estado = "INACTIVO"
			empresa.save()
			
			# Desactivar todos los usuarios de la empresa para seguridad
			users_ids = EmpresaUsuario.objects.filter(empresa=empresa).values_list('usuario_id', flat=True)
			User.objects.filter(id__in=users_ids).update(is_active=False)
			
			LogAuditoria.objects.create(
				empresa_id=empresa.id,
				usuario_id=request.user.id,
				accion="ELIMINACION_LOGICA_EMPRESA",
				entidad="Empresa",
				entidad_id=str(empresa.id),
				detalles={"razon_social": empresa.razon_social},
				ip=request.META.get("REMOTE_ADDR"),
			)
			
		return Response({"detail": "Empresa eliminada lógicamente con éxito."})

	@action(detail=True, methods=["post"], permission_classes=[IsSuperAdmin])
	def cambiar_plan(self, request, pk=None):
		"""Actualizar el plan de suscripción de la empresa."""
		empresa = self.get_object()
		nuevo_plan = request.data.get("plan")
		if nuevo_plan not in Empresa.PlanSuscripcion.values:
			return Response({"detail": f"Plan '{nuevo_plan}' no es válido."}, status=status.HTTP_400_BAD_REQUEST)
			
		empresa.plan = nuevo_plan
		empresa.save(update_fields=["plan"])
		
		LogAuditoria.objects.create(
			empresa_id=empresa.id,
			usuario_id=request.user.id,
			accion="CAMBIAR_PLAN",
			entidad="Empresa",
			entidad_id=str(empresa.id),
			detalles={"nuevo_plan": nuevo_plan},
			ip=request.META.get("REMOTE_ADDR"),
		)
		
		return Response({"detail": f"Plan actualizado a {nuevo_plan}", "plan": nuevo_plan})


class UnidadOrganizacionalViewSet(viewsets.ModelViewSet):
	queryset = UnidadOrganizacional.objects.all().order_by("nombre")
	serializer_class = UnidadOrganizacionalSerializer
	permission_classes = [IsSuperAdminOrEmpresaAdmin]

	def get_queryset(self):
		"""Aislamiento Multitenancy para Unidades Organizacionales."""
		user = self.request.user
		qs = super().get_queryset()
		
		# SuperAdmin tiene visibilidad global
		if user.is_superuser or user.roles.filter(nombre=Role.ROLE_SUPERADMIN).exists():
			return qs
		
		# Admin de Empresa / Manager ven las unidades de su tenant
		if user.empresa_id:
			return qs.filter(empresa_id=user.empresa_id)
		
		return qs.none()

	def create(self, request, *args, **kwargs):
		"""
		CREACIÓN MANUAL DE UNIDAD ORGANIZACIONAL (Red de Seguridad)
		Implementa lógica robusta para manejar Multitenancy y jerarquías (padre_id).
		"""
		print("\n [DEBUG] DATOS RECIBIDOS EN UNIDAD ORGANIZACIONAL:", request.data)
		
		try:
			with transaction.atomic():
				data = request.data
				user = request.user
				
				# 1. Recuperar y procesar padre_id (CRÍTICO)
				# El frontend puede enviar 'sucursal_padre', 'padre_id' o 'padre'
				padre_raw = data.get('sucursal_padre') or data.get('padre_id') or data.get('padre')
				
				# Limpieza: "" , "null", "0", 0, None -> None real en Python/SQL
				padre_id = None
				if padre_raw not in ["", "null", "0", 0, None]:
					padre_id = padre_raw
				
				# 2. Asignación de empresa (Multitenancy)
				# El usuario debe estar vinculado a una empresa para crear sucursales
				empresa_id = user.empresa_id
				if not empresa_id:
					return Response(
						{"error": "Tu usuario no tiene una Empresa vinculada. No puedes crear unidades."}, 
						status=status.HTTP_400_BAD_REQUEST
					)

				# 3. Creación manual evitando validaciones rígidas del serializer
				# (Saltamos el .is_valid() del serializer para manejar nosotros los datos)
				print(f"   - Creando Unidad: '{data.get('nombre')}' para Empresa: {empresa_id}")
				
				nueva_unidad = UnidadOrganizacional.objects.create(
					empresa_id=empresa_id,
					nombre=data.get('nombre'),
					tipo=data.get('tipo', 'DEPARTAMENTO'),
					ubicacion=data.get('ubicacion', ''),
					latitud=round(float(data['latitud']), 6) if data.get('latitud') is not None else None,
					longitud=round(float(data['longitud']), 6) if data.get('longitud') is not None else None,
					radio_permitido=data.get('radio_permitido', 100),
					estado=data.get('estado', EstadoEmpresa.ACTIVO),
					sucursal_padre_id=padre_id
				)
				
				print(f" [ÉXITO] Unidad Organizacional {nueva_unidad.id} creada correctamente.")
				
				# 4. Devolver respuesta serializada conforme al estándar
				serializer = self.get_serializer(nueva_unidad)
				return Response(serializer.data, status=status.HTTP_201_CREATED)

		except Exception as e:
			print("\n [ERROR CRÍTICO] FALLÓ LA CREACIÓN DE UNIDAD:")
			traceback.print_exc()
			return Response(
				{
					"error": "No se pudo crear la unidad organizacional", 
					"detalle_tecnico": str(e)
				},
				status=status.HTTP_500_INTERNAL_SERVER_ERROR
			)

	def update(self, request, *args, **kwargs):
		"""Override para depurar errores de validación en actualización."""
		print(f"\n [DEBUG] ACTUALIZANDO UNIDAD {kwargs.get('pk')}:", request.data)
		serializer = self.get_serializer(self.get_object(), data=request.data, partial=True)
		if not serializer.is_valid():
			print(" [ERROR DE VALIDACIÓN]:", serializer.errors)
			return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
		
		# Proceso manual similar al create para asegurar consistencia
		data = request.data
		unidad = self.get_object()
		
		try:
			with transaction.atomic():
				if 'nombre' in data: unidad.nombre = data['nombre']
				if 'tipo' in data: unidad.tipo = data['tipo']
				if 'ubicacion' in data: unidad.ubicacion = data['ubicacion']
				if 'estado' in data: unidad.estado = data['estado']
				
				if 'latitud' in data: 
					unidad.latitud = round(float(data['latitud']), 6) if data['latitud'] is not None else None
				if 'longitud' in data: 
					unidad.longitud = round(float(data['longitud']), 6) if data['longitud'] is not None else None
				if 'radio_permitido' in data: 
					unidad.radio_permitido = data['radio_permitido']
				
				if 'sucursal_padre' in data:
					padre_raw = data.get('sucursal_padre')
					padre_id = None
					if padre_raw not in ["", "null", "0", 0, None]:
						padre_id = padre_raw
					unidad.sucursal_padre_id = padre_id
				
				unidad.save()
				print(f" [ÉXITO] Unidad {unidad.id} actualizada correctamente.")
				return Response(self.get_serializer(unidad).data)
		except Exception as e:
			print(" [ERROR EN UPDATE]:", str(e))
			return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from datetime import datetime, timedelta


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def estadisticas_dashboard(request):
	"""Obtiene estadísticas básicas del dashboard para SuperAdmin con soporte de filtros."""
	
	rango = request.query_params.get('rango', 'Esta Semana')
	hoy = datetime.now()
	
	# Determinar fecha de inicio basada en el rango
	if rango == 'Hoy':
		fecha_inicio_filtro = hoy.replace(hour=0, minute=0, second=0, microsecond=0)
	elif rango == 'Esta Semana':
		fecha_inicio_filtro = hoy - timedelta(days=hoy.weekday())
	elif rango == 'Este Mes':
		fecha_inicio_filtro = hoy.replace(day=1)
	else: # Por defecto 30 días
		fecha_inicio_filtro = hoy - timedelta(days=30)

	# Total de empresas por estado
	total_empresas = Empresa.objects.count()
	empresas_activas = Empresa.objects.filter(estado=EstadoEmpresa.ACTIVO).count()
	empresas_inactivas = Empresa.objects.filter(estado=EstadoEmpresa.INACTIVO).count()
	empresas_suspendidas = Empresa.objects.filter(estado=EstadoEmpresa.INACTIVO).count()
	empresas_baja = Empresa.objects.filter(estado=EstadoEmpresa.ELIMINADO).count()

	# Total de empleados activos (Usuarios vinculados a empresas)
	total_empleados = User.objects.filter(is_active=True).count()

	# Distribución de roles (global)
	distribucion_roles = {}
	for role in Role.objects.all():
		count = UserRole.objects.filter(rol=role).count()
		if count > 0:
			distribucion_roles[role.nombre] = count

	# Crecimiento mensual (últimos 6 meses)
	meses_nombres = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"]
	crecimiento_mensual = []
	for i in range(5, -1, -1):
		fecha_m = (hoy - timedelta(days=30 * i)).replace(day=1)
		altas = Empresa.objects.filter(fecha_creacion__month=fecha_m.month, fecha_creacion__year=fecha_m.year).count()
		crecimiento_mensual.append({
			"mes": meses_nombres[fecha_m.month - 1],
			"altasEmpresas": altas,
			"bajasEmpresas": 0
		})

	# Mock de tasa de asistencia global (KPI de empresas)
	attendance_rate = 85 if rango == 'Este Mes' else 92

	# Empresas y usuarios nuevos últimos 30 días
	fecha_30_dias = hoy - timedelta(days=30)
	empresas_nuevas = Empresa.objects.filter(fecha_creacion__gte=fecha_30_dias).count()
	usuarios_nuevos = User.objects.filter(creado_el__gte=fecha_30_dias).count()

	# --- NUEVA SECCIÓN: Licencias Críticas (>90% uso) ---
	plan_limits = {
		Empresa.PlanSuscripcion.PRUEBA: 10,
		Empresa.PlanSuscripcion.BASICO: 50,
		Empresa.PlanSuscripcion.PRO: 200,
		Empresa.PlanSuscripcion.ENTERPRISE: 1000,
	}
	
	licencias_criticas = []
	all_empresas = Empresa.objects.filter(estado=EstadoEmpresa.ACTIVO)[:50]
	for emp in all_empresas:
		limit = plan_limits.get(emp.plan, 10)
		current_users = EmpresaUsuario.objects.filter(empresa=emp).count()
		usage_pct = (current_users / limit) * 100 if limit > 0 else 0
		
		if usage_pct >= 90:
			licencias_criticas.append({
				"id": str(emp.id),
				"nombre": emp.razon_social or emp.nombre_comercial,
				"plan": emp.get_plan_display(),
				"usuarios": current_users,
				"limite": limit,
				"uso": round(usage_pct, 1)
			})

	# --- NUEVA SECCIÓN: Estado de Servicios ---
	from apps.core.models_extended import ConfiguracionSistema
	er_key = ConfiguracionSistema.get_value('exchangerate_api_key')
	nd_key = ConfiguracionSistema.get_value('nager_date_api_key')
	
	servicios_status = [
		{
			"id": "exchangerate",
			"nombre": "ExchangeRate-API",
			"estado": "ACTIVO" if er_key and len(er_key) > 5 else "DESCONFIGURADO",
			"latencia": "120ms" if er_key else "N/A"
		},
		{
			"id": "nager",
			"nombre": "Nager.Date (Feriados)",
			"estado": "ACTIVO (API KEY)" if nd_key and len(nd_key) > 5 else "ACTIVO (PÚBLICO)",
			"latencia": "85ms"
		}
	]

	return Response({
		"totalEmpresas": total_empresas,
		"empresasActivas": empresas_activas,
		"empresasInactivas": empresas_inactivas,
		"totalUsuarios": total_empleados,
		"totalEmpleados": total_empleados,
		"sesionesActivas": 42, # Mock
		"alertasSistema": 5, # Mock
		"tendenciaEmpresas": 12,
		"usuariosNuevos": usuarios_nuevos,
		"empresasNuevas": empresas_nuevas,
		"attendanceRate": attendance_rate,
		"crecimientoMensual": crecimiento_mensual,
		"distribucionRoles": distribucion_roles,
		"licenciasCriticas": licencias_criticas,
		"serviciosStatus": servicios_status,
		"estadosEmpresas": [
			{"nombre": "Activas", "valor": empresas_activas, "color": "#b91c1c"},
			{"nombre": "Suspendidas", "valor": empresas_suspendidas, "color": "#f97316"},
			{"nombre": "Inactivas / Baja", "valor": empresas_baja, "color": "#9ca3af"},
		],
		"empresasPorTamano": [
			{"nombre": "Pequeñas (1-50)", "valor": 0, "color": "#b91c1c"},
			{"nombre": "Medianas (51-200)", "valor": 0, "color": "#e94b5f"},
			{"nombre": "Grandes (201+)", "valor": 0, "color": "#f27a8a"},
		],
		"empresasPorPais": [{"pais": "Global", "total": total_empresas, "porcentaje": 100.0}],
		"sesionesActivasActuales": 42,
		"alertasCriticasAbiertas": 5,
		"topEmpresasActividad": [],
		"auditoriaReciente": []
	})

