import uuid
from django.db import transaction
from rest_framework import serializers
from .models import RegistroAsistencia, SolicitudAusencia, Documento
from apps.hr.models import Empleado
from apps.users.serializers import UserSerializer
from apps.users.models import User
from apps.companies.serializers import EmpresaSerializer
from apps.companies.models import UnidadOrganizacional
from apps.hr.models import Puesto


class PuestoSerializer(serializers.ModelSerializer):
    """Serializer básico para Puesto (hr.Puesto).

    Se utiliza solo para exponer información de lectura
    del puesto asociado a un empleado legacy de RRHH.
    """

    class Meta:
        model = Puesto
        fields = [
            "id",
            "empresa_id",
            "nombre",
            "descripcion",
            "nivel",
            "salario_referencial",
            "unidad",
            "rol_asociado",
        ]


class EmpleadoSerializer(serializers.ModelSerializer):
    """
    Serializer para Empleado con blindaje de validaciones para creación atómica.
    Configurado para ignorar campos relacionales obligatorios del modelo durante
    la validación automática y gestionarlos manualmente en el método create.
    """
    puesto_data = PuestoSerializer(source='puesto', read_only=True)
    roles = serializers.SerializerMethodField()
    foto_url = serializers.SerializerMethodField()
    
    # Mapeo de campos para compatibilidad con el frontend
    departamento_id = serializers.UUIDField(source='sucursal_id', required=False, allow_null=True)
    puesto_id = serializers.IntegerField(required=False, allow_null=True)
    
    fecha_contratacion = serializers.DateField(source='fecha_ingreso', required=False)
    salario = serializers.SerializerMethodField()

    class Meta:
        model = Empleado
        # Blindar validaciones para que el serializer no exija campos que calculamos en el backend
        fields = [
            'id', 'nombres', 'apellidos', 'email', 'telefono', 'direccion', 
            'fecha_nacimiento', 'fecha_ingreso', 'fecha_salida', 'estado', 
            'puesto', 'sucursal', 'manager', 'empresa_id', 'documento', 
            'codigo_empleado', 'puesto_data', 'departamento_id', 'puesto_id', 
            'fecha_contratacion', 'salario', 'roles', 'foto_url', 'turnos'
        ]
        read_only_fields = ['id']
        extra_kwargs = {
            'usuario': {'read_only': True, 'required': False, 'allow_null': True},
            'empresa': {'read_only': True, 'required': False, 'allow_null': True},
            'empresa_id': {'read_only': True, 'required': False, 'allow_null': True},
            'puesto': {'required': False, 'allow_null': True},
            'sucursal': {'required': False, 'allow_null': True},
            'unidad': {'required': False, 'allow_null': True},
            'documento': {'required': False, 'allow_null': True},
            'codigo_empleado': {'required': False, 'allow_null': True},
            'estado': {'required': False, 'default': 'ACTIVO'},
            'fecha_ingreso': {'required': False},
        }

    def get_foto_url(self, obj):
        """Devuelve la URL absoluta de la foto si está disponible."""
        if not obj.foto_url:
            return None
        
        foto_path = obj.foto_url
        # Asegurar que la ruta comience con /media/ si es relativa y no lo tiene
        if not foto_path.startswith(('http://', 'https://', '/media/')):
            foto_path = f"/media/{foto_path}"

        request = self.context.get('request')
        if request:
            return request.build_absolute_uri(foto_path)
        return foto_path

    def get_salario(self, obj):
        """Retorna el salario del contrato vigente si existe."""
        if hasattr(obj, 'contratos'):
            contrato = obj.contratos.filter(vigente=True).first()
            return contrato.salario if contrato else None
        return None

    def get_roles(self, obj):
        """Retorna los roles del usuario asociado por email."""
        user = User.objects.filter(email=obj.email).first()
        if user:
            return [r.nombre for r in user.roles.all()]
        return []

    @transaction.atomic
    def create(self, validated_data):
        """
        Método create robusto que garantiza la creación atómica del Usuario y el Empleado.
        Asigna manualmente empresa, unidad y usuario para evitar errores de validación.
        """
        request = self.context.get('request')
        user_rrhh = request.user

        # 1. Recuperar departamento/unidad (ID) del frontend
        # Debido al uso de 'source', departemento_id llega como 'sucursal_id' en validated_data
        dep_id = (
            validated_data.pop('sucursal_id', None) or 
            validated_data.pop('departamento_id', None) or 
            self.initial_data.get('departamento_id') or
            self.initial_data.get('departamento')
        )
        
        unidad_encontrada = None
        if dep_id:
            # Validamos que sea un UUID válido antes de buscar
            try:
                unidad_encontrada = UnidadOrganizacional.objects.filter(id=dep_id).first()
            except (ValueError, ValidationError):
                pass

        # 1.1 Recuperar puesto_id
        puesto_id_val = (
            validated_data.pop('puesto_id', None) or 
            self.initial_data.get('puesto_id') or 
            self.initial_data.get('puesto')
        )
        puesto_encontrado = None
        if puesto_id_val:
            puesto_encontrado = Puesto.objects.filter(id=puesto_id_val).first()

        # 2. Obtener Empresa (Multitenancy) del responsable de RRHH
        try:
            # Requerimiento: user.empleado.empresa
            empresa_obj = user_rrhh.empleado.empresa
            empresa_id = empresa_obj.id if empresa_obj else user_rrhh.empresa_id
        except AttributeError:
            empresa_id = user_rrhh.empresa_id
            empresa_obj = None

        # 3. Datos de usuario para la cuenta de acceso
        email = validated_data.get('email')
        documento = validated_data.get('documento')

        if not email:
            raise serializers.ValidationError({"email": "El email corporativo es obligatorio."})

        # Evitar Error 500 por duplicado de email
        if User.objects.filter(email=email).exists():
            raise serializers.ValidationError(
                {"email": "Ya existe un usuario registrado con este correo electrónico."}
            )

        # 4. Crear el objeto User (Django Auth)
        # Username = email, Password = documento de identidad
        user = User.objects.create_user(
            username=email,
            email=email,
            password=documento,
            empresa_id=empresa_id
        )

        # 5. Crear el objeto Empleado con blindaje
        # Limpiamos validated_data de campos relacionales que asignaremos manualmente
        for field in ['usuario', 'empresa', 'unidad', 'sucursal', 'puesto']:
            validated_data.pop(field, None)
        
        empleado = Empleado(**validated_data)
        
        # Asignación manual de relaciones calculadas
        if hasattr(empleado, 'usuario'):
            empleado.usuario = user
        
        # Asignación de Empresa (soporte para FK o UUIDField)
        if empresa_id:
            empleado.empresa_id = empresa_id

        # Asignación de Unidad Organizacional / Sucursal
        if unidad_encontrada:
            empleado.sucursal = unidad_encontrada

        # Asignación de Puesto
        if puesto_encontrado:
            empleado.puesto = puesto_encontrado

        # Defaults de campos críticos para evitar errores de integridad en DB
        if not getattr(empleado, 'codigo_empleado', None):
            empleado.codigo_empleado = f"EMP-{uuid.uuid4().hex[:6].upper()}"
        
        if not getattr(empleado, 'estado', None):
            empleado.estado = 'ACTIVO'

        # 4.1 Recuperar turnos de validated_data antes de crear
        turnos_data = validated_data.pop('turnos', None)

        empleado.save()

        # 4.2 Asignar turnos después de guardar el objeto (necesita ID)
        if turnos_data:
            empleado.turnos.set(turnos_data)

        return empleado

    @transaction.atomic
    def update(self, instance, validated_data):
        """
        Método update robusto que sincroniza cambios con el Usuario de Django.
        """
        # 1. Sincronizar con Usuario si existe
        email = validated_data.get('email')
        nombres = validated_data.get('nombres')
        apellidos = validated_data.get('apellidos')

        # Buscar usuario por el email actual o por relación
        usuario = instance.usuario or User.objects.filter(email=instance.email).first()
        
        if usuario:
            # Si el email está cambiando, verificar duplicados
            if email and email != usuario.email:
                if User.objects.filter(email=email).exclude(id=usuario.id).exists():
                    raise serializers.ValidationError({"email": "Este email ya está en uso por otro usuario."})
                usuario.email = email
                usuario.username = email
            
            if nombres:
                usuario.first_name = nombres
            if apellidos:
                usuario.last_name = apellidos
            
            usuario.save()
            
            # Asegurar que la instancia tiene la relación
            if not instance.usuario:
                instance.usuario = usuario

        # 2. Validación de campos obligatorios para evitar errores de DB
        # sucursal_id y puesto_id vienen de departamento_id y puesto_id por el 'source'
        if 'sucursal_id' in validated_data and validated_data['sucursal_id'] is None:
            validated_data.pop('sucursal_id')
        
        if 'puesto_id' in validated_data and validated_data['puesto_id'] is None:
            validated_data.pop('puesto_id')

        # 2.1 Gestión de Turnos (ManyToMany)
        turnos_data = validated_data.pop('turnos', None)
        
        # 3. Actualizar el resto de campos automáticos
        instance = super().update(instance, validated_data)

        # 4. Asignar turnos si se proporcionan
        if turnos_data is not None:
            instance.turnos.set(turnos_data)
            
        return instance


class RegistroAsistenciaSerializer(serializers.ModelSerializer):
    empleado_data = EmpleadoSerializer(source='empleado', read_only=True)
    
    class Meta:
        model = RegistroAsistencia
        fields = [
            'id', 'empleado', 'empleado_data', 'fecha',
            'hora_entrada', 'hora_salida', 'observaciones', 'creado_el'
        ]
        read_only_fields = ['id', 'creado_el']
    
    def validate(self, data):
        """Validar que hora_salida sea después de hora_entrada."""
        if data.get('hora_entrada') and data.get('hora_salida'):
            if data['hora_salida'] <= data['hora_entrada']:
                raise serializers.ValidationError(
                    "La hora de salida debe ser posterior a la hora de entrada."
                )
        return data


class SolicitudAusenciaSerializer(serializers.ModelSerializer):
    empleado_data = EmpleadoSerializer(source='empleado', read_only=True)
    aprobado_por_data = UserSerializer(source='aprobado_por', read_only=True)
    
    class Meta:
        model = SolicitudAusencia
        fields = [
            'id', 'empleado', 'empleado_data', 'tipo_solicitud',
            'fecha_solicitud', 'fecha_inicio', 'fecha_fin',
            'dias_solicitados', 'razon', 'estado',
            'aprobado_por', 'aprobado_por_data', 'fecha_respuesta', 'creado_el'
        ]
        read_only_fields = ['id', 'fecha_solicitud', 'aprobado_por', 'fecha_respuesta', 'creado_el']
    
    def validate(self, data):
        """Validar fechas de la solicitud."""
        if data.get('fecha_inicio') and data.get('fecha_fin'):
            if data['fecha_fin'] < data['fecha_inicio']:
                raise serializers.ValidationError(
                    "La fecha de fin debe ser posterior a la fecha de inicio."
                )
        return data


class DocumentoSerializer(serializers.ModelSerializer):
    empleado_data = EmpleadoSerializer(source='empleado', read_only=True)
    empresa_data = EmpresaSerializer(source='empresa', read_only=True)
    subido_por_data = UserSerializer(source='subido_por', read_only=True)
    
    # Alias para compatibilidad con el frontend
    categoria = serializers.SerializerMethodField()
    archivo = serializers.CharField(source='archivo_url', read_only=True)
    fecha_subida = serializers.DateTimeField(source='creado_el', read_only=True)
    es_valido = serializers.SerializerMethodField()

    class Meta:
        model = Documento
        fields = [
            'id', 'empresa', 'empresa_data', 'empleado', 'empleado_data',
            'nombre', 'tipo', 'archivo_url', 'descripcion',
            'subido_por', 'subido_por_data', 'creado_el',
            'categoria', 'archivo', 'fecha_subida', 'es_valido'
        ]
        read_only_fields = ['id', 'subido_por', 'creado_el']

    def get_categoria(self, obj):
        # Mapeo simple: contrato/nomina -> Laboral, el resto -> Personal
        if obj.tipo in ['contrato', 'nomina', 'politica']:
            return 'Laboral'
        return 'Personal'

    def get_es_valido(self, obj):
        return True
