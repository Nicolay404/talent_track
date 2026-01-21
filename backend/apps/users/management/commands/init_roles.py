from django.core.management.base import BaseCommand
from apps.users.models import Role, User, UserRole, EstadoUsuario
from apps.companies.models import Empresa, EstadoEmpresa, Sucursal
from apps.hr.models import Empleado, EstadoEmpleado, Puesto
from datetime import date

class Command(BaseCommand):
    help = 'Crea roles y usuarios de prueba iniciales de forma idempotente'

    def handle(self, *args, **options):
        self.stdout.write(self.style.MIGRATE_HEADING("Iniciando carga de datos iniciales..."))
        
        # 1. Crear Roles
        roles = ['superadmin', 'admin_rrhh', 'manager', 'empleado', 'auditor']
        for role_name in roles:
            role, created = Role.objects.get_or_create(nombre=role_name)
            if created:
                self.stdout.write(self.style.SUCCESS(f"Rol creado: {role_name}"))
            else:
                self.stdout.write(f"Rol ya existe: {role_name}")

        # 2. Crear usuarios de prueba para cada rol
        usuarios_prueba = [
            {
                'email': 'admin@talenttrack.com',
                'username': 'admin',
                'rol': 'superadmin',
                'password': 'admin123'
            },
            {
                'email': 'rrhh@empresa.com',
                'username': 'rrhh',
                'rol': 'admin_rrhh',
                'password': 'rrhh123'
            },
            {
                'email': 'manager@empresa.com',
                'username': 'manager',
                'rol': 'manager',
                'password': 'manager123'
            },
            {
                'email': 'empleado@empresa.com',
                'username': 'empleado',
                'rol': 'empleado',
                'password': 'empleado123'
            },
            {
                'email': 'auditor@talenttrack.com',
                'username': 'auditor',
                'rol': 'auditor',
                'password': 'auditor123'
            }
        ]

        for user_data in usuarios_prueba:
            try:
                # Verificar si el usuario ya existe
                user, created = User.objects.get_or_create(
                    email=user_data['email'],
                    defaults={
                        'username': user_data['username'],
                        'is_active': True,
                        'estado': EstadoUsuario.ACTIVO
                    }
                )
                
                if created:
                    user.set_password(user_data['password'])
                    user.save()
                    self.stdout.write(self.style.SUCCESS(f"Usuario creado: {user_data['email']}"))
                else:
                    self.stdout.write(f"Usuario ya existe: {user_data['email']}")
                
                # Asignar rol
                role = Role.objects.get(nombre=user_data['rol'])
                user_role, role_created = UserRole.objects.get_or_create(usuario=user, rol=role)
                
                if role_created:
                    self.stdout.write(f"  - Rol '{user_data['rol']}' asignado a {user_data['email']}")
                else:
                    self.stdout.write(f"  - El usuario {user_data['email']} ya tiene el rol '{user_data['rol']}'")
                    
            except Exception as e:
                self.stdout.write(self.style.ERROR(f"Error al crear usuario {user_data['email']}: {e}"))
        
        # 3. Crear empresa de prueba y empleados
        self.stdout.write(self.style.MIGRATE_LABEL("\nCreando empresa y empleados..."))
        empresa, created = Empresa.objects.get_or_create(
            razon_social='TechGlobal Inc.',
            defaults={
                'ruc_nit': '900123456-7',
                'estado': EstadoEmpresa.ACTIVO,
            }
        )
        if created:
            self.stdout.write(self.style.SUCCESS(f"Empresa creada: {empresa.razon_social}"))
        else:
            self.stdout.write(f"Empresa ya existe: {empresa.razon_social}")
        
        # 3.1 Crear Sucursal
        sucursal, _ = Sucursal.objects.get_or_create(
            empresa_id=empresa.id,
            nombre="Sede Central",
            defaults={'tipo': 'SEDE', 'ubicacion': 'Av. Principal 123'}
        )
        
        # 3.2 Crear Puesto
        puesto, _ = Puesto.objects.get_or_create(
            empresa_id=empresa.id,
            nombre="Desarrollador",
            defaults={'descripcion': 'Desarrollador de software'}
        )

        # Asignar empresa a usuarios y crear perfiles de empleados
        empleados_config = [
            {
                'email': 'admin@talenttrack.com',
                'nombres': 'Administrador',
                'apellidos': 'Sistema',
                'telefono': '+1234567890',
                'salario': 8000.00,
                'fecha_contratacion': date(2019, 1, 1)
            },
            {
                'email': 'rrhh@empresa.com',
                'nombres': 'Elena',
                'apellidos': 'Rodríguez',
                'telefono': '+1234567891',
                'salario': 5000.00,
                'fecha_contratacion': date(2020, 1, 10)
            },
            {
                'email': 'manager@empresa.com',
                'nombres': 'Miguel',
                'apellidos': 'López',
                'telefono': '+1234567892',
                'salario': 4500.00,
                'fecha_contratacion': date(2021, 6, 20)
            },
            {
                'email': 'empleado@empresa.com',
                'nombres': 'Carlos',
                'apellidos': 'Ruiz',
                'telefono': '+1234567893',
                'salario': 3000.00,
                'fecha_contratacion': date(2022, 3, 15)
            },
            {
                'email': 'auditor@talenttrack.com',
                'nombres': 'Alejandro',
                'apellidos': 'Auditor',
                'telefono': '+1234567894',
                'salario': 6000.00,
                'fecha_contratacion': date(2020, 6, 15)
            }
        ]
        
        for emp_data in empleados_config:
            try:
                user = User.objects.get(email=emp_data['email'])
                user.empresa_id = empresa.id
                user.estado = EstadoUsuario.ACTIVO
                user.save()

                empleado, created = Empleado.objects.get_or_create(
                    email=emp_data['email'],
                    defaults={
                        'empresa_id': empresa.id,
                        'codigo_empleado': f"EMP-{str(user.id)[:8]}",
                        'nombres': emp_data['nombres'],
                        'apellidos': emp_data['apellidos'],
                        'estado': EstadoEmpleado.ACTIVO,
                        'fecha_ingreso': emp_data.get('fecha_contratacion') or date.today(),
                        'sucursal': sucursal,
                        'puesto': puesto,
                        'documento': f"DOC-{str(user.id)[:8]}",
                    }
                )
                
                if created:
                    self.stdout.write(self.style.SUCCESS(f"Empleado creado: {empleado.nombres} {empleado.apellidos}"))
                else:
                    self.stdout.write(f"Empleado ya existe: {empleado.nombres} {empleado.apellidos}")
                    
            except Exception as e:
                self.stdout.write(self.style.ERROR(f"Error al crear empleado para {emp_data['email']}: {e}"))
        
        self.stdout.write(self.style.SUCCESS("\n✅ Datos iniciales cargados exitosamente!"))
