import pytest
from django.db import IntegrityError
from apps.companies.models import Empresa

@pytest.mark.django_db
def test_empresa_ruc_unicidad():
    """
    PU-EMP-001: Validar que no se permiten empresas con el mismo RUC/NIT.
    
    Escenario:
    1. Registrar una empresa "A" con un RUC específico.
    2. Intentar registrar una empresa "B" con el mismo RUC.
    3. Verificar que el sistema lanza un IntegrityError.
    """
    # Configuración de datos de prueba
    ruc_comun = "1790012345001"
    
    # 1. Crear la primera empresa
    Empresa.objects.create(
        razon_social="Corporación Delta S.A.",
        nombre_comercial="Delta Corp",
        ruc_nit=ruc_comun,
        pais="Ecuador",
        moneda="USD"
    )
    
    # 2. Intentar crear la segunda empresa con el mismo RUC/NIT
    # La clase Empresa en models.py define ruc_nit con unique=True
    with pytest.raises(IntegrityError):
        Empresa.objects.create(
            razon_social="Omega Industries",
            nombre_comercial="Omega",
            ruc_nit=ruc_comun,
            pais="Ecuador",
            moneda="USD"
        )
