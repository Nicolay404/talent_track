from django.db import models
from django.contrib.auth.models import (
    AbstractBaseUser,
    PermissionsMixin,
    BaseUserManager,
)
from django.utils import timezone
import uuid


class UserManager(BaseUserManager):
    """Manager para el modelo de usuario basado en email."""

    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError("El usuario debe tener un email")

        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        if password:
            user.set_password(password)
        else:
            # Requerimos password en la API, pero permitimos crear sin él
            user.set_unusable_password()
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)

        if extra_fields.get("is_staff") is not True:
            raise ValueError("Superuser must have is_staff=True.")
        if extra_fields.get("is_superuser") is not True:
            raise ValueError("Superuser must have is_superuser=True.")

        return self.create_user(email, password, **extra_fields)


class User(AbstractBaseUser, PermissionsMixin):
    """Usuario personalizado que mapea 1:1 con la tabla `usuario`."""

    ESTADO_ACTIVO = "activo"
    ESTADO_BLOQUEADO = "bloqueado"

    ESTADO_CHOICES = [
        (ESTADO_ACTIVO, "Activo"),
        (ESTADO_BLOQUEADO, "Bloqueado"),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    empresa = models.ForeignKey(
        "companies.Empresa",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="usuarios",
        db_column="empresa_id",
    )
    email = models.EmailField(max_length=150, unique=True, db_column="email")
    username = models.CharField(
        max_length=150,
        blank=True,
        null=True,
        db_column="username",
    )
    # En el esquema SQL es una FK a empleado.id; de momento se modela como UUID
    empleado_id = models.UUIDField(
        blank=True,
        null=True,
        db_column="empleado_id",
    )
    # Django almacena el hash en `password`, mapeado a la columna password_hash
    password = models.CharField(
        max_length=255,
        db_column="password_hash",
    )
    mfa_habilitado = models.BooleanField(default=False, db_column="mfa_habilitado")
    estado = models.CharField(
        max_length=20,
        choices=ESTADO_CHOICES,
        default=ESTADO_ACTIVO,
        db_column="estado",
    )
    ultimo_acceso = models.DateTimeField(
        blank=True,
        null=True,
        db_column="ultimo_acceso",
    )
    creado_el = models.DateTimeField(
        default=timezone.now,
        editable=False,
        db_column="creado_el",
    )
    avatar = models.ImageField(
        upload_to='avatars/',
        blank=True,
        null=True,
        db_column="avatar",
    )

    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)

    roles = models.ManyToManyField(
        "Role",
        through="UserRole",
        related_name="usuarios",
    )

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = []

    objects = UserManager()

    class Meta:
        db_table = "usuario"

    def __str__(self):
        return self.email or str(self.id)


class Role(models.Model):
    """Rol de usuario (`rol`). Puede ser global (empresa null) o por empresa."""

    ROLE_SUPERADMIN = "superadmin"
    ROLE_ADMIN_RRHH = "admin_rrhh"
    ROLE_MANAGER = "manager"
    ROLE_EMPLEADO = "empleado"
    ROLE_AUDITOR = "auditor"

    ROLE_CHOICES = [
        (ROLE_SUPERADMIN, "SuperAdmin"),
        (ROLE_ADMIN_RRHH, "Admin RRHH"),
        (ROLE_MANAGER, "Manager"),
        (ROLE_EMPLEADO, "Empleado"),
        (ROLE_AUDITOR, "Auditor"),
    ]

    ESTADO_ACTIVO = "activo"
    ESTADO_INACTIVO = "inactivo"

    ESTADO_CHOICES = [
        (ESTADO_ACTIVO, "Activo"),
        (ESTADO_INACTIVO, "Inactivo"),
    ]

    id = models.AutoField(primary_key=True)
    empresa = models.ForeignKey(
        "companies.Empresa",
        null=True,
        blank=True,
        on_delete=models.CASCADE,
        related_name="roles",
        db_column="empresa_id",
    )
    nombre = models.CharField(max_length=50, choices=ROLE_CHOICES, db_column="nombre")
    descripcion = models.TextField(blank=True, null=True, db_column="descripcion")
    estado = models.CharField(
        max_length=20,
        choices=ESTADO_CHOICES,
        default=ESTADO_ACTIVO,
        db_column="estado",
    )
    permisos = models.ManyToManyField(
        "Permiso",
        through="users.RolPermiso",
        related_name="roles",
    )

    class Meta:
        db_table = "rol"

    def __str__(self):
        if self.empresa_id:
            return f"{self.nombre} ({self.empresa_id})"
        return self.nombre


class UserRole(models.Model):
    """Tabla intermedia usuario_rol con PK propio."""

    id = models.AutoField(primary_key=True)
    usuario = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="usuario_roles",
        db_column="usuario_id",
    )
    rol = models.ForeignKey(
        Role,
        on_delete=models.CASCADE,
        related_name="rol_usuarios",
        db_column="rol_id",
    )

    class Meta:
        db_table = "usuario_rol"
        constraints = [
            models.UniqueConstraint(
                fields=["usuario", "rol"],
                name="uq_usuario_rol_usuario_rol",
            )
        ]

    def __str__(self):
        return f"{self.usuario} - {self.rol}"


class Permiso(models.Model):
    """Permiso granular (`permiso`). A futuro se puede relacionar con roles."""

    CATEGORIA_CHOICES = [
        ('usuarios', 'Usuarios'),
        ('empresas', 'Empresas'),
        ('empleados', 'Empleados'),
        ('asistencia', 'Asistencia'),
        ('solicitudes', 'Solicitudes'),
        ('documentos', 'Documentos'),
        ('reportes', 'Reportes'),
        ('configuracion', 'Configuración'),
        ('auditoria', 'Auditoría'),
    ]

    id = models.AutoField(primary_key=True)
    codigo = models.CharField(max_length=150, unique=True, db_column="codigo")
    nombre = models.CharField(max_length=100, blank=True, null=True, db_column="nombre")
    descripcion = models.TextField(blank=True, null=True, db_column="descripcion")
    categoria = models.CharField(
        max_length=50,
        choices=CATEGORIA_CHOICES,
        default='usuarios',
        db_column="categoria"
    )
    activo = models.BooleanField(default=True, db_column="activo")

    class Meta:
        db_table = "permiso"
        ordering = ['categoria', 'codigo']

    def __str__(self):
        return f"{self.codigo} - {self.nombre or self.descripcion}"


# Importar modelos extendidos para que estén disponibles
from .models_extended import RolPermiso, ConfiguracionAuth, IntentoLogin
