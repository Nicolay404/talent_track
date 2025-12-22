from django.db import models


class Puesto(models.Model):
    """Cargo organizacional.

    Dominio:
    - id: Long, PK
    - empresaId: Long
    - nombre: string, obligatorio
    - nivelJerarquico: número, obligatorio

    Relaciones:
    - empleados: Empleado (1–N)
    """

    id = models.BigAutoField(primary_key=True)

    empresa_id = models.BigIntegerField()
    nombre = models.CharField(max_length=150)
    descripcion = models.TextField(null=True, blank=True)
    unidad = models.ForeignKey(
        "companies.Sucursal",
        on_delete=models.PROTECT,
        related_name="puestos",
        null=True,
        blank=True,
        db_column="unidad_id",
    )
    nivel = models.CharField(max_length=50, null=True, blank=True)
    salario_referencial = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        null=True,
        blank=True,
    )

    class Meta:
        db_table = "puesto"
        indexes = [
            models.Index(fields=["empresa_id", "nombre"], name="idx_puesto_emp_nombre"),
        ]

    def __str__(self) -> str:  # pragma: no cover
        return self.nombre
