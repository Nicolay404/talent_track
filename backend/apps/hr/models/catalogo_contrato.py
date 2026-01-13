from django.db import models


class CatalogoTipoContrato(models.Model):
    """Catálogo de tipos de contrato globales.
    
    Define las modalidades contractuales disponibles en el sistema,
    permitiendo al SuperAdmin gestionar qué tipos de contrato son válidos
    en la organización.

    Dominio:
    - id: Long, PK
    - nombre: string (Indefinido, Plazo Fijo, Servicios Profesionales, Pasantía)
    - descripcion: string (opcional)
    - activo: boolean
    """

    id = models.BigAutoField(primary_key=True)

    nombre = models.CharField(max_length=150, unique=True)
    descripcion = models.TextField(blank=True, null=True)
    activo = models.BooleanField(default=True)

    class Meta:
        db_table = "catalogo_tipo_contrato"
        indexes = [
            models.Index(fields=["nombre"], name="idx_cat_tipo_contrato_nombre"),
        ]

    def __str__(self) -> str:  # pragma: no cover
        return self.nombre
