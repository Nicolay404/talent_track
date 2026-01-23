from rest_framework import serializers
from ..models.kpi import IndicadorDesempeno, ResultadoIndicador


class IndicadorDesempenoSerializer(serializers.ModelSerializer):
    class Meta:
        model = IndicadorDesempeno
        fields = "__all__"


class ResultadoIndicadorSerializer(serializers.ModelSerializer):
    definicion_nombre = serializers.ReadOnlyField(source="indicador.nombre")
    definicion_unidad = serializers.ReadOnlyField(source="indicador.unidad_medida")
    definicion_meta = serializers.ReadOnlyField(source="indicador.meta_optima")
    cumplimiento_pct = serializers.SerializerMethodField()

    class Meta:
        model = ResultadoIndicador
        fields = [
            "id",
            "indicador",
            "definicion_nombre",
            "definicion_unidad",
            "definicion_meta",
            "empleado",
            "periodo",
            "valor_actual",
            "cumplimiento_pct",
            "fecha_actualizacion",
        ]

    def get_cumplimiento_pct(self, obj):
        try:
            meta = obj.indicador.meta_optima
            if meta and meta > 0:
                return round((float(obj.valor_actual) / meta) * 100, 2)
        except (ValueError, TypeError):
            pass
        return 0
