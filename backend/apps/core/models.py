from django.db import models
from django.utils import timezone
import uuid


class LogAuditoria(models.Model):
	"""Modelo de auditoría (`log_auditoria`)."""

	id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
	empresa_id = models.UUIDField(null=True, blank=True, db_column="empresa_id")
	usuario_id = models.UUIDField(null=True, blank=True, db_column="usuario_id")
	accion = models.CharField(max_length=120, blank=True, null=True, db_column="accion")
	entidad = models.CharField(max_length=120, blank=True, null=True, db_column="entidad")
	entidad_id = models.CharField(max_length=255, blank=True, null=True, db_column="entidad_id")
	detalles = models.JSONField(blank=True, null=True, db_column="detalles")
	fecha = models.DateTimeField(default=timezone.now, db_column="fecha")
	ip = models.CharField(max_length=64, blank=True, null=True, db_column="ip")

	class Meta:
		db_table = "log_auditoria"
		indexes = [
			models.Index(fields=["empresa_id", "fecha"], name="idx_log_empresa_fecha"),
		]

	def __str__(self):
		return f"{self.fecha} - {self.accion} ({self.entidad})"


# Importar modelos extendidos para que estén disponibles
from .models_extended import (
    ConfiguracionSistema, PlantillaEmail, TextoLegal,
    AlertaCritica, ConfiguracionAlerta, BannerMantenimiento,
    NotificacionMasiva, SesionActiva, MetricaUso
)