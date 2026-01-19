from rest_framework import serializers

from apps.hr.models.kpi import ResultadoKPI


class ResultadoKPISerializer(serializers.ModelSerializer):
    kpi_codigo = serializers.CharField(source="kpi.codigo", read_only=True)
    kpi_nombre = serializers.CharField(source="kpi.nombre", read_only=True)
    kpi_unidad = serializers.CharField(source="kpi.unidad", read_only=True)
    kpi_meta = serializers.FloatField(source="kpi.meta", read_only=True)

    class Meta:
        model = ResultadoKPI
        fields = [
            "id",
            "empresa_id",
            "empleado",
            "periodo",
            "valor",
            "cumplimiento_pct",
            "clasificacion",
            "calculado_el",
            "fuente",
            "kpi",
            "kpi_codigo",
            "kpi_nombre",
            "kpi_unidad",
            "kpi_meta",
        ]
        read_only_fields = fields
