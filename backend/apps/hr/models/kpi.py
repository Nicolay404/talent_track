import uuid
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


# --- UNIFIED MODEL ---

class IndicadorDesempeno(models.Model):
    """Modelo unificado de KPIs (Consolidación de KPI, DefinicionKPI y HR_KPI)."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    empresa = models.ForeignKey(
        "companies.Empresa",
        on_delete=models.CASCADE,
        related_name="indicadores_desempeno",
    )
    
    codigo = models.CharField(max_length=50, null=True, blank=True)
    nombre = models.CharField(max_length=150)
    descripcion = models.TextField(null=True, blank=True)
    
    unidad_medida = models.CharField(
        max_length=20, 
        choices=UnidadKPI.choices, 
        default=UnidadKPI.NUMERO
    )
    
    frecuencia = models.CharField(
        max_length=20,
        choices=FrecuenciaKPI.choices,
        default=FrecuenciaKPI.MENSUAL
    )
    
    meta_optima = models.FloatField(db_column="meta")
    formula = models.TextField(null=True, blank=True)
    origen_datos = models.CharField(max_length=100, null=True, blank=True)
    
    activo = models.BooleanField(default=True)
    creado_el = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "hr_indicador_desempeno"
        indexes = [
            models.Index(fields=["empresa", "nombre"], name="idx_ind_emp_nombre"),
        ]

    def __str__(self):
        return f"{self.nombre} - {self.empresa.nombre if self.empresa else 'Global'}"


class ResultadoIndicador(models.Model):
    """Resultados históricos del indicador por empleado."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    indicador = models.ForeignKey(
        "IndicadorDesempeno",
        on_delete=models.CASCADE,
        related_name="resultados"
    )
    empleado = models.ForeignKey(
        "hr.Empleado",
        on_delete=models.CASCADE,
        related_name="desempeno_indicadores"
    )
    periodo = models.CharField(max_length=7)  # ej: '2026-01'
    valor_actual = models.DecimalField(max_digits=10, decimal_places=2)
    comentarios = models.TextField(null=True, blank=True)
    fecha_actualizacion = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "hr_indicador_resultado"
        unique_together = ("indicador", "empleado", "periodo")

    def __str__(self):
        return f"{self.indicador.nombre} - {self.empleado} - {self.periodo}"


# --- LEGACY MODELS (DEPRECATED) ---
# Se eliminan modelos KPI, DefinicionKPI, ResultadoKPI para unificación progresiva

class PlantillaKPI(models.Model):
    """Plantilla predefinida de indicadores (Legacy)."""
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
