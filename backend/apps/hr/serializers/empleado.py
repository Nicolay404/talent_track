from rest_framework import serializers
from apps.hr.models.empleado import Empleado, EstadoEmpleado

class EmpleadoSerializer(serializers.ModelSerializer):
    nombre_completo = serializers.SerializerMethodField()
    cargo = serializers.SerializerMethodField()

    class Meta:
        model = Empleado
        fields = [
            'id', 'codigo_empleado', 'nombres', 'apellidos', 'nombre_completo',
            'email', 'telefono', 'foto_url', 'estado', 'fecha_ingreso',
            'sucursal', 'puesto', 'cargo', 'manager', 'turnos'
        ]

    def get_nombre_completo(self, obj):
        return obj.get_nombre_completo()

    def get_cargo(self, obj):
        return obj.puesto.nombre if obj.puesto else "N/A"
