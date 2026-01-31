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

    empresa_id = models.UUIDField()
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
    rol_asociado = models.CharField(
        max_length=50,
        default='empleado',
        choices=[
            ('superadmin', 'SuperAdmin'),
            ('admin_rrhh', 'Admin RRHH'),
            ('auditor', 'Auditor'),
            ('manager', 'Manager'),
            ('empleado', 'Empleado'),
        ],
        help_text="Rol de sistema vinculado a este cargo."
    )

    class Meta:
        db_table = "puesto"
        indexes = [
            models.Index(fields=["empresa_id", "nombre"], name="idx_puesto_emp_nombre"),
        ]

    def __str__(self) -> str:  # pragma: no cover
        return self.nombre

    def save(self, *args, **kwargs):
        is_new = self.id is None
        super().save(*args, **kwargs)
        
        # Logging de auditoría
        try:
            from apps.core.models import LogAuditoria
            LogAuditoria.objects.create(
                empresa_id=self.empresa_id,
                usuario="SISTEMA", # O el usuario actual si estuviera disponible en el modelo
                modulo="HR_ESTRUCTURA",
                accion="CREACION" if is_new else "ACTUALIZACION",
                entidad="Puesto",
                entidad_id=str(self.id),
                detalle=f"Gestión de Puesto: {self.nombre} en Unidad: {self.unidad.nombre if self.unidad else 'N/A'}"
            )
        except Exception as e:
            print(f"Error logging auditoría en Puesto: {e}")
