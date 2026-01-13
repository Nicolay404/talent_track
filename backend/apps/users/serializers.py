"""
Serializers de la aplicación de usuarios.

=== CONCEPTOS APLICADOS ===
- Semana 5: Serialización de datos para API REST
- Semana 7: Validación de contraseñas seguras
- Semana 11: Clean Code (validaciones, documentación)
"""
import logging

from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.tokens import RefreshToken

from .models import Role, UserRole

# [CLEAN CODE - Semana 11] Logger profesional
logger = logging.getLogger('apps.users')

User = get_user_model()


class RoleSerializer(serializers.ModelSerializer):
    class Meta:
        model = Role
        fields = ["id", "nombre", "descripcion"]
        read_only_fields = ["id"]


class UserSummaryRoleSerializer(serializers.ModelSerializer):
    class Meta:
        model = Role
        fields = ["id", "nombre"]


class UserSerializer(serializers.ModelSerializer):
    """
    Serializer para el modelo User.
    
    [SEGURIDAD - Semana 7] Incluye validación de contraseña segura.
    [CLEAN CODE - Semana 11] Campos bien documentados.
    """
    # Lista de roles asignados (solo lectura)
    roles = UserSummaryRoleSerializer(many=True, read_only=True)
    # Contraseña de escritura (min 8 caracteres)
    password = serializers.CharField(write_only=True, required=False, min_length=8)
    # Avatar del usuario (opcional)
    avatar = serializers.ImageField(required=False, allow_null=True)
    
    # Campos derivados del empleado relacionado (lectura)
    first_name = serializers.SerializerMethodField()
    last_name = serializers.SerializerMethodField()
    full_name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id",
            "email",
            "username",
            "empresa_id",
            "telefono",
            "mfa_habilitado",
            "estado",
            "ultimo_acceso",
            "creado_el",
            "is_active",
            "is_staff",
            "roles",
            "password",
            "avatar",
            "first_name",
            "last_name",
            "full_name",
        ]
        read_only_fields = [
            "id",
            "ultimo_acceso",
            "creado_el",
            "is_active",
            "is_staff",
            "first_name",
            "last_name",
            "full_name",
        ]
    
    def validate_password(self, value):
        """
        [SEGURIDAD - Semana 7] Validar fortaleza de contraseña.
        
        Usa los validadores de Django:
        - Similitud con datos del usuario
        - Longitud mínima (8 caracteres)
        - Contraseñas comunes
        - Solo números
        """
        try:
            validate_password(value)
        except DjangoValidationError as e:
            raise serializers.ValidationError(list(e.messages))
        return value
    
    def validate_email(self, value):
        """
        [SEGURIDAD - Semana 7] Validar email único y formato correcto.
        """
        # Normalizar email a minúsculas
        value = value.lower().strip()
        
        # Verificar unicidad (excluyendo el usuario actual en update)
        queryset = User.objects.filter(email=value)
        if self.instance:
            queryset = queryset.exclude(pk=self.instance.pk)
        
        if queryset.exists():
            raise serializers.ValidationError("Ya existe un usuario con este email.")
        
        return value
    
    def get_first_name(self, obj):
        """Obtener nombres del empleado asociado si existe."""
        try:
            empleado = getattr(obj, 'empleado', None)
            if empleado:
                return empleado.nombres or ""
        except Exception:
            pass
        return ""
    
    def get_last_name(self, obj):
        """Obtener apellidos del empleado asociado si existe."""
        try:
            empleado = getattr(obj, 'empleado', None)
            if empleado:
                return empleado.apellidos or ""
        except Exception:
            pass
        return ""
    
    def get_full_name(self, obj):
        """Obtener nombre completo concatenado del empleado si existe."""
        try:
            empleado = getattr(obj, 'empleado', None)
            if empleado:
                nombres = empleado.nombres or ""
                apellidos = empleado.apellidos or ""
                full_name = f"{nombres} {apellidos}".strip()
                if full_name:
                    return full_name
        except Exception:
            pass
        return obj.username or obj.email

    def create(self, validated_data):
        """Crear usuario con contraseña encriptada (hashing)."""
        password = validated_data.pop("password")
        user = User.objects.create_user(password=password, **validated_data)
        logger.info(f"Usuario creado: {user.email}")
        return user

    def update(self, instance, validated_data):
        """Actualizar usuario, encriptando contraseña si se proporciona."""
        password = validated_data.pop("password", None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        if password:
            instance.set_password(password)
            logger.info(f"Contraseña actualizada para: {instance.email}")
        instance.save()
        return instance


class UserRoleSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserRole
        fields = ["id", "usuario", "rol"]
        read_only_fields = ["id"]


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    """
    Personalizamos el token para incluir información extra en la respuesta
    y asegurar que el campo de login sea 'email'.
    """
    
    def validate(self, attrs):
        # El padre ya maneja la autenticación usando USERNAME_FIELD (que es 'email')
        data = super().validate(attrs)

        # Registrar sesión activa asociando el refresh token al usuario
        try:
            from apps.core.models_extended import SesionActiva

            request = self.context.get('request')
            ip = request.META.get('REMOTE_ADDR', '') if request else ''
            user_agent = request.META.get('HTTP_USER_AGENT', '') if request else ''

            refresh_token_str = data.get('refresh')
            jti = None
            if refresh_token_str:
                try:
                    refresh_token = RefreshToken(refresh_token_str)
                    jti = str(refresh_token['jti'])
                except Exception:
                    jti = None

            if jti:
                SesionActiva.objects.create(
                    usuario=self.user,
                    token_hash=jti,
                    ip=ip,
                    user_agent=user_agent,
                )
        except Exception as e:  # pragma: no cover - logging defensivo
            logger.error(f"Error registrando sesión activa: {e}")

        # Agregamos información extra a la respuesta JSON
        data['user_id'] = str(self.user.id)
        data['email'] = self.user.email
        data['roles'] = [role.nombre for role in self.user.roles.all()]
        
        return data

