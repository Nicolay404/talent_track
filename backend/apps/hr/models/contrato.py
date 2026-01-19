from django.db import models


class TipoContrato(models.TextChoices):
    INDEFINIDO = "INDEFINIDO", "Indefinido"
    TEMPORAL = "TEMPORAL", "Temporal"
    PASANTIA = "PASANTIA", "Pasantía"


class Contrato(models.Model):
    """Relación laboral formal.

    Dominio:
    - id: Long, PK
    - fechaInicio: fecha, obligatorio
    - fechaFin: fecha, opcional
    - tipo: TipoContrato, obligatorio
    - salario: número, obligatorio
    - vigente: boolean, calculado (no se persiste como campo dedicado)

    Relaciones:
    - empleado: Empleado (N–1, obligatorio)
    """

    id = models.BigAutoField(primary_key=True)

    # Multitenancy explícito por empresaId para respetar la regla global
    empresa_id = models.UUIDField()

    empleado = models.ForeignKey(
        "hr.Empleado",
        on_delete=models.PROTECT,
        related_name="contratos",
    )

    tipo = models.CharField(max_length=20, choices=TipoContrato.choices)
    salario = models.DecimalField(max_digits=12, decimal_places=2, help_text="Salario mensual bruto")
    fecha_inicio = models.DateField()
    fecha_fin = models.DateField(null=True, blank=True)
    salario_base = models.DecimalField(max_digits=12, decimal_places=2)
    jornada_semanal_horas = models.IntegerField(default=0)
    turno_base = models.ForeignKey(
        "hr.Turno",
        on_delete=models.PROTECT,
        related_name="contratos_base",
        null=True,
        blank=True,
        db_column="turno_base_id",
    )
    vigente = models.BooleanField(default=True)

    class Meta:
        db_table = "contrato"
        indexes = [
            models.Index(fields=["empresa_id", "empleado_id"], name="idx_contrato_emp_empleado"),
        ]

    # Métodos de dominio simples
    def es_vigente(self, fecha=None) -> bool:
        """Retorna True si el contrato está marcado vigente y la fecha cae en el rango.

        Si ``fecha`` es None, se asume la fecha actual; la lógica avanzada
        puede vivir en servicios.
        """
        from datetime import date as _date

        if not self.vigente:
            return False
        if fecha is None:
            fecha = _date.today()
        if self.fecha_fin:
            return self.fecha_inicio <= fecha <= self.fecha_fin
        return self.fecha_inicio <= fecha

    def __str__(self) -> str:  # pragma: no cover
        return f"Contrato {self.id} - {self.empleado}"


class PlantillaContrato(models.Model):
    empresa = models.ForeignKey(
        "companies.Empresa",
        on_delete=models.CASCADE,
        related_name="plantillas_contrato_hr"
    )
    nombre = models.CharField(max_length=150)
    contenido = models.TextField()  # HTML/Markdown
    variables_detectadas = models.JSONField(default=dict)
    activo = models.BooleanField(default=True)

    class Meta:
        db_table = "hr_plantilla_contrato"

    def __str__(self):
        return self.nombre
