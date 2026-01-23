import uuid
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone
from apps.users.models import User, Role, EstadoUsuario
from apps.hr.models.empleado import Empleado, EstadoEmpleado
from apps.hr.models.puesto import Puesto
from apps.companies.models import Empresa, Sucursal, EstadoEmpresa, TipoSucursal

class Command(BaseCommand):
    help = "Puebla la base de datos con usuarios de prueba y asegura integridad referencial."

    def handle(self, *args, **options):
        self.stdout.write(self.style.SUCCESS("\n--- INICIANDO SEED DE USUARIOS ---"))

        try:
            with transaction.atomic():
                # 1. Inicialización de Empresa Matriz
                empresa, _ = Empresa.objects.get_or_create(
                    ruc_nit="9999999999-1",
                    defaults={
                        "razon_social": "TalentTrack Global",
                        "nombre_comercial": "TalentTrack",
                    }
                )

                sucursal, _ = Sucursal.objects.get_or_create(
                    empresa_id=empresa.id,
                    nombre="Oficina Central",
                    defaults={
                        "tipo": TipoSucursal.SEDE,
                        "ubicacion": "Av. Principal 123, Ciudad",
                        "estado": EstadoEmpresa.ACTIVO,
                    }
                )

                # 2. Definición de Usuarios
                user_data = [
                    {
                        "email": "admin@talenttrack.com",
                        "password": "admin123",
                        "role_name": Role.ROLE_SUPERADMIN,
                        "puesto": "CEO / Administrador Global",
                        "is_superuser": True,
                        "is_staff": True,
                        "nombres": "Administrador",
                        "apellidos": "Global",
                        "doc": "00000001",
                        "codigo": "EMP-001"
                    },
                    {
                        "email": "rrhh@empresa.com",
                        "password": "rrhh123",
                        "role_name": Role.ROLE_ADMIN_RRHH,
                        "puesto": "Director de Talento Humano",
                        "is_superuser": False,
                        "is_staff": True,
                        "nombres": "Ana",
                        "apellidos": "RRHH",
                        "doc": "00000002",
                        "codigo": "EMP-002"
                    },
                    {
                        "email": "manager@empresa.com",
                        "password": "manager123",
                        "role_name": Role.ROLE_MANAGER,
                        "puesto": "Gerente de Operaciones",
                        "is_superuser": False,
                        "is_staff": False,
                        "nombres": "Carlos",
                        "apellidos": "Manager",
                        "doc": "00000003",
                        "codigo": "EMP-003"
                    },
                    {
                        "email": "empleado@empresa.com",
                        "password": "empleado123",
                        "role_name": Role.ROLE_EMPLEADO,
                        "puesto": "Analista de Sistemas",
                        "is_superuser": False,
                        "is_staff": False,
                        "nombres": "Juan",
                        "apellidos": "Empleado",
                        "doc": "00000004",
                        "codigo": "EMP-004"
                    },
                    {
                        "email": "auditor@talenttrack.com",
                        "password": "auditor123",
                        "role_name": Role.ROLE_AUDITOR,
                        "puesto": "Auditor de Cumplimiento",
                        "is_superuser": False,
                        "is_staff": True,
                        "nombres": "Elena",
                        "apellidos": "Auditora",
                        "doc": "00000005",
                        "codigo": "EMP-005"
                    },
                ]

                for data in user_data:
                    email = data["email"]
                    
                    # 3. Limpieza de Seguridad (Hard Reset por usuario)
                    Empleado.objects.filter(email=email).delete()
                    User.objects.filter(email=email).delete()

                    # 4. Creación de Usuario
                    user = User.objects.create_user(
                        email=email,
                        password=data["password"],
                        is_superuser=data["is_superuser"],
                        is_staff=data["is_staff"],
                        empresa_id=empresa.id,
                        first_name=data["nombres"],
                        last_name=data["apellidos"],
                        estado=EstadoUsuario.ACTIVO
                    )

                    # Asignar Rol
                    role, _ = Role.objects.get_or_create(
                        nombre=data["role_name"],
                        empresa=empresa,
                        defaults={"descripcion": f"Rol de {data['role_name']}"}
                    )
                    user.roles.add(role)

                    # 5. Creación de Puesto
                    puesto, _ = Puesto.objects.get_or_create(
                        nombre=data["puesto"],
                        empresa_id=empresa.id,
                        defaults={
                            "unidad": sucursal,
                            "nivel": "Nivel Senior" if "Gerente" in data["puesto"] else "Nivel Medio"
                        }
                    )

                    # 6. Creación de Empleado (Integridad Referencial)
                    Empleado.objects.create(
                        usuario=user,
                        empresa_id=empresa.id,
                        sucursal=sucursal,
                        puesto=puesto,
                        codigo_empleado=data["codigo"],
                        nombres=data["nombres"],
                        apellidos=data["apellidos"],
                        documento=data["doc"],
                        email=email,
                        estado=EstadoEmpleado.ACTIVO,
                        fecha_ingreso=timezone.now().date()
                    )

                    self.stdout.write(f" [✓] Usuario y Empleado creados: {email} ({data['role_name']})")

            self.stdout.write(self.style.SUCCESS("\n--- SEED COMPLETADO EXITOSAMENTE ---\n"))

        except Exception as e:
            self.stdout.write(self.style.ERROR(f"\n [!] ERROR DURANTE EL SEED: {str(e)}\n"))
            raise e
