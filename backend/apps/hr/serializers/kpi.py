from rest_framework import serializers
from ..models.kpi import DefinicionKPI, ResultadoKPI


class DefinicionKPISerializer(serializers.ModelSerializer):
    class Meta:
        model = DefinicionKPI
        fields = "__all__"


class ResultadoKPISerializer(serializers.ModelSerializer):
    definicion_nombre = serializers.ReadOnlyField(source="definicion.nombre")
    definicion_unidad = serializers.ReadOnlyField(source="definicion.unidad_medida")
    definicion_meta = serializers.ReadOnlyField(source="definicion.meta_por_defecto")
    cumplimiento_pct = serializers.SerializerMethodField()

    class Meta:
        model = ResultadoKPI
        fields = [
            "id",
            "definicion",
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
            meta = obj.definicion.meta_por_defecto
            if meta and meta > 0:
                return round((float(obj.valor_actual) / meta) * 100, 2)
        except (ValueError, TypeError):
            pass
        return 0
