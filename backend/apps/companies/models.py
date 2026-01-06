from django.db import models
from django.utils import timezone
import uuid


class EstadoEmpresa(models.TextChoices):
	"""Estado general de entidades como Empresa o Sucursal."""

	ACTIVO = "ACTIVO", "Activo"
	INACTIVO = "INACTIVO", "Inactivo"
	ELIMINADO = "ELIMINADO", "Eliminado"



class Empresa(models.Model):
	"""Organización cliente del sistema (multiempresa).

	Históricamente la tabla ``empresa`` usaba UUID como PK. Para evitar
	migraciones complejas de tipos en bases de datos existentes,
	mantenemos ``id`` como ``UUIDField`` alineado con la migración
	inicial, y el resto de campos siguen el nuevo dominio.
	"""

	class PlanSuscripcion(models.TextChoices):
		"""Planes de suscripción disponibles para una empresa.

		Aunque el límite real de usuarios se pueda parametrizar en otra
		parte (por ejemplo, configuración comercial), aquí dejamos el
		modelo de negocio explícito para el SuperAdmin.
		"""

		PRUEBA = "PRUEBA", "Plan Prueba"
		BASICO = "BASICO", "Plan Básico"
		PRO = "PRO", "Plan PRO"
		ENTERPRISE = "ENTERPRISE", "Plan Enterprise"

	id = models.UUIDField(
		primary_key=True,
		default=uuid.uuid4,
		editable=False,
	)
	razon_social = models.CharField(max_length=150, db_column="razon_social")
	nombre_comercial = models.CharField(
		max_length=150,
		null=True,
		blank=True,
		db_column="nombre_comercial",
	)
	ruc_nit = models.CharField(
		max_length=20,
		unique=True,
		null=True,
		blank=True,
		db_column="ruc_nit",
	)
	estado = models.CharField(
		max_length=20,
		choices=EstadoEmpresa.choices,
		default=EstadoEmpresa.ACTIVO,
		db_column="estado",
	)
	plan = models.CharField(
		max_length=20,
		choices=PlanSuscripcion.choices,
		default=PlanSuscripcion.PRUEBA,
		db_column="plan",
	)
	fecha_creacion = models.DateTimeField(
		default=timezone.now,
		editable=False,
		db_column="fecha_creacion",
	)

	class Meta:
		db_table = "empresa"
		indexes = [
			models.Index(fields=["ruc_nit"], name="idx_empresa_ruc"),
		]

	def esta_activa(self) -> bool:
		"""Retorna True si la empresa está ACTIVO."""
		return self.estado == EstadoEmpresa.ACTIVO

	def __str__(self) -> str:  # pragma: no cover
		return self.razon_social or self.nombre_comercial or str(self.id)


class TipoSucursal(models.TextChoices):
	SEDE = "SEDE", "Sede"
	AREA = "AREA", "Área"
	DEPARTAMENTO = "DEPARTAMENTO", "Departamento"


class Sucursal(models.Model):
	"""Unidad organizativa física o lógica.

	Dominio:
	- id: Long, PK
	- empresaId: Long, obligatorio (campo simple empresa_id)
	- nombre: string, obligatorio
	- tipo: TipoSucursal, obligatorio

	Relaciones:
	- empresaId → Empresa (conceptual, NO ORM)
	- sucursalPadre: Sucursal (N–1, opcional)
	- sucursalesHijas: Sucursal (1–N)
	- empleados: Empleado (1–N) vía relación inversa desde hr.Empleado
	"""

	id = models.BigAutoField(primary_key=True)
	empresa_id = models.BigIntegerField()
	nombre = models.CharField(max_length=100)
	tipo = models.CharField(max_length=20, choices=TipoSucursal.choices)
	ubicacion = models.CharField(
		max_length=255,
		null=True,
		blank=True,
		db_column="ubicacion",
	)
	estado = models.CharField(
		max_length=20,
		choices=EstadoEmpresa.choices,
		default=EstadoEmpresa.ACTIVO,
		db_column="estado",
	)
	creada_el = models.DateTimeField(
		default=timezone.now,
		editable=False,
		db_column="creada_el",
	)

	sucursal_padre = models.ForeignKey(
		"self",
		null=True,
		blank=True,
		on_delete=models.SET_NULL,
		related_name="sucursales_hijas",
		db_column="padre_id",
	)

	class Meta:
		db_table = "sucursal"
		indexes = [
			models.Index(fields=["empresa_id"], name="idx_sucursal_empresa"),
		]

	def es_raiz(self) -> bool:
		"""True si no tiene sucursal padre."""
		return self.sucursal_padre_id is None

	def __str__(self) -> str:  # pragma: no cover
		return self.nombre


class UnidadOrganizacional(Sucursal):
	"""Compatibilidad con el modelo legacy `UnidadOrganizacional`.

	Se define como un modelo proxy sobre `Sucursal` para mantener las
	relaciones existentes en apps que aún referencian
	`companies.UnidadOrganizacional` (por ejemplo, algunas entidades de
	`apps.core`). No crea una tabla nueva en base de datos.
	"""

	class Meta:
		proxy = True
		verbose_name = "Unidad organizacional"
		verbose_name_plural = "Unidades organizacionales"


class EmpresaUsuario(models.Model):
	"""Relación explícita Empresa ↔ Usuario para el nuevo dominio.

	Esta tabla no existed en el esquema legacy y se usa para vincular
	usuarios (por ejemplo, admins RRHH) a empresas específicas sin
	depender del campo numérico ``empresa_id`` de ``users.User``.
	"""

	id = models.BigAutoField(primary_key=True)
	empresa = models.ForeignKey(
		Empresa,
		on_delete=models.CASCADE,
		related_name="empresa_usuarios",
	)
	usuario = models.ForeignKey(
		"users.User",
		on_delete=models.CASCADE,
		related_name="empresa_usuarios",
	)
	rol_principal = models.ForeignKey(
		"users.Role",
		null=True,
		blank=True,
		on_delete=models.SET_NULL,
		related_name="empresa_usuarios",
	)
	creado_el = models.DateTimeField(default=timezone.now, editable=False)

	class Meta:
		db_table = "empresa_usuario"
		unique_together = ("empresa", "usuario")

	def __str__(self):  # pragma: no cover
		return f"{self.empresa_id} - {self.usuario_id}"

