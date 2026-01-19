from django.db import models


# --- CHOICES ---

class UnidadKPI(models.TextChoices):
    PORCENTAJE = "PORCENTAJE", "Porcentaje"
    PUNTOS = "PUNTOS", "Puntos"
    MINUTOS = "MINUTOS", "Minutos"
    HORAS = "HORAS", "Horas"
    NUMERO = "NUMERO", "Número"


class ClasificacionKPI(models.TextChoices):
    VERDE = "VERDE", "Verde"
    AMARILLO = "AMARILLO", "Amarillo"
    ROJO = "ROJO", "Rojo"


class FrecuenciaKPI(models.TextChoices):
    MENSUAL = "MENSUAL", "Mensual"
    TRIMESTRAL = "TRIMESTRAL", "Trimestral"


# --- MODERN MODELS ---

class DefinicionKPI(models.Model):
    empresa = models.ForeignKey(
        "companies.Empresa",
        on_delete=models.CASCADE,
        related_name="definiciones_kpi_hr",
    )
    nombre = models.CharField(max_length=150)
    descripcion = models.TextField(null=True, blank=True)
    unidad_medida = models.CharField(max_length=50)  # %, número, moneda
    frecuencia = models.CharField(
        max_length=20,
        choices=FrecuenciaKPI.choices,
        default=FrecuenciaKPI.MENSUAL
    )
    meta_por_defecto = models.FloatField()

    class Meta:
        db_table = "hr_kpi_definicion"

    def __str__(self):
        return self.nombre


class ResultadoKPI(models.Model):
    definicion = models.ForeignKey(
        "DefinicionKPI",
        on_delete=models.CASCADE,
        related_name="resultados"
    )
    empleado = models.ForeignKey(
        "hr.Empleado",
        on_delete=models.CASCADE,
        related_name="resultados_kpis"
    )
    periodo = models.CharField(max_length=7)  # ej: '2026-01'
    valor_actual = models.DecimalField(max_digits=10, decimal_places=2)
    fecha_actualizacion = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "hr_kpi_resultado"
        unique_together = ("definicion", "empleado", "periodo")

    def __str__(self):
        return f"{self.definicion.nombre} - {self.empleado} - {self.periodo}"


# --- LEGACY MODELS ---

class KPI(models.Model):
    """Indicador de desempeño (Legacy)."""

    id = models.BigAutoField(primary_key=True)
    empresa_id = models.BigIntegerField()
    codigo = models.CharField(max_length=50, unique=True)
    nombre = models.CharField(max_length=150)
    descripcion = models.TextField(null=True, blank=True)
    unidad = models.CharField(max_length=20, choices=UnidadKPI.choices)
    origen_datos = models.CharField(max_length=50, null=True, blank=True)
    meta = models.FloatField()
    formula = models.TextField()

    class Meta:
        db_table = "kpi"
        indexes = [
            models.Index(fields=["empresa_id", "nombre"], name="idx_kpi_emp_nombre"),
        ]

    def __str__(self) -> str:  # pragma: no cover
        return self.nombre


class PlantillaKPI(models.Model):
    """Plantilla de KPIs aplicable a puesto, unidad o empleado (Legacy)."""

    id = models.BigAutoField(primary_key=True)
    empresa_id = models.BigIntegerField()
    nombre = models.CharField(max_length=150)
    aplica_a = models.CharField(max_length=30)
    objetivos = models.JSONField(default=list)

    class Meta:
        db_table = "plantilla_kpi"

    def __str__(self) -> str:  # pragma: no cover
        return self.nombre


class AsignacionKPI(models.Model):
    """Asignación de una plantilla de KPIs a un empleado (Legacy)."""

    id = models.BigAutoField(primary_key=True)
    empresa_id = models.BigIntegerField()

    empleado = models.ForeignKey(
        "hr.Empleado",
        on_delete=models.PROTECT,
        related_name="asignaciones_kpi",
    )
    plantilla_kpi = models.ForeignKey(
        "hr.PlantillaKPI",
        on_delete=models.PROTECT,
        related_name="asignaciones",
    )
    desde = models.DateField()
    hasta = models.DateField(null=True, blank=True)
    ajustes_personalizados = models.JSONField(default=dict)

    class Meta:
        db_table = "asignacion_kpi"

    def __str__(self) -> str:  # pragma: no cover
        return f"Asignación KPI {self.empleado} - {self.desde}"


class EvaluacionDesempeno(models.Model):
    """Evaluación de desempeño basada en un instrumento (Legacy)."""

    id = models.BigAutoField(primary_key=True)
    empresa_id = models.BigIntegerField()

    empleado = models.ForeignKey(
        "hr.Empleado",
        on_delete=models.PROTECT,
        related_name="evaluaciones_desempeno",
    )
    periodo = models.CharField(max_length=20)
    tipo = models.CharField(max_length=30)
    instrumento = models.JSONField(default=dict)
    puntaje_total = models.FloatField(default=0)

    class Meta:
        db_table = "evaluacion_desempeno"

    def __str__(self) -> str:  # pragma: no cover
        return f"Eval {self.empleado} - {self.periodo}"
