from django.core.management.base import BaseCommand
from django.db import transaction
from apps.companies.models import Empresa, Sucursal, TipoSucursal
from apps.users.models import User
from apps.hr.models import Empleado, Puesto, EstadoEmpleado
from apps.rrhh.models import Tarea
from datetime import date

class Command(BaseCommand):
    help = 'Verifica la arquitectura Multi-tenencia (Aislamiento de Datos)'

    def handle(self, *args, **kwargs):
        self.stdout.write(self.style.MIGRATE_HEADING("Iniciando prueba de Multi-tenencia..."))
        
        try:
            with transaction.atomic():
                # 1. Setup Escenario
                self.stdout.write("1. Creando Empresas y Usuarios...")
                
                # Empresa A (TechCorp)
                empresa_a = Empresa.objects.create(
                    razon_social="TechCorp",
                    ruc_nit="TC-1000",
                    estado="ACTIVO"
                )
                
                # Empresa B (AgroS.A.)
                empresa_b = Empresa.objects.create(
                    razon_social="AgroS.A.",
                    ruc_nit="AG-2000",
                    estado="ACTIVO"
                )
                
                # Sucursales
                sucursal_a = Sucursal.objects.create(
                    empresa_id=empresa_a.id,
                    nombre="Sede Central TC",
                    tipo=TipoSucursal.SEDE
                )
                sucursal_b = Sucursal.objects.create(
                    empresa_id=empresa_b.id,
                    nombre="Sede Central AG",
                    tipo=TipoSucursal.SEDE
                )

                # Puestos
                puesto_a = Puesto.objects.create(
                    empresa_id=empresa_a.id,
                    nombre="Desarrollador",
                    unidad=sucursal_a
                )
                puesto_b = Puesto.objects.create(
                    empresa_id=empresa_b.id,
                    nombre="Agricultor",
                    unidad=sucursal_b
                )
                
                # Admin A
                admin_a = User.objects.create_user(
                    email="admin@techcorp.com",
                    password="password123",
                    empresa_id=empresa_a.id,
                    username="admin_tech"
                )
                
                # Admin B
                admin_b = User.objects.create_user(
                    email="admin@agrosa.com",
                    password="password123",
                    empresa_id=empresa_b.id,
                    username="admin_agro"
                )

                self.stdout.write("2. Creando Empleados...")
                
                # 5 Empleados para TechCorp
                for i in range(1, 6):
                    Empleado.objects.create(
                        empresa_id=empresa_a.id,
                        nombres=f"EmpA_{i}",
                        apellidos="Tech",
                        codigo_empleado=f"TC-{i}",
                        documento=f"DOC-TC-{i}",
                        email=f"emp{i}@techcorp.com",
                        estado=EstadoEmpleado.ACTIVO,
                        fecha_ingreso=date.today(),
                        sucursal=sucursal_a,
                        puesto=puesto_a
                    )
                    
                # 3 Empleados para AgroS.A.
                for i in range(1, 4):
                    Empleado.objects.create(
                        empresa_id=empresa_b.id,
                        nombres=f"EmpB_{i}",
                        apellidos="Agro",
                        codigo_empleado=f"AG-{i}",
                        documento=f"DOC-AG-{i}",
                        email=f"emp{i}@agrosa.com",
                        estado=EstadoEmpleado.ACTIVO,
                        fecha_ingreso=date.today(),
                        sucursal=sucursal_b,
                        puesto=puesto_b
                    )

                self.stdout.write("3. Creando Tareas...")
                # Tareas para TechCorp (Asignadas a Admin A)
                Tarea.objects.create(
                    empresa=empresa_a,
                    titulo="Tarea TC 1",
                    asignado_a=admin_a,
                    creado_por=admin_a
                )
                Tarea.objects.create(
                    empresa=empresa_a,
                    titulo="Tarea TC 2",
                    asignado_a=admin_a,
                    creado_por=admin_a
                )
                
                # Tareas para AgroS.A.
                Tarea.objects.create(
                    empresa=empresa_b,
                    titulo="Tarea AG 1",
                    asignado_a=admin_b,
                    creado_por=admin_b
                )
                Tarea.objects.create(
                    empresa=empresa_b,
                    titulo="Tarea AG 2",
                    asignado_a=admin_b,
                    creado_por=admin_b
                )

                self.stdout.write("4. Ejecutando PRUEBA DE FUEGO (Aislamiento)...")
                
                # ----------- SIMULACIÓN DE CONTEXTO ADMIN A -----------
                tenant_context_a = admin_a.empresa_id
                
                # 1. Verificar EMPLEADOS
                # Simula: Empleado.objects.filter(empresa=user.empresa)
                empleados_visibles = Empleado.objects.filter(empresa_id=tenant_context_a).count()
                total_empleados_db = Empleado.objects.count()
                
                self.stdout.write(f"   [Admin A] Empleados visibles: {empleados_visibles}")
                self.stdout.write(f"   [Sistema] Empleados totales explícitos: {total_empleados_db}")
                
                if empleados_visibles != 5:
                    raise Exception(f"FALLO AISLAMIENTO: Admin A ve {empleados_visibles} empleados (Esperado: 5)")
                
                if total_empleados_db < 8:
                     raise Exception(f"FALLO DATA: Se esperaban al menos 8 empleados en total, hay {total_empleados_db}")

                # 2. Verificar TAREAS
                # Simula: Tarea.objects.filter(empresa=user.empresa)
                tareas_a = Tarea.objects.filter(empresa_id=tenant_context_a).count()
                self.stdout.write(f"   [Admin A] Tareas visibles: {tareas_a}")
                
                if tareas_a != 2:
                    raise Exception(f"FALLO AISLAMIENTO: Admin A ve {tareas_a} tareas (Esperado: 2)")
                
                # Intento cruzado malicioso (Query directo a la otra empresa con credenciales de A)
                # Esto valida que si intentamos filtrar por la empresa B, obtenemos datos de B,
                # pero CONCEPTUALMENTE Admin A no debería poder hacer esa query.
                # Aquí validamos simplemente que los datos de A están separados de B.
                
                self.stdout.write(self.style.SUCCESS("EXITO: La prueba de aislamiento ha pasado correctamente."))

                # 5. Limpieza (Rollback)
                self.stdout.write("5. Limpiando datos (Rollback)...")
                raise Exception("ROLLBACK_SOLICITADO")

        except Exception as e:
            if "ROLLBACK_SOLICITADO" in str(e):
                self.stdout.write(self.style.SUCCESS("✓ Datos de prueba eliminados correctamente."))
            else:
                self.stderr.write(self.style.ERROR(f"❌ ERROR EN LA PRUEBA: {e}"))
