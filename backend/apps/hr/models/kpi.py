from django.db import models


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


class KPI(models.Model):
    """Indicador de desempeño.

    Dominio:
    - id: Long, PK
    - codigo: string, único
    - nombre: string
    - descripcion: texto
    - unidad: UnidadKPI
    - origen_datos: string
    - meta: número
    - formula: string (descriptiva, no evaluada aquí)
    """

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
    """Plantilla de KPIs aplicable a puesto, unidad o empleado."""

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
    """Asignación de una plantilla de KPIs a un empleado."""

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


class ResultadoKPI(models.Model):
    """Resultado calculado de un KPI para un empleado y periodo."""

    id = models.BigAutoField(primary_key=True)

    empresa_id = models.BigIntegerField()

    kpi = models.ForeignKey(
        "hr.KPI",
        on_delete=models.PROTECT,
        related_name="resultados",
    )
    empleado = models.ForeignKey(
        "hr.Empleado",
        on_delete=models.PROTECT,
        related_name="resultados_kpi",
    )

    periodo = models.CharField(max_length=20)
    valor = models.FloatField()
    cumplimiento_pct = models.FloatField(default=0)
    clasificacion = models.CharField(
        max_length=20,
        choices=ClasificacionKPI.choices,
        null=True,
        blank=True,
    )
    calculado_el = models.DateTimeField(null=True, blank=True)
    fuente = models.CharField(max_length=50, null=True, blank=True)

    class Meta:
        db_table = "resultado_kpi"
        indexes = [
            models.Index(fields=["empresa_id", "empleado_id"], name="idx_resultadokpi_emp_empleado"),
        ]

    def __str__(self) -> str:  # pragma: no cover
        return f"{self.kpi} - {self.empleado} - {self.periodo}"


class EvaluacionDesempeno(models.Model):
    """Evaluación de desempeño basada en un instrumento (p.ej. 360)."""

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
