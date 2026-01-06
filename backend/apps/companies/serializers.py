from rest_framework import serializers

from .models import Empresa, UnidadOrganizacional, EmpresaUsuario


class EmpresaSerializer(serializers.ModelSerializer):
    """Serializer alineado con el modelo Empresa actual.

    - Expone "name" como alias de razon_social para el frontend.
    - Usa "ruc" como alias de ruc_nit.
        - Campos de contacto (email, telefono, direccion, pais, moneda) se aceptan
            pero no se persisten todavía en el modelo.
    - Contadores de personal se exponen como 0 por ahora.
    """

    name = serializers.CharField(source="razon_social", read_only=True)
    ruc = serializers.CharField(
        source="ruc_nit", required=False, allow_blank=True, allow_null=True
    )
    # Campos de contacto y localización (no mapeados a modelo aún)
    email = serializers.EmailField(
        required=False, allow_blank=True, allow_null=True, write_only=True
    )
    telefono = serializers.CharField(
        required=False, allow_blank=True, allow_null=True, write_only=True
    )
    direccion = serializers.CharField(
        required=False, allow_blank=True, allow_null=True, write_only=True
    )
    pais = serializers.CharField(
        required=False, allow_blank=True, allow_null=True, write_only=True
    )
    moneda = serializers.CharField(
        required=False, allow_blank=True, allow_null=True, write_only=True
    )

    employeesCount = serializers.SerializerMethodField()
    adminsCount = serializers.SerializerMethodField()
    auditorsCount = serializers.SerializerMethodField()
    creada_el = serializers.DateTimeField(source="fecha_creacion", read_only=True)

    class Meta:
        model = Empresa
        fields = [
            "id",
            "name",
            "razon_social",
            "nombre_comercial",
            "ruc_nit",
            "ruc",
            "email",
            "telefono",
            "direccion",
            "pais",
            "moneda",
            "plan",
            "estado",
            "creada_el",
            "employeesCount",
            "adminsCount",
            "auditorsCount",
        ]
        read_only_fields = [
            "id",
            "name",
            "creada_el",
            "employeesCount",
            "adminsCount",
            "auditorsCount",
        ]

    def create(self, validated_data):
        # Eliminar campos que no existen en el modelo antes de crear
        for campo in ["email", "telefono", "direccion", "pais", "moneda"]:
            validated_data.pop(campo, None)
        return super().create(validated_data)

    def update(self, instance, validated_data):
        # Eliminar campos que no existen en el modelo antes de actualizar
        for campo in ["email", "telefono", "direccion", "pais", "moneda"]:
            validated_data.pop(campo, None)
        return super().update(instance, validated_data)

    def get_employeesCount(self, obj):
        """Contar empleados asociados a la empresa por rol."""
        from apps.users.models import Role
        return (
            EmpresaUsuario.objects.filter(
                empresa=obj,
                usuario__roles__nombre=Role.ROLE_EMPLEADO,
            )
            .distinct()
            .count()
        )

    def get_adminsCount(self, obj):
        """Contar admins RRHH asociados a la empresa."""
        from apps.users.models import Role
        return (
            EmpresaUsuario.objects.filter(
                empresa=obj,
                usuario__roles__nombre=Role.ROLE_ADMIN_RRHH,
            )
            .distinct()
            .count()
        )

    def get_auditorsCount(self, obj):
        """Contar auditores asociados a la empresa."""
        from apps.users.models import Role
        return (
            EmpresaUsuario.objects.filter(
                empresa=obj,
                usuario__roles__nombre=Role.ROLE_AUDITOR,
            )
            .distinct()
            .count()
        )


class UnidadOrganizacionalSerializer(serializers.ModelSerializer):
    """Serializer para la proxy UnidadOrganizacional (basada en Sucursal)."""

    class Meta:
        model = UnidadOrganizacional
        fields = [
            "id",
            "empresa_id",
            "nombre",
            "tipo",
            "sucursal_padre",
            "ubicacion",
            "estado",
            "creada_el",
        ]
        read_only_fields = ["id", "creada_el"]

