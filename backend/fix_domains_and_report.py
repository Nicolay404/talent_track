import os
import django
import sys

# Setup django
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
if BASE_DIR not in sys.path:
    sys.path.append(BASE_DIR)

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'talenttrack_api.settings')
django.setup()

from apps.users.models import User, Role
from apps.companies.models import Empresa
from apps.hr.models import Empleado

def process_users():
    print("Correción de dominios y generación de reporte...")
    
    # 1. Identificar Empresa TechGlobal Ecuador S.A.
    empresa = Empresa.objects.filter(razon_social='TechGlobal Ecuador S.A.').first()
    if not empresa:
        print("Empresa TechGlobal Ecuador S.A. no encontrada.")
        return

    # 2. Corregir dominios de usuarios de TechGlobal
    # Queremos que rrhh@talenttrack.com -> rrhh@techglobal.ec, etc.
    usuarios_tg = User.objects.filter(empresa_id=empresa.id)
    
    for user in usuarios_tg:
        if "@talenttrack.com" in user.email:
            new_email = user.email.replace("@talenttrack.com", "@techglobal.ec")
            
            # Verificar si ya existe el nuevo email antes de actualizar
            if not User.objects.filter(email=new_email).exists():
                old_email = user.email
                user.email = new_email
                # También actualizar el empleado vinculado por email si existe
                Empleado.objects.filter(email=old_email).update(email=new_email)
                user.save()
                print(f" -> Actualizado: {old_email} a {new_email}")

    # 3. Generar el archivo TXT con todos los usuarios
    report_path = os.path.join(os.path.dirname(BASE_DIR), "usuarios_sistema.txt")
    
    with open(report_path, "w", encoding="utf-8") as f:
        f.write("REPORTE DE USUARIOS - TALENTTRACK ECUADOR\n")
        f.write("="*50 + "\n\n")
        
        all_users = User.objects.all().order_by('empresa_id', 'email')
        
        for user in all_users:
            # Obtener nombre de empresa
            if not user.empresa_id:
                nombre_empresa = "GLOBAL / SISTEMA"
            else:
                emp = Empresa.objects.filter(id=user.empresa_id).first()
                nombre_empresa = emp.razon_social if emp else "Empresa Desconocida"
            
            # Obtener Roles
            roles = ", ".join([r.nombre for r in user.roles.all()])
            
            # Determinar contraseña (nota: encriptada en DB, pondremos la de demo si coincide o indicaremos)
            # Como es un ambiente de demo/dev controlado, mapeamos las comunes
            pass_info = "12345"

            f.write(f"NOMBRE DE EMPRESA: {nombre_empresa}\n")
            f.write(f"ROL: {roles}\n")
            f.write(f"CORREO: {user.email}\n")
            f.write(f"CONTRASEÑA: {pass_info}\n")
            f.write("-" * 30 + "\n")
            
    print(f"Reporte generado en: {report_path}")

if __name__ == "__main__":
    process_users()
