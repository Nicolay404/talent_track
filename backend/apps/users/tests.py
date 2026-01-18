"""
Tests unitarios para la aplicación de usuarios.

=== CONCEPTOS APLICADOS ===
- Semana 9: Testing (unitarios, integración)
- Semana 7: Autenticación JWT
- Semana 11: Clean Code (tests documentados)

Para ejecutar los tests:
    python manage.py test apps.users

Para ejecutar con cobertura:
    coverage run --source='apps' manage.py test
    coverage report
"""
from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APITestCase, APIClient
from rest_framework import status

from apps.users.models import User, Role, UserRole
from apps.companies.models import Empresa


class RoleModelTest(TestCase):
    """Tests para el modelo Role."""
    
    def test_crear_rol(self):
        """Test: Crear un rol correctamente."""
        rol = Role.objects.create(
            nombre=Role.ROLE_EMPLEADO,
            descripcion='Rol de empleado estándar'
        )
        self.assertEqual(rol.nombre, 'empleado')
        self.assertIsNotNone(rol.id)
    
    def test_rol_str(self):
        """Test: Representación string del rol."""
        rol = Role.objects.create(nombre=Role.ROLE_SUPERADMIN)
        self.assertEqual(str(rol), 'superadmin')


class UserModelTest(TestCase):
    """Tests para el modelo User."""
    
    def setUp(self):
        """Configuración inicial para cada test."""
        self.email = 'test@ejemplo.com'
        self.password = 'Contraseña123!'
    
    def test_crear_usuario(self):
        """Test: Crear usuario con email y password."""
        user = User.objects.create_user(
            email=self.email,
            password=self.password
        )
        self.assertEqual(user.email, self.email)
        self.assertTrue(user.check_password(self.password))
        self.assertTrue(user.is_active)
        self.assertFalse(user.is_staff)
    
    def test_crear_superusuario(self):
        """Test: Crear superusuario."""
        admin = User.objects.create_superuser(
            email='admin@ejemplo.com',
            password=self.password
        )
        self.assertTrue(admin.is_staff)
        self.assertTrue(admin.is_superuser)
    
    def test_email_requerido(self):
        """Test: El email es obligatorio."""
        with self.assertRaises(ValueError):
            User.objects.create_user(email='', password=self.password)
    
    def test_email_normalizado(self):
        """Test: El email se normaliza (minúsculas en dominio)."""
        user = User.objects.create_user(
            email='Test@EJEMPLO.COM',
            password=self.password
        )
        self.assertEqual(user.email, 'Test@ejemplo.com')
    
    def test_usuario_str(self):
        """Test: Representación string del usuario."""
        user = User.objects.create_user(
            email=self.email,
            password=self.password
        )
        self.assertEqual(str(user), self.email)


class UserRoleTest(TestCase):
    """Tests para la relación Usuario-Rol."""
    
    def setUp(self):
        """Configuración inicial."""
        self.user = User.objects.create_user(
            email='usuario@ejemplo.com',
            password='Contraseña123!'
        )
        self.rol = Role.objects.create(nombre=Role.ROLE_EMPLEADO)
    
    def test_asignar_rol_usuario(self):
        """Test: Asignar un rol a un usuario."""
        user_role = UserRole.objects.create(usuario=self.user, rol=self.rol)
        
        self.assertEqual(self.user.roles.count(), 1)
        self.assertEqual(self.user.roles.first(), self.rol)
    
    def test_constraint_unico_usuario_rol(self):
        """Test: No se puede asignar el mismo rol dos veces."""
        UserRole.objects.create(usuario=self.user, rol=self.rol)
        
        from django.db import IntegrityError
        with self.assertRaises(IntegrityError):
            UserRole.objects.create(usuario=self.user, rol=self.rol)


class AuthenticationAPITest(APITestCase):
    """
    Tests de integración para autenticación.
    
    [SEMANA 9] Tests E2E para endpoints de autenticación.
    """
    
    def setUp(self):
        """Configuración inicial."""
        self.user = User.objects.create_user(
            email='usuario@ejemplo.com',
            password='Contraseña123!',
            estado='activo'
        )
        self.login_url = reverse('token_obtain_pair')
        self.refresh_url = reverse('token_refresh')
    
    def test_login_exitoso(self):
        """Test: Login correcto devuelve tokens."""
        response = self.client.post(self.login_url, {
            'email': 'usuario@ejemplo.com',
            'password': 'Contraseña123!'
        })
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('access', response.data)
        self.assertIn('refresh', response.data)
        self.assertIn('user_id', response.data)
        self.assertIn('email', response.data)
    
    def test_login_password_incorrecto(self):
        """Test: Login con contraseña incorrecta falla."""
        response = self.client.post(self.login_url, {
            'email': 'usuario@ejemplo.com',
            'password': 'ContraseñaIncorrecta'
        })
        
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
    
    def test_login_usuario_inexistente(self):
        """Test: Login con usuario inexistente falla."""
        response = self.client.post(self.login_url, {
            'email': 'noexiste@ejemplo.com',
            'password': 'Contraseña123!'
        })
        
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
    
    def test_refresh_token(self):
        """Test: Refrescar token funciona correctamente."""
        # Primero hacer login para obtener tokens
        login_response = self.client.post(self.login_url, {
            'email': 'usuario@ejemplo.com',
            'password': 'Contraseña123!'
        })
        refresh_token = login_response.data['refresh']
        
        # Usar refresh token
        response = self.client.post(self.refresh_url, {
            'refresh': refresh_token
        })
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('access', response.data)


class UserAPITest(APITestCase):
    """
    Tests para el endpoint de usuarios.
    
    [SEMANA 7] Tests de permisos y autorización.
    """
    
    def setUp(self):
        """Configuración inicial."""
        # Crear roles
        self.rol_superadmin = Role.objects.create(nombre=Role.ROLE_SUPERADMIN)
        self.rol_empleado = Role.objects.create(nombre=Role.ROLE_EMPLEADO)
        
        # Crear superadmin
        self.superadmin = User.objects.create_user(
            email='admin@ejemplo.com',
            password='Admin123!'
        )
        UserRole.objects.create(usuario=self.superadmin, rol=self.rol_superadmin)
        
        # Crear empleado normal
        self.empleado = User.objects.create_user(
            email='empleado@ejemplo.com',
            password='Empleado123!'
        )
        UserRole.objects.create(usuario=self.empleado, rol=self.rol_empleado)
        
        self.users_url = reverse('user-list')
        self.me_url = reverse('user-me')
    
    def test_listar_usuarios_sin_autenticar(self):
        """Test: Listar usuarios sin autenticar devuelve 401."""
        response = self.client.get(self.users_url)
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
    
    def test_superadmin_puede_listar_usuarios(self):
        """Test: Superadmin puede listar todos los usuarios."""
        self.client.force_authenticate(user=self.superadmin)
        response = self.client.get(self.users_url)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        # Verificar paginación
        self.assertIn('results', response.data)
    
    def test_endpoint_me_devuelve_usuario_actual(self):
        """Test: /users/me/ devuelve el usuario autenticado."""
        self.client.force_authenticate(user=self.empleado)
        response = self.client.get(self.me_url)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['email'], 'empleado@ejemplo.com')
    
    def test_validacion_password_debil(self):
        """Test: Contraseña débil es rechazada."""
        self.client.force_authenticate(user=self.superadmin)
        response = self.client.post(self.users_url, {
            'email': 'nuevo@ejemplo.com',
            'password': '123'  # Muy corta
        })
        
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('password', response.data)


class PermisosPorRolTest(APITestCase):
    """
    Tests para verificar permisos por rol.
    
    [SEMANA 7] Verificar que la autorización funciona correctamente.
    """
    
    def setUp(self):
        """Configuración con empresa y usuarios."""
        # Crear empresa
        self.empresa = Empresa.objects.create(
            razon_social='Empresa Test S.A.',
            ruc_nit='1234567890'
        )
        
        # Crear roles
        self.rol_admin_rrhh = Role.objects.create(nombre=Role.ROLE_ADMIN_RRHH)
        self.rol_empleado = Role.objects.create(nombre=Role.ROLE_EMPLEADO)
        
        # Usuario Admin RRHH
        self.admin_rrhh = User.objects.create_user(
            email='rrhh@empresa.com',
            password='RRHH123!',
            empresa_id=self.empresa.id
        )
        UserRole.objects.create(usuario=self.admin_rrhh, rol=self.rol_admin_rrhh)
        
        # Usuario Empleado de la misma empresa
        self.empleado_misma_empresa = User.objects.create_user(
            email='empleado@empresa.com',
            password='Emp123!',
            empresa_id=self.empresa.id
        )
        UserRole.objects.create(usuario=self.empleado_misma_empresa, rol=self.rol_empleado)
        
        # Usuario de otra empresa
        self.otra_empresa = Empresa.objects.create(
            razon_social='Otra Empresa S.A.',
            ruc_nit='0987654321'
        )
        self.empleado_otra_empresa = User.objects.create_user(
            email='otro@otraempresa.com',
            password='Otro123!',
            empresa_id=self.otra_empresa.id
        )
    
    def test_admin_rrhh_ve_solo_su_empresa(self):
        """Test: Admin RRHH solo ve empleados de su empresa."""
        self.client.force_authenticate(user=self.admin_rrhh)
        response = self.client.get(reverse('user-list'))
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        # Debería contener al menos un empleado (el de su propia empresa)
        self.assertGreater(len(response.data['results']), 0)
        
        # Verificar que el empleado pertenece a la misma empresa que el admin RRHH
        for usuario in response.data['results']:
            self.assertEqual(usuario['empresa_id'], str(self.empresa.id))
    
    def test_empleado_no_puede_ver_otros_empleados(self):
        """Test: Empleado no puede ver a otros empleados."""
        self.client.force_authenticate(user=self.empleado)
        response = self.client.get(reverse('user-list'))
        
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
    
    def test_admin_otra_empresa_no_ve_empleados_de_la_mia(self):
        """Test: Admin de otra empresa no ve empleados de mi empresa."""
        self.client.force_authenticate(user=self.empleado_otra_empresa)
        response = self.client.get(reverse('user-list'))
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        # No debería encontrar empleados, ya que son de otra empresa
        self.assertEqual(len(response.data['results']), 0)
