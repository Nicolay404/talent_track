from django.db import models
from django.utils import timezone
import uuid


class LogAuditoria(models.Model):
    """Modelo de auditoría (`log_auditoria`)."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    # Identificador de la empresa asociada al evento (multitenant)
    empresa_id = models.UUIDField(null=True, blank=True, db_column="empresa_id")
    # Identificador del usuario que realizó la acción
    usuario_id = models.UUIDField(null=True, blank=True, db_column="usuario_id")
    # Nombre de la acción realizada (ej: 'login', 'create', 'update')
    accion = models.CharField(max_length=120, blank=True, null=True, db_column="accion")
    # Entidad afectada (ej: 'User', 'Empresa')
    entidad = models.CharField(max_length=120, blank=True, null=True, db_column="entidad")
    # ID de la entidad afectada
    entidad_id = models.CharField(max_length=255, blank=True, null=True, db_column="entidad_id")
    # Datos adicionales en formato JSON (cambios, valores previos, etc.)
    detalles = models.JSONField(blank=True, null=True, db_column="detalles")
    # Fecha y hora del evento
    fecha = models.DateTimeField(default=timezone.now, db_column="fecha")
    # Dirección IP desde donde se realizó la acción
    ip = models.CharField(max_length=64, blank=True, null=True, db_column="ip")

    class Meta:
        db_table = "log_auditoria"
        indexes = [
            models.Index(fields=["empresa_id", "fecha"], name="idx_log_empresa_fecha"),
        ]

    def __str__(self):  # pragma: no cover
        return f"{self.fecha} - {self.accion} ({self.entidad})"


"""Modelos del núcleo (core).

Incluye el modelo de auditoría principal y, además, modelos extendidos
definidos en ``models_extended.py`` para configuración del sistema,
plantillas de email, textos legales, alertas, banners, notificaciones,
sesiones activas y métricas de uso.
"""


# Importar modelos extendidos para que estén disponibles en el ORM
from .models_extended import (
	Pais,
	Banco,
	SectorIndustrial,
	ConfiguracionSistema,
	PlantillaEmail,
	TextoLegal,
	AlertaCritica,
	ConfiguracionAlerta,
	BannerMantenimiento,
	SystemBanner,
	NotificacionMasiva,
	Notification,
	SesionActiva,
	MetricaUso,
	Webhook,
	EventoSistema,
)