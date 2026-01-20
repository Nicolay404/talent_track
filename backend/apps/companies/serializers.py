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


class EmpresaDetalleSerializer(EmpresaSerializer):
    """Serializer de detalle de empresa con estadísticas y administradores reales.

    Incluye:
    - total_empleados: número de usuarios/empleados activos vinculados a la empresa.
    - total_admins: número de usuarios con rol Administrador/Manager en la empresa.
    - administradores: listado resumido para pestaña de seguridad.
    """

    total_empleados = serializers.SerializerMethodField()
    total_admins = serializers.SerializerMethodField()
    administradores = serializers.SerializerMethodField()

    class Meta(EmpresaSerializer.Meta):
        fields = EmpresaSerializer.Meta.fields + [
            "total_empleados",
            "total_admins",
            "administradores",
        ]

    def get_total_empleados(self, obj):
        """Contar usuarios/empleados activos de la empresa."""
        from apps.users.models import EstadoUsuario, Role
        return (
            obj.empresa_usuarios.filter(
                usuario__estado=EstadoUsuario.ACTIVO,
                usuario__roles__nombre=Role.ROLE_EMPLEADO,
            )
            .distinct()
            .count()
        )

    def get_total_admins(self, obj):
        """Contar administradores (admin_rrhh/manager) activos de la empresa."""
        from apps.users.models import EstadoUsuario, Role
        return (
            obj.empresa_usuarios.filter(
                usuario__estado=EstadoUsuario.ACTIVO,
                usuario__roles__nombre__in=[
                    Role.ROLE_ADMIN_RRHH,
                    Role.ROLE_MANAGER,
                ],
            )
            .distinct()
            .count()
        )

    def get_administradores(self, obj):
        """Listado resumido de administradores para pestaña de seguridad.

        Incluye id, nombre_completo, email, estado y ultimo_acceso.
        """
        from apps.users.models import EstadoUsuario, Role

        administradores = []
        vistos = set()
        for enlace in obj.empresa_usuarios.all():
            user = enlace.usuario
            if user.id in vistos:
                continue
            if user.estado != EstadoUsuario.ACTIVO:
                continue
            # Determinar si tiene rol de admin/manager en memoria (aprovechando prefetch de roles)
            role_names = {r.nombre for r in user.roles.all()}
            if Role.ROLE_ADMIN_RRHH not in role_names and Role.ROLE_MANAGER not in role_names:
                continue

            vistos.add(user.id)

            # Construir nombre completo de forma robusta
            nombre_completo = None
            try:
                empleado = getattr(user, "empleado", None)
                if empleado:
                    nombres = getattr(empleado, "nombres", "") or ""
                    apellidos = getattr(empleado, "apellidos", "") or ""
                    nombre_completo = f"{nombres} {apellidos}".strip() or None
            except Exception:  # pragma: no cover - fallback defensivo
                pass

            if not nombre_completo:
                nombre_completo = user.username or user.email

            administradores.append(
                {
                    "id": str(user.id),
                    "nombre_completo": nombre_completo,
                    "email": user.email,
                    "estado": user.estado,
                    "ultimo_acceso": user.ultimo_acceso,
                }
            )

        return administradores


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
        read_only_fields = ["id", "empresa_id", "creada_el"]
        extra_kwargs = {
            'sucursal_padre': {'required': False, 'allow_null': True}
        }

