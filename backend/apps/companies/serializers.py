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
    managersCount = serializers.SerializerMethodField()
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
            "managersCount",
            "auditorsCount",
        ]
        read_only_fields = [
            "id",
            "name",
            "creada_el",
            "employeesCount",
            "adminsCount",
            "managersCount",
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

    def _count_by_roles(self, obj, roles):
        """Helper para contar usuarios vinculados a una empresa con ciertos roles.
        
        Considera tanto el campo directo 'user.empresa_id' como la tabla intermedia 'EmpresaUsuario'.
        """
        from apps.users.models import User
        
        # 1. Usuarios con empresa_id directo
        direct_users = User.objects.filter(
            empresa_id=obj.id,
            roles__nombre__in=roles
        ).values_list('id', flat=True)
        
        # 2. Usuarios vinculados por EmpresaUsuario
        linked_users = EmpresaUsuario.objects.filter(
            empresa=obj,
            usuario__roles__nombre__in=roles
        ).values_list('usuario_id', flat=True)
        
        # Union y conteo
        total_unique_ids = set(list(direct_users) + list(linked_users))
        return len(total_unique_ids)

    def get_employeesCount(self, obj):
        """Contar empleados asociados a la empresa (robusto)."""
        return self._count_by_roles(obj, ["empleado", "EMPLEADO", "Employee"])

    def get_adminsCount(self, obj):
        """Contar admins RRHH asociados a la empresa (robusto)."""
        return self._count_by_roles(obj, ["admin_rrhh", "ADMIN_RRHH", "HR ADMIN", "Administrator"])

    def get_managersCount(self, obj):
        """Contar managers asociados a la empresa (robusto)."""
        return self._count_by_roles(obj, ["manager", "MANAGER", "Gerente"])

    def get_auditorsCount(self, obj):
        """Contar auditores asociados a la empresa (robusto)."""
        return self._count_by_roles(obj, ["auditor", "AUDITOR", "Auditor"])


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
        """Contar todos los usuarios activos vinculados a la empresa."""
        from apps.users.models import User, EstadoUsuario
        
        # Usuarios con empresa_id directo activos
        direct_ids = User.objects.filter(
            empresa_id=obj.id,
            estado=EstadoUsuario.ACTIVO
        ).values_list('id', flat=True)
        
        # Usuarios vinculados por EmpresaUsuario activos
        linked_ids = EmpresaUsuario.objects.filter(
            empresa=obj,
            usuario__estado=EstadoUsuario.ACTIVO
        ).values_list('usuario_id', flat=True)

        return len(set(list(direct_ids) + list(linked_ids)))

    def get_total_admins(self, obj):
        """Contar administradores (admin_rrhh/manager) activos de la empresa."""
        return self._count_by_roles(obj, ["admin_rrhh", "ADMIN_RRHH", "HR ADMIN", "Administrator", "manager", "MANAGER", "Gerente"])

    def get_administradores(self, obj):
        """Listado resumido de administradores para pestaña de seguridad.

        Incluye id, nombre_completo, email, estado y ultimo_acceso.
        """
        from apps.users.models import User, EstadoUsuario, Role

        # Roles que consideramos como 'admin'
        ADMIN_ROLES = [Role.ROLE_ADMIN_RRHH, Role.ROLE_MANAGER, "ADMIN_RRHH", "MANAGER", "HR ADMIN", "Gerente"]

        # 1. Usuarios con empresa_id directo y roles de admin
        users_direct = User.objects.filter(
            empresa_id=obj.id,
            estado=EstadoUsuario.ACTIVO,
            roles__nombre__in=ADMIN_ROLES
        ).distinct()
        
        # 2. Usuarios por EmpresaUsuario con roles de admin
        users_linked = User.objects.filter(
            empresa_usuarios__empresa=obj,
            estado=EstadoUsuario.ACTIVO,
            roles__nombre__in=ADMIN_ROLES
        ).distinct()

        # Combinar (evitando duplicados por ID)
        all_admins = {u.id: u for u in list(users_direct) + list(users_linked)}.values()

        administradores = []
        for user in all_admins:
            # Construir nombre completo de forma robusta
            nombre_completo = None
            try:
                empleado = getattr(user, "empleado", None)
                if not empleado:
                    # Intento de búsqueda reversa si el related_name es distinto
                    from apps.hr.models import Empleado
                    empleado = Empleado.objects.filter(usuario=user).first()

                if empleado:
                    nombres = getattr(empleado, "nombres", "") or ""
                    apellidos = getattr(empleado, "apellidos", "") or ""
                    nombre_completo = f"{nombres} {apellidos}".strip() or None
            except Exception:
                pass

            if not nombre_completo:
                # Fallback a first_name/last_name del User
                if user.first_name or user.last_name:
                    nombre_completo = f"{user.first_name or ''} {user.last_name or ''}".strip()
                else:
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
    
    # Redefinimos para permitir mayor precisión en el input antes de redondear en la vista
    latitud = serializers.DecimalField(max_digits=15, decimal_places=6, required=False, allow_null=True)
    longitud = serializers.DecimalField(max_digits=15, decimal_places=6, required=False, allow_null=True)

    class Meta:
        model = UnidadOrganizacional
        fields = [
            "id",
            "empresa_id",
            "nombre",
            "tipo",
            "sucursal_padre",
            "ubicacion",
            "latitud",
            "longitud",
            "radio_permitido",
            "estado",
            "creada_el",
        ]
        read_only_fields = ["id", "empresa_id", "creada_el"]
        extra_kwargs = {
            'sucursal_padre': {'required': False, 'allow_null': True}
        }

