
import os
import django
import sys

# Setup Django environment
sys.path.append(os.getcwd())
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'talenttrack_api.settings')
django.setup()

from django.contrib.auth import get_user_model
from apps.hr.models import Empleado, Puesto
from apps.companies.models import Empresa, Sucursal, TipoSucursal
from apps.hr.models.empleado import EstadoEmpleado
import datetime

User = get_user_model()

def fix_user_credentials():
    email = "empleado@empresa.com"
    password = "empleado123"
    
    # 1. Ensure User exists and password is correct
    try:
        user = User.objects.get(email=email)
        print(f"User {email} found.")
        if not user.check_password(password):
            print("Password incorrect. Updating password...")
            user.set_password(password)
            user.save()
            print("Password updated.")
        else:
            print("Password is correct.")
    except User.DoesNotExist:
        print(f"User {email} not found. Creating...")
        user = User.objects.create_user(email=email, password=password, username=email) # username field might be required depending on AbstractUser
        print("User created.")

    # 2. Ensure Empleado exists
    try:
        empleado = Empleado.objects.get(email=email)
        print(f"Empleado record for {email} found. ID: {empleado.id}")
    except Empleado.DoesNotExist:
        print(f"Empleado record for {email} NOT found. Creating...")
        
        # We need an Empresa, Sucursal, Puesto to create an Empleado
        empresa = Empresa.objects.first()
        if not empresa:
            print("No Empresa found. Creating default Empresa...")
            empresa = Empresa.objects.create(razon_social="Default Corp", ruc_nit="00000000000")
            
        sucursal = Sucursal.objects.filter(empresa_id=empresa.id).first()
        if not sucursal:
             print("No Sucursal found. Creating default Sucursal...")
             sucursal = Sucursal.objects.create(
                empresa_id=empresa.id,
                nombre="Principal",
                tipo=TipoSucursal.SEDE
            )
             
        puesto = Puesto.objects.filter(empresa_id=empresa.id).first()
        if not puesto:
             print("No Puesto found. Creating default Puesto...")
             puesto = Puesto.objects.create(
                empresa_id=empresa.id,
                nombre="Empleado Genérico",
                unidad=sucursal,
                nivel="Operativo"
            )

        empleado = Empleado.objects.create(
            empresa_id=empresa.id,
            email=email,
            nombres="Empleado",
            apellidos="Demo",
            documento="DNI123456",
            codigo_empleado="EMP-DEMO-001",
            estado=EstadoEmpleado.ACTIVO,
            fecha_ingreso=datetime.date.today(),
            sucursal=sucursal,
            puesto=puesto
        )
        print(f"Empleado record created. ID: {empleado.id}")

if __name__ == "__main__":
    fix_user_credentials()
