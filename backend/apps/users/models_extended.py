"""
Modelos extendidos para usuarios: permisos granulares y gestión de roles.
"""
from django.db import models
from django.utils import timezone


class RolPermiso(models.Model):
    """Relación entre roles y permisos."""
    
    id = models.AutoField(primary_key=True)
    rol = models.ForeignKey(
        'Role',
        on_delete=models.CASCADE,
        related_name='rol_permisos',
        db_column='rol_id'
    )
    permiso = models.ForeignKey(
        'Permiso',
        on_delete=models.CASCADE,
        related_name='permiso_roles',
        db_column='permiso_id'
    )
    otorgado_por = models.ForeignKey(
        'User',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='permisos_otorgados',
        db_column='otorgado_por_id'
    )
    creado_el = models.DateTimeField(default=timezone.now, editable=False, db_column='creado_el')

    class Meta:
        db_table = 'rol_permiso'
        unique_together = ['rol', 'permiso']
        verbose_name = 'Permiso de Rol'
        verbose_name_plural = 'Permisos de Roles'

    def __str__(self):
        return f"{self.rol.nombre} - {self.permiso.codigo}"


class ConfiguracionAuth(models.Model):
    """Configuración de métodos de autenticación."""
    
    id = models.AutoField(primary_key=True)
    empresa = models.ForeignKey(
        'companies.Empresa',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='config_auth',
        db_column='empresa_id'
    )
    # Métodos de autenticación
    password_habilitado = models.BooleanField(default=True, db_column='password_habilitado')
    mfa_requerido = models.BooleanField(default=False, db_column='mfa_requerido')
    sso_habilitado = models.BooleanField(default=False, db_column='sso_habilitado')
    sso_provider = models.CharField(max_length=50, blank=True, null=True, db_column='sso_provider')
    sso_config = models.JSONField(default=dict, db_column='sso_config')
    oauth_google = models.BooleanField(default=False, db_column='oauth_google')
    oauth_microsoft = models.BooleanField(default=False, db_column='oauth_microsoft')
    # Políticas de contraseña
    password_min_length = models.IntegerField(default=8, db_column='password_min_length')
    password_require_uppercase = models.BooleanField(default=True, db_column='password_require_uppercase')
    password_require_number = models.BooleanField(default=True, db_column='password_require_number')
    password_require_special = models.BooleanField(default=False, db_column='password_require_special')
    password_expiry_days = models.IntegerField(default=0, db_column='password_expiry_days')
    # Bloqueo de cuenta
    max_login_attempts = models.IntegerField(default=5, db_column='max_login_attempts')
    lockout_duration_minutes = models.IntegerField(default=15, db_column='lockout_duration_minutes')
    # Sesión
    session_timeout_minutes = models.IntegerField(default=30, db_column='session_timeout_minutes')
    single_session = models.BooleanField(default=False, db_column='single_session')
    
    actualizado_el = models.DateTimeField(auto_now=True, db_column='actualizado_el')

    class Meta:
        db_table = 'configuracion_auth'
        verbose_name = 'Configuración de Autenticación'
        verbose_name_plural = 'Configuraciones de Autenticación'

    def __str__(self):
        empresa_str = self.empresa.razon_social if self.empresa else 'Global'
        return f"Config Auth - {empresa_str}"


class IntentoLogin(models.Model):
    """Registro de intentos de login para seguridad."""
    
    id = models.UUIDField(primary_key=True, default=timezone.now, editable=False)
    email = models.CharField(max_length=150, db_column='email')
    exitoso = models.BooleanField(default=False, db_column='exitoso')
    ip = models.CharField(max_length=64, db_column='ip')
    user_agent = models.TextField(blank=True, null=True, db_column='user_agent')
    razon_fallo = models.CharField(max_length=100, blank=True, null=True, db_column='razon_fallo')
    fecha = models.DateTimeField(default=timezone.now, db_column='fecha')

    class Meta:
        db_table = 'intento_login'
        ordering = ['-fecha']
        indexes = [
            models.Index(fields=['email', 'fecha'], name='idx_intento_email_fecha'),
            models.Index(fields=['ip', 'fecha'], name='idx_intento_ip_fecha'),
        ]
        verbose_name = 'Intento de Login'
        verbose_name_plural = 'Intentos de Login'

    def __str__(self):
        estado = "Exitoso" if self.exitoso else "Fallido"
        return f"{self.email} - {estado} - {self.fecha}"
