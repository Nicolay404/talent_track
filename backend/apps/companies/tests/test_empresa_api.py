import pytest
from rest_framework import status
from rest_framework.test import APIClient
from django.contrib.auth import get_user_model
from apps.users.models import Role, UserRole
from apps.companies.models import Empresa

User = get_user_model()

@pytest.fixture
def api_client():
    return APIClient()

@pytest.fixture
def superadmin_user(db):
    """Crea un usuario con rol SuperAdmin para las pruebas de API."""
    user = User.objects.create_user(
        email="superadmin@talenttrack.local",
        password="superpassword123",
        username="superadmin"
    )
    role, _ = Role.objects.get_or_create(nombre=Role.ROLE_SUPERADMIN)
    UserRole.objects.create(usuario=user, rol=role)
    return user

@pytest.mark.django_db
def test_crear_empresa_exitosa(api_client, superadmin_user):
    """
    PI-EMP-001: Validar la creación exitosa de una empresa mediante la API.
    
    Verifica que un SuperAdmin autenticado pueda registrar una empresa
    y que los datos persistan correctamente en la base de datos.
    """
    # 1. Autenticación forzada del SuperAdmin
    api_client.force_authenticate(user=superadmin_user)
    
    # 2. Datos de entrada (incluyendo bloque admin_rrhh requerido por el ViewSet)
    payload = {
        "razon_social": "Tech Solutions S.A.",
        "nombre_comercial": "Tech Solutions",
        "ruc_nit": "1790088776001",
        "pais": "Colombia",
        "moneda": "COP",
        "admin_rrhh": {
            "email": "admin@techsolutions.com",
            "password": "securePass123!",
            "username": "admin_tech"
        }
    }
    
    # 3. Ejecución de la petición POST
    response = api_client.post("/api/companies/empresas/", payload, format="json")
    
    # 4. Validaciones
    assert response.status_code == status.HTTP_201_CREATED
    
    # Validar persistencia en BD
    empresa_db = Empresa.objects.filter(ruc_nit="1790088776001").first()
    assert empresa_db is not None
    assert empresa_db.razon_social == "Tech Solutions S.A."
    
    # Validar que el usuario admin_rrhh se haya creado (Lógica del ViewSet)
    user_admin = User.objects.filter(email="admin@techsolutions.com").exists()
    assert user_admin is True
