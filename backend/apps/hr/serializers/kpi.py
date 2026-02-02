from rest_framework import serializers
from ..models.kpi import IndicadorDesempeno, ResultadoIndicador


class IndicadorDesempenoSerializer(serializers.ModelSerializer):
    class Meta:
        model = IndicadorDesempeno
        fields = "__all__"


class ResultadoIndicadorSerializer(serializers.ModelSerializer):
    definicion = serializers.SerializerMethodField()
    valor = serializers.FloatField(source="valor_actual")
    cumplimiento_pct = serializers.SerializerMethodField()

    class Meta:
        model = ResultadoIndicador
        fields = [
            "id",
            "indicador",
            "definicion",
            "empleado",
            "periodo",
            "valor",
            "cumplimiento_pct",
            "comentarios",
            "fecha_actualizacion",
        ]

    def get_definicion(self, obj):
        return {
            "nombre": obj.indicador.nombre,
            "descripcion": obj.indicador.descripcion,
            "unidad": obj.indicador.unidad_medida,
            "meta": obj.indicador.meta_optima
        }

    def get_cumplimiento_pct(self, obj):
        try:
            meta = obj.indicador.meta_optima
            if meta and meta > 0:
                return round((float(obj.valor_actual) / meta) * 100, 2)
        except (ValueError, TypeError):
            pass
        return 0
