from datetime import timedelta
from django.core.management.base import BaseCommand
from django.utils import timezone
from django.contrib.auth import get_user_model

from apps.users.models import Role
from django.db import connection
from apps.rrhh.models import Tarea


class Command(BaseCommand):
    help = "Crea tareas de equipo de ejemplo para managers."

    def add_arguments(self, parser):
        parser.add_argument(
            "--force",
            action="store_true",
            help="Crear tareas aun si ya existen.",
        )
        parser.add_argument(
            "--count",
            type=int,
            default=6,
            help="Número de tareas a crear.",
        )

    def handle(self, *args, **options):
        force = options["force"]
        count = options["count"]

        if Tarea.objects.exists() and not force:
            self.stdout.write(
                self.style.WARNING("Ya existen tareas. Usa --force para crear más.")
            )
            return

        User = get_user_model()
        manager = User.objects.filter(roles__nombre=Role.ROLE_MANAGER).first()
        empresa_id = None
        if manager and manager.empresa_id:
            empresa_id = manager.empresa_id

        if not empresa_id:
            with connection.cursor() as cursor:
                cursor.execute("SELECT id FROM empresa LIMIT 1")
                row = cursor.fetchone()
                empresa_id = row[0] if row else None

        if not empresa_id:
            self.stdout.write(self.style.ERROR("No existe una empresa para asociar tareas."))
            return

        empleados = list(User.objects.filter(roles__nombre=Role.ROLE_EMPLEADO))
        if not empleados:
            empleados = list(User.objects.all()[:3])

        titulos = [
            "Preparar informe semanal",
            "Actualizar indicadores del equipo",
            "Revisar solicitudes pendientes",
            "Coordinar reunión de seguimiento",
            "Validar entregables de proyecto",
            "Actualizar documentación interna",
        ]
        descripciones = [
            "Consolidar avances y riesgos de la semana.",
            "Revisar métricas claves y reportar variaciones.",
            "Verificar y aprobar solicitudes del equipo.",
            "Agendar reunión y preparar agenda.",
            "Verificar calidad y plazos comprometidos.",
            "Actualizar wiki con cambios recientes.",
        ]
        prioridades = [Tarea.PRIORIDAD_MEDIA, Tarea.PRIORIDAD_BAJA, Tarea.PRIORIDAD_ALTA]
        estados = [Tarea.ESTADO_PENDIENTE, Tarea.ESTADO_EN_PROGRESO]

        creadas = 0
        for i in range(count):
            asignado = empleados[i % len(empleados)] if empleados else None
            Tarea.objects.create(
                empresa_id=empresa_id,
                titulo=titulos[i % len(titulos)],
                descripcion=descripciones[i % len(descripciones)],
                asignado_a=asignado,
                creado_por=manager,
                prioridad=prioridades[i % len(prioridades)],
                estado=estados[i % len(estados)],
                fecha_vencimiento=timezone.localdate() + timedelta(days=i + 2),
            )
            creadas += 1

        self.stdout.write(self.style.SUCCESS(f"Tareas creadas: {creadas}"))
