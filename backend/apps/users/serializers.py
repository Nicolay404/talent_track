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
    
    """
    # Lista de roles asignados (solo lectura)
    roles = UserSummaryRoleSerializer(many=True, read_only=True)
    # Contraseña de escritura (min 8 caracteres)
    password = serializers.CharField(write_only=True, required=False, min_length=8)
    # Avatar del usuario (opcional)
    avatar = serializers.ImageField(required=False, allow_null=True)
    
    # Campo calculado solo para mostrar (Lectura)
    full_name = serializers.SerializerMethodField()
    empleado_id = serializers.SerializerMethodField()
    empresa_nombre = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id",
            "email",
            "username",
            "empresa_id",
            "empresa_nombre",
            "first_name",   # Es editable (Writable)
            "last_name",    # Es editable (Writable)
            "telefono",     # Es editable (Writable)
            "direccion",    # Es editable (Writable)
            "mfa_habilitado",
            "estado",
            "ultimo_acceso",
            "creado_el",
            "is_active",
            "is_staff",
            "roles",
            "password",
            "avatar",
            "full_name",    # Calculado
            "empleado_id",  # Calculado
        ]
        read_only_fields = [
            "id",
            "ultimo_acceso",
            "creado_el",
            "is_active",
            "is_staff",
            "full_name", # Solo full_name es read_only
            "empleado_id",
            "empresa_nombre",
        ]
    
    def get_full_name(self, obj):
        return f"{obj.first_name or ''} {obj.last_name or ''}".strip() or obj.email

    def get_empleado_id(self, obj):
        """Retorna el ID del empleado asociado por email si existe."""
        from apps.hr.models import Empleado
        try:
            empleado = Empleado.objects.get(email=obj.email)
            return empleado.id
        except (Empleado.DoesNotExist, ImportError):
            return None

    def get_empresa_nombre(self, obj):
        """Retorna el nombre comercial o razón social de la empresa."""
        if not obj.empresa_id:
            return "N/A"
        from apps.companies.models import Empresa
        try:
            empresa = Empresa.objects.get(id=obj.empresa_id)
            return empresa.nombre_comercial or empresa.razon_social
        except (Empresa.DoesNotExist, ImportError):
            return "Empresa no encontrada"
    
    def validate_password(self, value):
        """Validar fortaleza de contraseña."""
        try:
            validate_password(value)
        except DjangoValidationError as e:
            raise serializers.ValidationError(list(e.messages))
        return value
    
    def validate_email(self, value):
        """Validar email único y formato correcto."""
        value = value.lower().strip()
        queryset = User.objects.filter(email=value)
        if self.instance:
            queryset = queryset.exclude(pk=self.instance.pk)
        
        if queryset.exists():
            raise serializers.ValidationError("Ya existe un usuario con este email.")
        return value
    
    def get_full_name(self, obj):
        """Obtener nombre completo concatenado."""
        nombres = obj.first_name or ""
        apellidos = obj.last_name or ""
        full_name = f"{nombres} {apellidos}".strip()
        return full_name if full_name else (obj.username or obj.email)

    def create(self, validated_data):
        """Crear usuario con contraseña encriptada."""
        password = validated_data.pop("password", None)
        user = User.objects.create_user(password=password, **validated_data)
        logger.info(f"Usuario creado: {user.email}")
        return user

    def update(self, instance, validated_data):
        """Actualizar usuario, encriptando contraseña si se proporciona."""
        # Detectar si el email cambió para sincronizar con Empleado
        old_email = instance.email
        new_email = validated_data.get("email", old_email)
        
        # 1. Extraer password si viene
        password = validated_data.pop("password", None)
        
        # 2. Actualizar campos normales
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
            
        # 3. Actualizar password si vino
        if password:
            instance.set_password(password)
            logger.info(f"Contraseña actualizada para: {instance.email}")
            
        instance.save()

        # Sincronizar con Empleado si el email cambió
        if old_email != new_email:
            try:
                from apps.hr.models import Empleado
                empleado = Empleado.objects.filter(usuario=instance).first()
                if empleado:
                    empleado.email = new_email
                    empleado.save()
                    logger.info(f"Email sincronizado en Empleado para el usuario {instance.id}")
            except (ImportError, Exception) as e:
                logger.error(f"Error sincronizando email con Empleado: {e}")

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
        data = super().validate(attrs)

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
        except Exception as e:
            logger.error(f"Error registrando sesión activa: {e}")

        # Agregamos información extra a la respuesta JSON
        data['user_id'] = str(self.user.id)
        data['email'] = self.user.email
        data['roles'] = [role.nombre for role in self.user.roles.all()]
        
        return data