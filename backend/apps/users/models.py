from django.db import models
from django.contrib.auth.models import (
    AbstractBaseUser,
    PermissionsMixin,
    BaseUserManager,
)
from django.utils import timezone
import uuid


class EstadoUsuario(models.TextChoices):
    ACTIVO = "ACTIVO", "Activo"
    BLOQUEADO = "BLOQUEADO", "Bloqueado"


class UserManager(BaseUserManager):
    """Manager para el modelo de usuario basado en el dominio TalentTrack."""

    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError("El usuario debe tener un email")

        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        if password:
            user.set_password(password)
        else:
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
    """Cuenta de acceso al sistema según el dominio TalentTrack."""

    # PK UUID para alinear con la tabla existente ``usuario``
    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False,
    )

    # Multitenancy por empresaId (no ORM FK)
    empresa_id = models.BigIntegerField(
        null=True,
        blank=True,
        db_column="empresa_id",
    )

    username = models.CharField(
        max_length=150,
        unique=True,
        null=True,
        blank=True,
        db_column="username",
    )
    email = models.EmailField(max_length=150, unique=True, db_column="email")
    telefono = models.CharField(max_length=30, null=True, blank=True, db_column="telefono")

    # Django almacena el hash en `password`, mapeado a la columna password_hash
    password = models.CharField(
        max_length=255,
        db_column="password_hash",
    )

    estado = models.CharField(
        max_length=20,
        choices=EstadoUsuario.choices,
        default=EstadoUsuario.ACTIVO,
        db_column="estado",
    )
    mfa_habilitado = models.BooleanField(default=False, db_column="mfa_habilitado")

    creado_el = models.DateTimeField(
        default=timezone.now,
        editable=False,
        db_column="creado_el",
    )
    ultimo_acceso = models.DateTimeField(null=True, blank=True, db_column="ultimo_acceso")

    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)

    roles = models.ManyToManyField(
        "Role",
        through="UserRole",
        related_name="usuarios",
    )

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["username", "empresa_id"]

    objects = UserManager()

    class Meta:
        db_table = "usuario"

    # Métodos de dominio simples
    def esta_activo(self) -> bool:
        return self.estado == EstadoUsuario.ACTIVO

    def __str__(self):  # pragma: no cover
        return self.email or str(self.id)


class Role(models.Model):
    """Perfil de permisos (Rol) según el dominio."""

    # Códigos de rol usados en todo el dominio
    ROLE_SUPERADMIN = "superadmin"
    ROLE_ADMIN_RRHH = "admin_rrhh"
    ROLE_MANAGER = "manager"
    ROLE_EMPLEADO = "empleado"
    ROLE_AUDITOR = "auditor"

    id = models.BigAutoField(primary_key=True)
    nombre = models.CharField(max_length=50, db_column="nombre")
    descripcion = models.TextField(null=True, blank=True, db_column="descripcion")

    permisos = models.ManyToManyField(
        "Permiso",
        through="users.RolPermiso",
        related_name="roles",
    )

    class Meta:
        db_table = "rol"
        # En el esquema legacy actual no existe columna empresa_id;
        # mantenemos unicidad solo por nombre.
        unique_together = ("nombre",)

    def __str__(self):  # pragma: no cover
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

    id = models.BigAutoField(primary_key=True)
    empresa_id = models.BigIntegerField(null=True, blank=True, db_column="empresa_id")
    codigo = models.CharField(max_length=150, db_column="codigo")
    descripcion = models.TextField(blank=True, null=True, db_column="descripcion")

    class Meta:
        db_table = "permiso"
        ordering = ["codigo"]
        unique_together = ("empresa_id", "codigo")

    def __str__(self):  # pragma: no cover
        return self.codigo


"""Modelos de seguridad del dominio principal.

Además de User, Role, Permiso y UserRole, este módulo expone modelos
extendidos de seguridad definidos en ``models_extended.py`` para
funcionalidades avanzadas (configuración de autenticación, registro de
intentos de login, relación detallada rol-permiso).
"""


# Importar modelos extendidos para que estén disponibles en el ORM
from .models_extended import RolPermiso, ConfiguracionAuth, IntentoLogin
