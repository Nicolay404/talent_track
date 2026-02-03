import os
import sys

# Añadir el directorio raíz del proyecto al path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import os
import sys
import django
import json
import logging
from datetime import date

# 1. Configurar entorno Django
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "talenttrack_api.settings")
django.setup()

from django.db import transaction
from django.contrib.auth import get_user_model
from apps.companies.models import Empresa, UnidadOrganizacional
from apps.users.models import Role, UserRole
from apps.hr.models import Empleado, Contrato, Puesto, EstadoEmpleado, TipoContrato
# Asumiendo que UnidadOrganizacional se usa para Sucursales (si no, ajustaremos)
# Nota: Si Sucursal es un modelo distinto en companies, ajustar importación.
# Basado en la inspección anterior, usaremos UnidadOrganizacional como sucursal.

logging.basicConfig(level=logging.INFO, format='%(levelname)s: %(message)s')
logger = logging.getLogger(__name__)

User = get_user_model()

def load_demo_data(json_file_path="demo_data.json"):
    """
    Carga datos semilla desde un JSON para poblar la DB con empresas, admins y empleados.
    """
    if not os.path.exists(json_file_path):
        logger.error(f"Archivo {json_file_path} no encontrado.")
        return

    with open(json_file_path, 'r', encoding='utf-8') as f:
        data = json.load(f)

    logger.info(f"Cargando {len(data)} empresas del archivo JSON...")

    try:
        with transaction.atomic():
            # Asegurar roles básicos
            rol_admin_rrhh, _ = Role.objects.get_or_create(
                nombre=Role.ROLE_ADMIN_RRHH, 
                defaults={"descripcion": "Nivel Empresa: Gestión de estructura organizacional."}
            )
            
            for emp_data in data:
                # 1. Crear Empresa
                empresa, created = Empresa.objects.get_or_create(
                    ruc_nit=emp_data["ruc_nit"],
                    defaults={
                        "razon_social": emp_data["razon_social"],
                        "nombre_comercial": emp_data.get("nombre_comercial"),
                        "estado": "ACTIVO",
                        "plan": "PRO" # Damos plan PRO para probar todo
                    }
                )
                if created:
                    logger.info(f"Empresa creada: {empresa.nombre_comercial}")
                else:
                    logger.info(f"Empresa ya existe: {empresa.nombre_comercial}")

                # 2. Crear Admin de Empresa (Usuario)
                admin_email = emp_data["admin_email"]
                if not User.objects.filter(email=admin_email).exists():
                    # Generar username único combinando parte del email o usando el email completo si cabe
                    # Ej: admin_technova
                    username_base = admin_email.split('@')[0]
                    company_suffix = admin_email.split('@')[1].split('.')[0]
                    unique_username = f"{username_base}_{company_suffix}"[:150]

                    user_admin = User.objects.create_user(
                        email=admin_email,
                        username=unique_username,
                        password=emp_data["admin_pass"],
                        empresa_id=empresa.id,
                        telefono="999888777",
                        is_staff=False
                    )
                    # Asignar rol
                    UserRole.objects.create(usuario=user_admin, rol=rol_admin_rrhh)
                    logger.info(f" -> Admin creado: {admin_email}")
                else:
                    logger.info(f" -> Admin ya existe: {admin_email}")

                # 3. Crear Sucursales (UnidadOrganizacional) y Puestos
                sucursales_map = {} # nombre -> objeto
                for suc_nombre in emp_data["sucursales"]:
                    sucursal, _ = UnidadOrganizacional.objects.get_or_create(
                        nombre=suc_nombre,
                        empresa_id=empresa.id,
                        defaults={
                            "tipo": "SEDE", # Ajustar según choices reales de tu modelo
                            "ubicacion": "Dirección por defecto"
                        }
                    )
                    sucursales_map[suc_nombre] = sucursal
                
                puestos_map = {} # nombre -> objeto
                for puesto_nombre in emp_data["puestos"]:
                    puesto, _ = Puesto.objects.get_or_create(
                        nombre=puesto_nombre,
                        empresa_id=empresa.id,
                        defaults={"descripcion": f"Puesto de {puesto_nombre}"}
                    )
                    puestos_map[puesto_nombre] = puesto

                # 4. Crear Empleados y Contratos
                for emp_detalle in emp_data["empleados"]:
                    # Buscar referencias
                    sucursal_obj = sucursales_map.get(emp_detalle["sucursal"])
                    puesto_obj = puestos_map.get(emp_detalle["puesto"])

                    if not sucursal_obj or not puesto_obj:
                        logger.warning(f" -> Saltando empleado {emp_detalle['nombres']}: Sucursal o Puesto no encontrado.")
                        continue

                    # Verificar unicidad básica por email
                    if Empleado.objects.filter(email=emp_detalle["email"]).exists():
                        logger.info(f" -> Empleado ya existe: {emp_detalle['email']}")
                        continue

                    # Crear usuario para el empleado si no existe
                    # Esto permite que el empleado se loguee en la app de asistencia
                    if not User.objects.filter(email=emp_detalle["email"]).exists():
                        user_emp = User.objects.create_user(
                            email=emp_detalle["email"],
                            password="Password123!", # Contraseña por defecto para empleados
                            empresa_id=empresa.id
                        )
                    else:
                        user_emp = User.objects.get(email=emp_detalle["email"])

                    # Crear Empleado
                    # Generar código simple
                    codigo_emp = f"EMP-{str(uuid.uuid4())[:6].upper()}"
                    
                    nuevo_empleado = Empleado.objects.create(
                        empresa_id=empresa.id,
                        codigo_empleado=codigo_emp,
                        nombres=emp_detalle["nombres"],
                        apellidos=emp_detalle["apellidos"],
                        email=emp_detalle["email"],
                        documento=f"DOC-{str(uuid.uuid4())[:8]}", # Dummy doc
                        estado=EstadoEmpleado.ACTIVO,
                        fecha_ingreso=emp_detalle["fecha_ingreso"],
                        # Relaciones
                        sucursal=sucursal_obj,
                        puesto=puesto_obj
                    )

                    # Crear Contrato Vigente
                    Contrato.objects.create(
                        empresa_id=empresa.id,
                        empleado=nuevo_empleado,
                        tipo=TipoContrato.INDEFINIDO,
                        salario_base=2500.00, # Añado salario por default para cumplir constraint
                        fecha_inicio=emp_detalle["fecha_ingreso"],
                        salario=emp_detalle["salario"]
                        # vigente se calcula o es default true
                    )
                    logger.info(f" -> Empleado contratado: {nuevo_empleado.nombres} {nuevo_empleado.apellidos}")

            logger.info("=== Carga de datos completada exitosamente ===")

    except Exception as e:
        logger.error(f"Error durante la carga de datos: {str(e)}")
        import traceback
        traceback.print_exc()

import uuid # Importar aquí por si acaso se necesitaba dentro

if __name__ == "__main__":
    load_demo_data()
