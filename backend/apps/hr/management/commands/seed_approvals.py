from datetime import timedelta
from uuid import uuid4

from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from django.utils import timezone

from apps.companies.models import Sucursal, TipoSucursal
from apps.users.models import Role
from apps.hr.models import (
    Empleado,
    EstadoEmpleado,
    Puesto,
    SolicitudAusencia,
    TipoAusencia,
    EstadoSolicitud,
)


class Command(BaseCommand):
    help = "Crea solicitudes de vacaciones/permisos de ejemplo para pruebas de aprobación."

    def add_arguments(self, parser):
        parser.add_argument(
            "--force",
            action="store_true",
            help="Crear registros aun si ya existen solicitudes.",
        )
        parser.add_argument(
            "--limit",
            type=int,
            default=5,
            help="Número de empleados a usar para crear solicitudes.",
        )

    def handle(self, *args, **options):
        force = options["force"]
        limit = options["limit"]

        if SolicitudAusencia.objects.exists() and not force:
            self.stdout.write(
                self.style.WARNING(
                    "Ya existen solicitudes de ausencia. Usa --force si deseas crear más."
                )
            )
            return

        User = get_user_model()
        manager_user = User.objects.filter(roles__nombre=Role.ROLE_MANAGER).first()
        empresa_id_empleado = (
            manager_user.empresa_id if manager_user and manager_user.empresa_id else uuid4()
        )

        empleados = list(
            Empleado.objects.filter(empresa_id=empresa_id_empleado)[:limit]
        )
        if not empleados:
            sucursal = Sucursal.objects.create(
                empresa_id=empresa_id_empleado,
                nombre="Sucursal Demo",
                tipo=TipoSucursal.SEDE,
                ubicacion="Quito",
            )
            puesto = Puesto.objects.create(
                empresa_id=empresa_id_empleado,
                nombre="Analista",
                descripcion="Puesto demo",
                unidad=sucursal,
            )
            nombres_demo = [
                ("Sofia", "Vera"),
                ("Daniel", "Paz"),
                ("Camila", "Rivas"),
                ("Mateo", "Ortega"),
                ("Valeria", "Naranjo"),
            ]
            for index in range(limit):
                nombre, apellido = nombres_demo[index % len(nombres_demo)]
                empleado, created = Empleado.objects.get_or_create(
                    email=f"demo{index + 1}@talenttrack.test",
                    defaults={
                        "empresa_id": empresa_id_empleado,
                        "codigo_empleado": f"EMP-DEMO-{index + 1:03d}",
                        "nombres": nombre,
                        "apellidos": apellido,
                        "documento": f"DOC-DEMO-{index + 1:03d}",
                        "estado": EstadoEmpleado.ACTIVO,
                        "fecha_ingreso": timezone.localdate()
                        - timedelta(days=30 + index),
                        "sucursal": sucursal,
                        "puesto": puesto,
                    },
                )
                if not created:
                    actualizaciones = {}
                    if empleado.empresa_id != empresa_id_empleado:
                        actualizaciones["empresa_id"] = empresa_id_empleado
                    if not empleado.sucursal_id:
                        actualizaciones["sucursal"] = sucursal
                    if not empleado.puesto_id:
                        actualizaciones["puesto"] = puesto
                    if actualizaciones:
                        for campo, valor in actualizaciones.items():
                            setattr(empleado, campo, valor)
                        empleado.save(update_fields=list(actualizaciones.keys()))

            empleados = list(
                Empleado.objects.filter(empresa_id=empresa_id_empleado)[:limit]
            )
            if not empleados:
                self.stdout.write(
                    self.style.ERROR(
                        "No se pudieron crear empleados demo para generar solicitudes."
                    )
                )
                return

        hoy = timezone.localdate()
        total_creadas = 0

        for index, empleado in enumerate(empleados):
            empresa_id = 1
            tipo_vacaciones, _ = TipoAusencia.objects.get_or_create(
                empresa_id=empresa_id,
                nombre="Vacaciones",
                defaults={
                    "afcta_sueldo": True,
                    "requiere_soporte": False,
                    "activo": True,
                },
            )
            tipo_permiso, _ = TipoAusencia.objects.get_or_create(
                empresa_id=empresa_id,
                nombre="Permiso",
                defaults={
                    "afcta_sueldo": True,
                    "requiere_soporte": False,
                    "activo": True,
                },
            )

            solicitudes = [
                {
                    "tipo": tipo_vacaciones,
                    "estado": EstadoSolicitud.PENDIENTE,
                    "inicio": hoy + timedelta(days=index + 1),
                    "fin": hoy + timedelta(days=index + 2),
                    "motivo": "Vacaciones familiares.",
                },
                {
                    "tipo": tipo_permiso,
                    "estado": EstadoSolicitud.PENDIENTE,
                    "inicio": hoy + timedelta(days=index + 3),
                    "fin": hoy + timedelta(days=index + 3),
                    "motivo": "Permiso médico.",
                },
                {
                    "tipo": tipo_vacaciones,
                    "estado": EstadoSolicitud.APROBADO,
                    "inicio": hoy - timedelta(days=10 + index),
                    "fin": hoy - timedelta(days=8 + index),
                    "motivo": "Vacaciones aprobadas (demo).",
                },
                {
                    "tipo": tipo_permiso,
                    "estado": EstadoSolicitud.RECHAZADO,
                    "inicio": hoy - timedelta(days=20 + index),
                    "fin": hoy - timedelta(days=19 + index),
                    "motivo": "Permiso rechazado (demo).",
                },
            ]

            for data in solicitudes:
                solicitud = SolicitudAusencia.objects.create(
                    empresa_id=empresa_id,
                    empleado=empleado,
                    tipo_ausencia=data["tipo"],
                    fecha_inicio=data["inicio"],
                    fecha_fin=data["fin"],
                    motivo=data["motivo"],
                    estado=data["estado"],
                )
                solicitud.calcular_dias_habiles()
                solicitud.save(update_fields=["dias_habiles"])
                total_creadas += 1

        self.stdout.write(self.style.SUCCESS(f"Solicitudes creadas: {total_creadas}"))
