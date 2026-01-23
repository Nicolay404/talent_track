from django.contrib import admin
# from .models import Empleado  # Ahora es abstracto, usar hr.Empleado
from .models import RegistroAsistencia, SolicitudAusencia, Documento


@admin.register(RegistroAsistencia)
class RegistroAsistenciaAdmin(admin.ModelAdmin):
    list_display = ('empleado', 'fecha', 'hora_entrada', 'hora_salida')
    list_filter = ('fecha',)
    search_fields = ('empleado__nombres', 'empleado__apellidos')


@admin.register(SolicitudAusencia)
class SolicitudAusenciaAdmin(admin.ModelAdmin):
    list_display = ('empleado', 'tipo_solicitud', 'fecha_inicio', 'fecha_fin', 'estado')
    list_filter = ('tipo_solicitud', 'estado')
    search_fields = ('empleado__nombres', 'empleado__apellidos')


@admin.register(Documento)
class DocumentoAdmin(admin.ModelAdmin):
    list_display = ('nombre', 'tipo', 'empresa', 'empleado', 'creado_el')
    list_filter = ('tipo', 'empresa')
    search_fields = ('nombre', 'descripcion')
