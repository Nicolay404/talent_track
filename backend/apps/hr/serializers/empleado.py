from rest_framework import serializers
from apps.hr.models.empleado import Empleado, EstadoEmpleado

class EmpleadoSerializer(serializers.ModelSerializer):
    nombre_completo = serializers.SerializerMethodField()
    cargo = serializers.SerializerMethodField()
    foto_url = serializers.SerializerMethodField()
    sucursal_id = serializers.ReadOnlyField()
    puesto_id = serializers.ReadOnlyField()

    class Meta:
        model = Empleado
        fields = [
            'id', 'codigo_empleado', 'nombres', 'apellidos', 'nombre_completo',
            'email', 'telefono', 'foto_url', 'estado', 'fecha_ingreso',
            'sucursal', 'sucursal_id', 'puesto', 'puesto_id', 'cargo', 'manager', 'turnos'
        ]

    def get_nombre_completo(self, obj):
        return obj.get_nombre_completo()

    def get_cargo(self, obj):
        return obj.puesto.nombre if obj.puesto else "N/A"

    def get_foto_url(self, obj):
        if not obj.foto_url:
            return None
        
        foto_path = obj.foto_url
        # Asegurar que la ruta comience con /media/ si es relativa y no lo tiene
        if not foto_path.startswith(('http://', 'https://', '/media/')):
            foto_path = f"/media/{foto_path}"
        
        request = self.context.get('request')
        if request is not None:
            # build_absolute_uri construirá la URL completa con dominio
            return request.build_absolute_uri(foto_path)
        return foto_path
