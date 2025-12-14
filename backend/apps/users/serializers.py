from django.contrib.auth import get_user_model
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from .models import Role, UserRole


User = get_user_model()


class RoleSerializer(serializers.ModelSerializer):
    class Meta:
        model = Role
        fields = ["id", "empresa", "nombre", "descripcion"]
        read_only_fields = ["id"]


class UserSummaryRoleSerializer(serializers.ModelSerializer):
    class Meta:
        model = Role
        fields = ["id", "nombre", "empresa"]


class UserSerializer(serializers.ModelSerializer):
    roles = UserSummaryRoleSerializer(many=True, read_only=True)
    password = serializers.CharField(write_only=True, required=False, min_length=8)
    avatar = serializers.ImageField(required=False, allow_null=True)
    # Campos del empleado relacionado
    first_name = serializers.SerializerMethodField()
    last_name = serializers.SerializerMethodField()
    full_name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id",
            "email",
            "username",
            "empresa",
            "empleado_id",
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
    
    def get_first_name(self, obj):
        """Obtener nombres del empleado si existe."""
        if hasattr(obj, 'empleado'):
            return obj.empleado.nombres
        return ""
    
    def get_last_name(self, obj):
        """Obtener apellidos del empleado si existe."""
        if hasattr(obj, 'empleado'):
            return obj.empleado.apellidos
        return ""
    
    def get_full_name(self, obj):
        """Obtener nombre completo del empleado si existe."""
        if hasattr(obj, 'empleado'):
            return f"{obj.empleado.nombres} {obj.empleado.apellidos}"
        return obj.username or obj.email

    def create(self, validated_data):
        password = validated_data.pop("password")
        user = User.objects.create_user(password=password, **validated_data)
        return user

    def update(self, instance, validated_data):
        password = validated_data.pop("password", None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        if password:
            instance.set_password(password)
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

        # Agregamos información extra a la respuesta JSON
        data['user_id'] = str(self.user.id)
        data['email'] = self.user.email
        data['roles'] = [role.nombre for role in self.user.roles.all()]
        
        return data

