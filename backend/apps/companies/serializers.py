from rest_framework import serializers

from .models import Empresa, UnidadOrganizacional, Puesto


class EmpresaSerializer(serializers.ModelSerializer):
    name = serializers.CharField(source='razon_social', read_only=True)
    logo = serializers.CharField(source='logo_url', required=False, allow_blank=True, allow_null=True)
    employeesCount = serializers.SerializerMethodField()
    adminsCount = serializers.SerializerMethodField()
    auditorsCount = serializers.SerializerMethodField()
    
    class Meta:
        model = Empresa
        fields = [
            "id",
            "name",
            "razon_social",
            "nombre_comercial",
            "ruc",
            "pais",
            "moneda",
            "logo",
            "logo_url",
            "estado",
            "creada_el",
            "employeesCount",
            "adminsCount",
            "auditorsCount",
        ]
        read_only_fields = ["id", "creada_el", "name", "logo", "employeesCount", "adminsCount", "auditorsCount"]
    
    def get_employeesCount(self, obj):
        """Contar empleados de la empresa."""
        return obj.empleados.count()
    
    def get_adminsCount(self, obj):
        """Contar admins de RRHH de la empresa."""
        from apps.users.models import Role
        return obj.usuarios.filter(
            usuario_roles__rol__nombre=Role.ROLE_ADMIN_RRHH
        ).distinct().count()
    
    def get_auditorsCount(self, obj):
        """Contar auditores de la empresa."""
        from apps.users.models import Role
        return obj.usuarios.filter(
            usuario_roles__rol__nombre=Role.ROLE_AUDITOR
        ).distinct().count()


class UnidadOrganizacionalSerializer(serializers.ModelSerializer):
    class Meta:
        model = UnidadOrganizacional
        fields = [
            "id",
            "empresa",
            "nombre",
            "tipo",
            "padre",
            "ubicacion",
            "estado",
            "creada_el",
        ]
        read_only_fields = ["id", "creada_el"]


class PuestoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Puesto
        fields = [
            "id",
            "empresa",
            "nombre",
            "descripcion",
            "unidad",
            "nivel",
            "salario_referencial",
            "creada_el",
        ]
        read_only_fields = ["id", "creada_el"]
