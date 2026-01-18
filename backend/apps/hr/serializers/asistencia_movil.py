from __future__ import absolute_import
from rest_framework import serializers

class AsistenciaEntradaSerializer(serializers.Serializer):
    employee_id = serializers.IntegerField(required=True)
    fecha = serializers.DateField(required=True)
    hora_entrada = serializers.TimeField(required=True)
    gps_lat = serializers.DecimalField(max_digits=10, decimal_places=6, required=False, allow_null=True)
    gps_lng = serializers.DecimalField(max_digits=10, decimal_places=6, required=False, allow_null=True)
    imagen = serializers.ImageField(required=True)

class AsistenciaSalidaSerializer(serializers.Serializer):
    employee_id = serializers.IntegerField(required=True)
    fecha = serializers.DateField(required=True)
    hora_salida = serializers.TimeField(required=True)
    gps_lat = serializers.DecimalField(max_digits=10, decimal_places=6, required=False, allow_null=True)
    gps_lng = serializers.DecimalField(max_digits=10, decimal_places=6, required=False, allow_null=True)
    imagen = serializers.ImageField(required=True)

class HistorialRecienteSerializer(serializers.Serializer):
    fecha = serializers.DateField()
    hora_entrada = serializers.TimeField()
    hora_salida = serializers.TimeField(allow_null=True)
    horas_trabajadas = serializers.FloatField(allow_null=True)
    ubicacion = serializers.CharField(allow_null=True) # Could be lat,lng or address
    tipo = serializers.CharField()
