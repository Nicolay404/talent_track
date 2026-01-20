from django.db import models


class EstadoDocInstitucional(models.TextChoices):
    BORRADOR = "BORRADOR", "Borrador"
    VIGENTE = "VIGENTE", "Vigente"
    OBSOLETO = "OBSOLETO", "Obsoleto"


class DocumentoInstitucional(models.Model):
    TIPO_CHOICES = [
        ('politica', 'Política'),
        ('procedimiento', 'Procedimiento'),
        ('manual', 'Manual'),
        ('otro', 'Otro'),
    ]

    empresa = models.ForeignKey(
        "companies.Empresa",
        on_delete=models.CASCADE,
        related_name="documentos_institucionales_core"
    )
    titulo = models.CharField(max_length=150)
    codigo = models.CharField(max_length=50)
    tipo = models.CharField(max_length=50, choices=TIPO_CHOICES, default='otro')
    descripcion = models.TextField(blank=True, null=True)
    version = models.CharField(max_length=20)
    archivo = models.FileField(upload_to="documentos/institucionales/")
    fecha_emision = models.DateField(null=True, blank=True)
    fecha_vencimiento = models.DateField(null=True, blank=True)
    estado = models.CharField(
        max_length=20,
        choices=EstadoDocInstitucional.choices,
        default=EstadoDocInstitucional.BORRADOR
    )
    requiere_aceptacion = models.BooleanField(default=False)

    class Meta:
        db_table = "core_documento_institucional"

    def __str__(self):
        return f"{self.titulo} (v{self.version})"
