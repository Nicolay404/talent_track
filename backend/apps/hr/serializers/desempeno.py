from rest_framework import serializers
from ..models.desempeno import Evaluacion


class EvaluacionSerializer(serializers.ModelSerializer):
    nombre_empleado = serializers.CharField(source='empleado.get_nombre_completo', read_only=True)
    nombre_evaluador = serializers.CharField(source='evaluador.get_full_name', read_only=True)
    puesto_empleado = serializers.CharField(source='empleado.puesto.nombre', read_only=True)
    foto_empleado = serializers.CharField(source='empleado.foto_url', read_only=True)

    class Meta:
        model = Evaluacion
        fields = [
            'id', 'empleado', 'nombre_empleado', 'puesto_empleado', 'foto_empleado',
            'evaluador', 'nombre_evaluador', 'periodo', 
            'puntaje_general', 'comentarios', 'estado', 'creado_el'
        ]
        read_only_fields = ['id', 'creado_el']
