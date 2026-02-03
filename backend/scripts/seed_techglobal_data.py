import os
import sys

# Añadir el directorio raíz del proyecto al path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import os
import sys
import django
import uuid
import random
from datetime import datetime, time, timedelta
from django.utils import timezone

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'talenttrack_api.settings')
django.setup()

from apps.users.models import User
from apps.companies.models import Empresa, Sucursal, TipoSucursal, EstadoEmpresa
from apps.hr.models.empleado import Empleado, EstadoEmpleado
from apps.hr.models.puesto import Puesto
from apps.hr.models.asistencia import Turno, EventoAsistencia, TipoEventoAsistencia, FuenteMarcacion

from apps.users.models import User, Role

def populate_techglobal():
    # 1. Obtener Empresa
    try:
        empresa = Empresa.objects.get(razon_social__icontains="TechGlobal Ecuador")
        empresa_id = empresa.id
        print(f"Trabajando con Empresa: {empresa.razon_social} ({empresa_id})")
    except Empresa.DoesNotExist:
        print("Error: No se encontró la empresa 'TechGlobal Ecuador S.A.'.")
        return

    # 2. Obtener Roles del Sistema
    roles_sistema = {
        "manager": Role.objects.filter(nombre="manager").first(),
        "empleado": Role.objects.filter(nombre="empleado").first()
    }
    
    if not roles_sistema["manager"] or not roles_sistema["empleado"]:
        print("Error: Roles 'manager' o 'empleado' no encontrados en la tabla Role.")
        return

    # 3. Crear Horario/Turno
    turno_general, _ = Turno.objects.get_or_create(
        empresa_id=empresa_id,
        nombre="Jornada Completa Ecuador",
        defaults={
            "hora_entrada": time(9, 0),
            "hora_salida": time(18, 0),
            "dias_semana": [0, 1, 2, 3, 4], # Lunes a Viernes
            "tolerancia_minutos": 15
        }
    )
    print(f"Turno creado/obtenido: {turno_general.nombre}")

    # 3. Estructura Organizativa (Sedes y Departamentos)
    
    # Sede Quito
    sede_quito, _ = Sucursal.objects.get_or_create(
        empresa_id=empresa_id,
        nombre="Sede Principal - Quito",
        defaults={
            "tipo": TipoSucursal.SEDE,
            "ubicacion": "Av. Amazonas y Naciones Unidas, Quito",
            "estado": EstadoEmpresa.ACTIVO
        }
    )
    
    dep_it, _ = Sucursal.objects.get_or_create(
        empresa_id=empresa_id,
        nombre="Departamento de IT",
        defaults={
            "tipo": TipoSucursal.DEPARTAMENTO,
            "sucursal_padre": sede_quito,
            "estado": EstadoEmpresa.ACTIVO
        }
    )

    dep_ventas, _ = Sucursal.objects.get_or_create(
        empresa_id=empresa_id,
        nombre="Departamento Comercial",
        defaults={
            "tipo": TipoSucursal.DEPARTAMENTO,
            "sucursal_padre": sede_quito,
            "estado": EstadoEmpresa.ACTIVO
        }
    )

    # Sucursal Guayaquil
    suc_guayaquil, _ = Sucursal.objects.get_or_create(
        empresa_id=empresa_id,
        nombre="Sucursal Guayaquil",
        defaults={
            "tipo": TipoSucursal.SEDE,
            "ubicacion": "Malecón 2000, Guayaquil",
            "estado": EstadoEmpresa.ACTIVO
        }
    )

    dep_logistica, _ = Sucursal.objects.get_or_create(
        empresa_id=empresa_id,
        nombre="Departamento de Logística",
        defaults={
            "tipo": TipoSucursal.DEPARTAMENTO,
            "sucursal_padre": suc_guayaquil,
            "estado": EstadoEmpresa.ACTIVO
        }
    )
    print("Sedes y Departamentos creados.")

    # 4. Cargos (Puestos)
    puestos_data = [
        {"nombre": "Gerente de IT", "unidad": dep_it, "rol": "manager"},
        {"nombre": "Desarrollador Senior", "unidad": dep_it, "rol": "empleado"},
        {"nombre": "Director Comercial", "unidad": dep_ventas, "rol": "manager"},
        {"nombre": "Ejecutivo de Ventas", "unidad": dep_ventas, "rol": "empleado"},
        {"nombre": "Jefe de Logística", "unidad": dep_logistica, "rol": "manager"},
        {"nombre": "Asistente de Bodega", "unidad": dep_logistica, "rol": "empleado"},
    ]

    puestos_obj = {}
    for p in puestos_data:
        obj, _ = Puesto.objects.get_or_create(
            empresa_id=empresa_id,
            nombre=p["nombre"],
            defaults={
                "unidad": p["unidad"],
                "rol_asociado": p["rol"],
                "nivel": "Nivel 1" if p["rol"] == "manager" else "Nivel 2"
            }
        )
        puestos_obj[p["nombre"]] = obj
    print("Cargos creados.")

    # 5. Usuarios y Empleados
    def create_user_employee(email, nombres, apellidos, puesto, sucursal, es_manager=False, manager_obj=None):
        role_key = puesto.rol_asociado
        role_obj = roles_sistema.get(role_key)

        user, created = User.objects.get_or_create(
            email=email,
            defaults={
                "username": email,
                "first_name": nombres,
                "last_name": apellidos,
                "empresa_id": empresa_id,
                "is_active": True
            }
        )
        if created or user.check_password("11111"): # Si existía pero queremos asegurar password
            user.set_password("12345")
            user.save()
            
        # Asignar rol si no lo tiene
        if role_obj and not user.roles.filter(id=role_obj.id).exists():
            user.roles.add(role_obj)

        # Documento aleatorio para Ecuador (10 dígitos)
        doc = "".join([str(random.randint(0, 9)) for _ in range(10)])
        
        emp, _ = Empleado.objects.get_or_create(
            email=email,
            defaults={
                "usuario": user,
                "empresa_id": empresa_id,
                "nombres": nombres,
                "apellidos": apellidos,
                "documento": doc,
                "estado": EstadoEmpleado.ACTIVO,
                "fecha_ingreso": timezone.now().date() - timedelta(days=random.randint(30, 365)),
                "sucursal": sucursal,
                "puesto": puesto,
                "manager": manager_obj
            }
        )
        # Asignar turno
        if not emp.turnos.exists():
            emp.turnos.add(turno_general)
        
        return emp

    # Crear Managers
    mgr_it = create_user_employee("gerente.it@techglobal.ec", "Roberto", "García", puestos_obj["Gerente de IT"], dep_it, True)
    mgr_ventas = create_user_employee("director.ventas@techglobal.ec", "Patricia", "Luna", puestos_obj["Director Comercial"], dep_ventas, True)
    mgr_log = create_user_employee("jefe.logistica@techglobal.ec", "Fernando", "Rojas", puestos_obj["Jefe de Logística"], dep_logistica, True)

    # Crear Empleados
    emp_dev = create_user_employee("dev.sr@techglobal.ec", "Carlos", "Méndez", puestos_obj["Desarrollador Senior"], dep_it, False, mgr_it)
    emp_v1 = create_user_employee("ventas1@techglobal.ec", "Diana", "Paredes", puestos_obj["Ejecutivo de Ventas"], dep_ventas, False, mgr_ventas)
    emp_b1 = create_user_employee("bodega1@techglobal.ec", "Jorge", "Suárez", puestos_obj["Asistente de Bodega"], dep_logistica, False, mgr_log)

    all_employees = [mgr_it, mgr_ventas, mgr_log, emp_dev, emp_v1, emp_b1]
    print(f"Creados {len(all_employees)} perfiles de empleado con sus usuarios.")

    # 6. Registros de Asistencia (Últimos 10 días)
    print("Generando registros de asistencia...")
    fechas = [timezone.now().date() - timedelta(days=i) for i in range(1, 11)]
    
    count_ev = 0
    for emp in all_employees:
        for fecha in fechas:
            # No todos los días (saltar fines de semana aleatoriamente para variar)
            if fecha.weekday() >= 5: continue
            
            # Entrada (~09:00 AM)
            check_in_dt = datetime.combine(fecha, time(9, 0)) + timedelta(minutes=random.randint(-10, 15))
            check_in_time = timezone.make_aware(check_in_dt)
            
            EventoAsistencia.objects.get_or_create(
                empresa_id=empresa_id,
                empleado=emp,
                tipo=TipoEventoAsistencia.CHECK_IN,
                registrado_el=check_in_time,
                defaults={"fuente": FuenteMarcacion.WEB}
            )

            # Salida (~06:00 PM)
            check_out_dt = datetime.combine(fecha, time(18, 0)) + timedelta(minutes=random.randint(0, 30))
            check_out_time = timezone.make_aware(check_out_dt)
            
            EventoAsistencia.objects.get_or_create(
                empresa_id=empresa_id,
                empleado=emp,
                tipo=TipoEventoAsistencia.CHECK_OUT,
                registrado_el=check_out_time,
                defaults={"fuente": FuenteMarcacion.WEB}
            )
            count_ev += 2

    print(f"Proceso finalizado. Se crearon {count_ev} eventos de asistencia.")

if __name__ == "__main__":
    populate_techglobal()
