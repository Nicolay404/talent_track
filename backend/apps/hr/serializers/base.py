from rest_framework import serializers

from apps.hr.models import (
    SolicitudAusencia,
    EstadoSolicitud,
    JornadaCalculada,
    TipoAusencia,
    Contrato,
    TipoContrato,
    CatalogoTipoContrato,
    Puesto,
    SaldoVacaciones,
)


class PuestoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Puesto
        fields = '__all__'


class JornadaAsistenciaSerializer(serializers.ModelSerializer):
    """Serializer simplificado para exponer jornadas de asistencia.

    Se adapta al tipo frontend `AttendanceRecord`:
    - id
    - user (identificador del empleado)
    - fecha
    - hora_entrada
    - hora_salida
    - empleado_nombre
    - email
    """

    user = serializers.SerializerMethodField()
    fecha = serializers.DateField()
    hora_entrada = serializers.SerializerMethodField()
    hora_salida = serializers.SerializerMethodField()
    empleado_nombre = serializers.ReadOnlyField(source='empleado.get_nombre_completo')
    email = serializers.ReadOnlyField(source='empleado.email')

    class Meta:
        model = JornadaCalculada
        fields = [
            "id",
            "user",
            "fecha",
            "hora_entrada",
            "hora_salida",
            "empleado_nombre",
            "email"
        ]

    def get_user(self, obj):
        empleado = getattr(obj, "empleado", None)
        if empleado is None:
            return None
        # Se prioriza el código de empleado si existe; si no, el id.
        codigo = getattr(empleado, "codigo_empleado", None)
        return codigo or str(empleado.id)

    def get_hora_entrada(self, obj):
        if obj.hora_primera_entrada:
            return obj.hora_primera_entrada.time().isoformat(timespec="minutes")
        return None

    def get_hora_salida(self, obj):
        if obj.hora_ultimo_salida:
            return obj.hora_ultimo_salida.time().isoformat(timespec="minutes")
        return None


class SolicitudAusenciaSerializer(serializers.ModelSerializer):
    """Serializer adaptado al tipo frontend `LeaveRequest`.

    Expone campos calculados para mantener la UI actual sin cambios
    significativos, mapeando desde el modelo `SolicitudAusencia`.
    """

    user = serializers.SerializerMethodField()
    fecha_solicitud = serializers.SerializerMethodField()
    tipo_solicitud = serializers.SerializerMethodField()
    dias_solicitados = serializers.SerializerMethodField()
    razon = serializers.SerializerMethodField()

    class Meta:
        model = SolicitudAusencia
        fields = [
            "id",
            "user",
            "fecha_solicitud",
            "fecha_inicio",
            "fecha_fin",
            "tipo_solicitud",
            "dias_solicitados",
            "estado",
            "razon",
            "motivo",
            "adjunto_url",
            "comentarios_gestion"
        ]
        read_only_fields = ["id", "adjunto_url"]

    def validate(self, data):
        """Validaciones de negocio para solicitudes."""
        fecha_inicio = data.get('fecha_inicio')
        fecha_fin = data.get('fecha_fin')

        if fecha_inicio and fecha_fin:
            if fecha_inicio > fecha_fin:
                raise serializers.ValidationError("La fecha de inicio no puede ser posterior a la fecha de fin.")
            
            from datetime import date
            if fecha_inicio < date.today():
                raise serializers.ValidationError("No puedes solicitar vacaciones para fechas pasadas.")

        return data

    def get_user(self, obj):
        empleado = getattr(obj, "empleado", None)
        if empleado is None:
            return "Empleado Desconocido"
        return f"{empleado.nombres} {empleado.apellidos}"

    def get_fecha_solicitud(self, obj):
        return obj.creado_el.date() if obj.creado_el else obj.fecha_inicio

    def get_tipo_solicitud(self, obj):
        tipo = getattr(obj, "tipo_ausencia", None)
        if tipo is None:
            return "Ausencia"
        return getattr(tipo, "nombre", "Ausencia")

    def get_dias_solicitados(self, obj):
        if obj.dias_habiles:
            return obj.dias_habiles
        return (obj.fecha_fin - obj.fecha_inicio).days + 1

    def get_razon(self, obj):
        return obj.motivo

    def get_dias_solicitados(self, obj):
        # Se usa el campo de dominio `dias_habiles`
        return obj.dias_habiles

    def get_razon(self, obj):
        return obj.motivo


class TipoAusenciaSerializer(serializers.ModelSerializer):
    """Serializer para el catálogo de tipos de ausencia.
    
    Mapea los campos del modelo TipoAusencia para exposición CRUD:
    - nombre: nombre del tipo de ausencia
    - afcta_sueldo (campo en DB): "es_remunerado" en la respuesta API
    - requiere_soporte: si requiere justificante/soporte
    - activo: si el tipo está activo
    """
    
    es_remunerado = serializers.BooleanField(source='afcta_sueldo')
    
    class Meta:
        model = TipoAusencia
        fields = ['id', 'nombre', 'es_remunerado', 'requiere_soporte', 'activo']
        read_only_fields = ['id']


class CatalogoTipoContratoSerializer(serializers.ModelSerializer):
    """Serializer para el catálogo de tipos de contrato.
    
    Expone los tipos de contrato disponibles globalmente en el sistema.
    """
    
    class Meta:
        model = CatalogoTipoContrato
        fields = ['id', 'nombre', 'descripcion', 'activo']
        read_only_fields = ['id']


class ContratoSerializer(serializers.ModelSerializer):
    """Serializer para el modelo Contrato.
    
    Expone la información detallada de contratos individuales de empleados.
    """
    
    class Meta:
        model = Contrato
        fields = ['id', 'tipo', 'salario_base', 'fecha_inicio', 'vigente']
        read_only_fields = ['id']


class SaldoVacacionesSerializer(serializers.ModelSerializer):
    class Meta:
        model = SaldoVacaciones
        fields = ["periodo", "dias_asignados", "dias_tomados", "dias_disponibles"]

