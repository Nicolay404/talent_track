from django.db import models


class TipoDocumento(models.TextChoices):
    CONTRATO = "CONTRATO", "Contrato"
    NOMINA = "NOMINA", "Nómina"
    CERTIFICADO = "CERTIFICADO", "Certificado"
    OTRO = "OTRO", "Otro"


class DocumentoEmpleado(models.Model):
    empleado = models.ForeignKey(
        "hr.Empleado", 
        on_delete=models.CASCADE, 
        related_name="documentos"
    )
    tipo = models.CharField(max_length=20, choices=TipoDocumento.choices)
    archivo = models.FileField(upload_to="documentos/empleados/")
    fecha_subida = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "hr_documento_empleado"

    def __str__(self):
        return f"{self.tipo} - {self.empleado}"
