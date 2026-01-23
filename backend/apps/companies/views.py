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
	queryset = Empresa.objects.all().order_by("-fecha_creacion").prefetch_related(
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
		# Buscar el primer admin_rrhh o manager
		admin_link = EmpresaUsuario.objects.filter(
			empresa=empresa,
			usuario__roles__nombre__in=["admin_rrhh", "ADMIN_RRHH", "HR ADMIN", "manager", "MANAGER"]
		).first()
		
		if not admin_link:
			return Response(
				{"detail": "No se encontró un administrador para esta empresa para impersonar."},
				status=status.HTTP_404_NOT_FOUND
			)
			
		user = admin_link.usuario
		from rest_framework_simplejwt.tokens import RefreshToken
		refresh = RefreshToken.for_user(user)
		
		return Response({
			"access": str(refresh.access_token),
			"refresh": str(refresh),
			"user_id": str(user.id),
			"email": user.email,
			"role": admin_link.rol_principal.nombre if admin_link.rol_principal else "admin_rrhh"
		})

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
	empresas_suspendidas = Empresa.objects.filter(estado=EstadoEmpresa.INACTIVO).count()
	empresas_baja = Empresa.objects.filter(estado=EstadoEmpresa.ELIMINADO).count()
	empresas_no_activas = empresas_suspendidas + empresas_baja

	# Total de empleados activos
	total_empleados = User.objects.filter(is_active=True).count()

	# Distribución de roles (global)
	distribucion_roles = {}
	for role in Role.objects.all():
		count = UserRole.objects.filter(rol=role).count()
		distribucion_roles[role.nombre] = count

	# Crecimiento mensual (últimos 4 meses) basado en fecha_creacion
	hoy = datetime.now()
	crecimiento_mensual = []
	meses_nombres = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"]

	for i in range(3, -1, -1):
		fecha_inicio = (hoy - timedelta(days=30 * i)).replace(day=1)
		fecha_fin = (fecha_inicio + timedelta(days=32)).replace(day=1) - timedelta(days=1)

		altas_empresas = Empresa.objects.filter(
			fecha_creacion__gte=fecha_inicio, fecha_creacion__lte=fecha_fin
		).count()
		# TODO: cuando exista fecha de baja/cancelación de Empresa, calcular bajas reales por mes
		bajas_empresas = 0

		crecimiento_mensual.append(
			{
				"mes": meses_nombres[fecha_inicio.month - 1],
				"altasEmpresas": altas_empresas,
				"bajasEmpresas": bajas_empresas,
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

	# Distribución simple por "país"/región.
	# Como aún no se persiste el campo pais en Empresa, devolvemos
	# un bucket agregado Global para habilitar el componente frontend.
	empresas_por_pais = []
	if total_empresas > 0:
		empresas_por_pais.append(
			{
				"pais": "Global",
				"total": total_empresas,
				"porcentaje": 100.0,
			}
		)

	# Sesiones activas actuales (usuarios concurrentes)
	sesiones_activas = SesionActiva.objects.filter(activa=True).count()

	# Alertas críticas abiertas (no resueltas/ignoradas)
	alertas_abiertas = AlertaCritica.objects.exclude(estado__in=["resuelta", "ignorada"]).count()

	# Top 5 empresas con más actividad (última hora) basado en LogAuditoria
	hace_una_hora = datetime.now() - timedelta(hours=1)
	logs_ultima_hora = LogAuditoria.objects.filter(fecha__gte=hace_una_hora).exclude(empresa_id__isnull=True)
	logs_por_empresa = (
		logs_ultima_hora.values("empresa_id")
		.annotate(total=Count("id"))
		.order_by("-total")[:5]
	)
	empresa_ids_top = [entrada["empresa_id"] for entrada in logs_por_empresa]
	empresas_top = {str(e.id): e for e in Empresa.objects.filter(id__in=empresa_ids_top)}
	usuarios_por_empresa = {
		str(fila["empresa"]): fila["total"]
		for fila in EmpresaUsuario.objects.filter(empresa_id__in=empresa_ids_top)
		.values("empresa").annotate(total=Count("id"))
	}

	top_empresas_actividad = []
	for entrada in logs_por_empresa:
		empresa_id = str(entrada["empresa_id"])
		empresa = empresas_top.get(empresa_id)
		usuarios_totales = usuarios_por_empresa.get(empresa_id, 0)
		top_empresas_actividad.append(
			{
				"empresaId": empresa_id,
				"empresa": getattr(empresa, "razon_social", None)
				or getattr(empresa, "nombre_comercial", None)
				or empresa_id,
				"usuariosTotales": usuarios_totales,
				"peticionesUltimaHora": entrada["total"],
			}
		)

	# Auditoría reciente (últimas 5 acciones técnicas relevantes)
	entidades_tecnicas = [
		"login",
		"configuracion",
		"sistema",
		"empresa",
		"usuario",
		"alerta",
		"notificacion",
		"banner",
		"sesion",
		"metrica",
		"kpi",
		"auditoria",
		"seguridad",
		"reporte",
		"api",
		"token",
		"permiso",
		"rol",
		"grupo",
		"legal",
		"plantillaemail",
		"texto_legal",
		"mantenimiento",
	]
	logs_recientes = (
		LogAuditoria.objects.filter(entidad__in=entidades_tecnicas)
		.order_by("-fecha")[:5]
	)
	auditoria_reciente = [
		{
			"accion": log.accion,
			"entidad": log.entidad,
			"fecha": log.fecha.isoformat(),
			"empresaId": str(log.empresa_id) if log.empresa_id else None,
		}
		for log in logs_recientes
	]

	return Response(
		{
			"totalEmpresas": total_empresas,
			"empresasActivas": empresas_activas,
			"empresasInactivas": empresas_no_activas,
			"totalEmpleados": total_empleados,
			"empresasNuevas": empresas_nuevas,
			"usuariosNuevos": usuarios_nuevos,
			"tendenciaEmpresas": tendencia_empresas,
			"empresasSuspendidas": empresas_suspendidas,
			"empresasEliminadas": empresas_baja,
			"estadosEmpresas": [
				{"nombre": "Activas", "valor": empresas_activas, "color": "#16a34a"},
				{"nombre": "Suspendidas", "valor": empresas_suspendidas, "color": "#f97316"},
				{"nombre": "Inactivas / Baja", "valor": empresas_baja, "color": "#9ca3af"},
			],
			"empresasPorTamano": [
				{"nombre": "Pequeñas (1-50)", "valor": empresas_pequenas, "color": "#d51f36"},
				{"nombre": "Medianas (51-200)", "valor": empresas_medianas, "color": "#e94b5f"},
				{"nombre": "Grandes (201+)", "valor": empresas_grandes, "color": "#f27a8a"},
			],
			"crecimientoMensual": crecimiento_mensual,
			"distribucionRoles": distribucion_roles,
			"attendanceRate": 94,  # TODO: Implementar cuando tengamos modelo de asistencia
			"pendingRequests": 0,  # TODO: Implementar cuando tengamos modelo de solicitudes
			"empresasPorPais": empresas_por_pais,
			"sesionesActivas": sesiones_activas,
			"alertasCriticasAbiertas": alertas_abiertas,
			"topEmpresasActividad": top_empresas_actividad,
			"auditoriaReciente": auditoria_reciente,
		}
	)

