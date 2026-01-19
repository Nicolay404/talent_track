import pytest
from rest_framework import status
from rest_framework.test import APIClient
from django.contrib.auth import get_user_model
from apps.users.models import Role, UserRole
from apps.companies.models import Empresa
from apps.core.models import LogAuditoria

User = get_user_model()

@pytest.fixture
def api_client():
    return APIClient()

@pytest.fixture
def superadmin_user(db):
    """Fixture: SuperAdmin autenticado para el flujo de sistema."""
    user = User.objects.create_user(
        email="superadmin.system@talenttrack.local",
        password="systempassword123",
        username="superadmin_system"
    )
    role, _ = Role.objects.get_or_create(nombre=Role.ROLE_SUPERADMIN)
    UserRole.objects.create(usuario=user, rol=role)
    return user

@pytest.mark.django_db
def test_system_flow_creacion_empresa_con_auditoria(api_client, superadmin_user):
    """
    PS-EMP-001-AUTO: Flujo de Sistema Automatizado.
    
    Historia de Usuario:
    Como SuperAdmin, quiero registrar una nueva empresa y que el sistema
    deje traza de auditoría para asegurar la integridad y el seguimiento.
    """
    
    # 1. Autenticación (Simulada)
    # En un test de sistema real, esto podría ser un login vía POST /api/auth/login/
    # Para agilidad en CI/CD, usamos force_authenticate.
    api_client.force_authenticate(user=superadmin_user)
    
    # 2. Acción: Crear nueva empresa vía API
    payload = {
        "razon_social": "System Test Corp",
        "nombre_comercial": "System Test",
        "ruc_nit": "9999999999001",
        "pais": "Ecuador",
        "moneda": "USD",
        "admin_rrhh": {
            "email": "admin@systemtest.com",
            "password": "Password123!",
            "username": "admin_systemtest"
        }
    }
    
    print("\n[STEP 1] Enviando petición POST para creación de empresa...")
    response = api_client.post("/api/companies/empresas/", payload, format="json")
    
    # 3. Verificación Principal: Response y Base de Datos
    assert response.status_code == status.HTTP_201_CREATED
    empresa_id = response.data.get("id")
    assert Empresa.objects.filter(id=empresa_id).exists()
    print(f"[STEP 2] Empresa creada exitosamente con ID: {empresa_id}")
    
    # 4. Verificación de Sistema (CRÍTICO): Trazabilidad en Auditoría
    # Buscamos el log generado automáticamente por el sistema
    log_creacion = LogAuditoria.objects.filter(
        accion="CREAR_EMPRESA",
        entidad="Empresa",
        entidad_id=str(empresa_id)
    ).first()
    
    # Nota: Si este assert falla, significa que la integración Companies -> Core (Auditoría) está rota.
    assert log_creacion is not None, "ERROR: No se encontró el registro de auditoría 'CREAR_EMPRESA'."
    assert log_creacion.usuario_id == superadmin_user.id
    print("[STEP 3] Log de auditoría verificado correctamente.")
    
    # 5. Verificación de UI (Simulación): ¿Es visible en la lista?
    response_list = api_client.get("/api/companies/empresas/")
    assert response_list.status_code == status.HTTP_200_OK
    
    # Verificar que el nombre aparece en los resultados (simulando renderizado en tabla)
    nombres_empresas = [e["razon_social"] for e in response_list.data.get("results", [])]
    assert "System Test Corp" in nombres_empresas
    print("[STEP 4] Empresa visible en el listado general del SuperAdmin.")
