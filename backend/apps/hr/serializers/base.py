from rest_framework import serializers

from apps.hr.models import (
    SolicitudAusencia,
    EstadoSolicitud,
    JornadaCalculada,
    TipoAusencia,
    Contrato,
    TipoContrato,
    CatalogoTipoContrato,
)


class JornadaAsistenciaSerializer(serializers.ModelSerializer):
    """Serializer simplificado para exponer jornadas de asistencia.

    Se adapta al tipo frontend `AttendanceRecord`:
    - id
    - user (identificador del empleado)
    - fecha
    - hora_entrada
    - hora_salida
    """

    user = serializers.SerializerMethodField()
    fecha = serializers.DateField()
    hora_entrada = serializers.SerializerMethodField()
    hora_salida = serializers.SerializerMethodField()

    class Meta:
        model = JornadaCalculada
        fields = [
            "id",
            "user",
            "fecha",
            "hora_entrada",
            "hora_salida",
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
        ]
        read_only_fields = ["id"]

    def to_representation(self, instance):  # type: ignore[override]
        data = super().to_representation(instance)
        # Adaptar el estado al formato esperado por el frontend
        mapping = {
            EstadoSolicitud.PENDIENTE: "pendiente",
            EstadoSolicitud.APROBADO: "aprobado",
            EstadoSolicitud.RECHAZADO: "rechazado",
            EstadoSolicitud.CANCELADO: "cancelado",
        }
        estado_raw = instance.estado
        data["estado"] = mapping.get(estado_raw, (estado_raw or "").lower())
        return data

    def get_user(self, obj):
        empleado = getattr(obj, "empleado", None)
        if empleado is None:
            return None
        codigo = getattr(empleado, "codigo_empleado", None)
        return codigo or str(empleado.id)

    def get_fecha_solicitud(self, obj):
        # No hay campo explícito de fecha de solicitud; se usa fecha_inicio
        return obj.fecha_inicio

    def get_tipo_solicitud(self, obj):
        tipo = getattr(obj, "tipo_ausencia", None)
        if tipo is None:
            return None
        return getattr(tipo, "nombre", None)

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

