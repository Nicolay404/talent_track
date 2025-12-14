from django.db import models
from django.utils import timezone
import uuid


class Empresa(models.Model):
	"""Empresa (`empresa`) para multitenancy."""

	ESTADO_ACTIVO = "activo"
	ESTADO_INACTIVO = "inactivo"

	ESTADO_CHOICES = [
		(ESTADO_ACTIVO, "Activo"),
		(ESTADO_INACTIVO, "Inactivo"),
	]

	id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
	razon_social = models.CharField(max_length=150, db_column="razon_social")
	nombre_comercial = models.CharField(
		max_length=150,
		blank=True,
		null=True,
		db_column="nombre_comercial",
	)
	ruc = models.CharField(
		max_length=50,
		blank=True,
		null=True,
		db_column="ruc",
	)
	pais = models.CharField(
		max_length=50,
		default="Ecuador",
		db_column="pais",
	)
	moneda = models.CharField(
		max_length=10,
		default="USD",
		db_column="moneda",
	)
	logo_url = models.CharField(
		max_length=512,
		blank=True,
		null=True,
		db_column="logo_url",
	)
	estado = models.CharField(
		max_length=20,
		choices=ESTADO_CHOICES,
		default=ESTADO_ACTIVO,
		db_column="estado",
	)
	creada_el = models.DateTimeField(
		default=timezone.now,
		editable=False,
		db_column="creada_el",
	)

	class Meta:
		db_table = "empresa"
		indexes = [
			models.Index(fields=["ruc"], name="idx_empresa_ruc"),
		]

	def __str__(self):
		return self.razon_social


class UnidadOrganizacional(models.Model):
	"""Unidades organizacionales (`unidad_organizacional`)."""

	TIPO_SEDE = "sede"
	TIPO_AREA = "area"
	TIPO_DEPTO = "depto"
	TIPO_OTRO = "otro"

	TIPO_CHOICES = [
		(TIPO_SEDE, "Sede"),
		(TIPO_AREA, "Área"),
		(TIPO_DEPTO, "Departamento"),
		(TIPO_OTRO, "Otro"),
	]

	id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
	empresa = models.ForeignKey(
		Empresa,
		on_delete=models.CASCADE,
		related_name="unidades",
		db_column="empresa_id",
	)
	nombre = models.CharField(max_length=150, db_column="nombre")
	tipo = models.CharField(max_length=30, choices=TIPO_CHOICES, db_column="tipo")
	padre = models.ForeignKey(
		"self",
		null=True,
		blank=True,
		on_delete=models.SET_NULL,
		related_name="hijos",
		db_column="padre_id",
	)
	ubicacion = models.CharField(
		max_length=255,
		blank=True,
		null=True,
		db_column="ubicacion",
	)
	estado = models.CharField(
		max_length=20,
		default="activo",
		db_column="estado",
	)
	creada_el = models.DateTimeField(
		default=timezone.now,
		editable=False,
		db_column="creada_el",
	)

	class Meta:
		db_table = "unidad_organizacional"
		indexes = [
			models.Index(fields=["empresa"], name="idx_unidad_empresa"),
		]

	def __str__(self):
		return self.nombre


class Puesto(models.Model):
	"""Puestos / cargos (`puesto`)."""

	id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
	empresa = models.ForeignKey(
		Empresa,
		on_delete=models.CASCADE,
		related_name="puestos",
		db_column="empresa_id",
	)
	nombre = models.CharField(max_length=150, db_column="nombre")
	descripcion = models.TextField(blank=True, null=True, db_column="descripcion")
	unidad = models.ForeignKey(
		UnidadOrganizacional,
		null=True,
		blank=True,
		on_delete=models.SET_NULL,
		related_name="puestos",
		db_column="unidad_id",
	)
	nivel = models.CharField(
		max_length=50,
		blank=True,
		null=True,
		db_column="nivel",
	)
	salario_referencial = models.DecimalField(
		max_digits=12,
		decimal_places=2,
		blank=True,
		null=True,
		db_column="salario_referencial",
	)
	creada_el = models.DateTimeField(
		default=timezone.now,
		editable=False,
		db_column="creada_el",
	)

	class Meta:
		db_table = "puesto"
		indexes = [
			models.Index(fields=["empresa"], name="idx_puesto_empresa"),
		]

	def __str__(self):
		return self.nombre

