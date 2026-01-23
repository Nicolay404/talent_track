import uuid
from django.db import models
from django.utils import timezone

class TipoDocumento(models.TextChoices):
    INSTITUCIONAL = "INSTITUCIONAL", "Institucional"
    CONTRATO = "CONTRATO", "Contrato"
    PERSONAL = "PERSONAL", "Personal"
    NOMINA = "NOMINA", "Nómina"
    OTRO = "OTRO", "Otro"

class Documento(models.Model):
    """Modelo unificado de documentos para todo el sistema."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    empresa_id = models.UUIDField(db_column="empresa_id")
    
    nombre = models.CharField(max_length=255)
    descripcion = models.TextField(blank=True, null=True)
    tipo = models.CharField(
        max_length=20, 
        choices=TipoDocumento.choices, 
        default=TipoDocumento.OTRO
    )
    
    archivo_url = models.CharField(max_length=512, blank=True, null=True)
    archivo = models.FileField(upload_to="documentos/%Y/%m/", null=True, blank=True)
    
    # Relación opcional con empleado (para documentos personales/contratos)
    empleado = models.ForeignKey(
        "hr.Empleado",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="documentos_unificados"
    )
    
    subido_por = models.ForeignKey(
        "users.User",
        on_delete=models.SET_NULL,
        null=True,
        related_name="documentos_gestionados"
    )
    
    creado_el = models.DateTimeField(default=timezone.now, editable=False)
    actualizado_el = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "documento"
        indexes = [
            models.Index(fields=["empresa_id", "tipo"], name="idx_doc_emp_tipo"),
        ]

    def __str__(self):
        return f"{self.nombre} ({self.tipo})"
