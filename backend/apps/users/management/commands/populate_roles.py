"""Comando de gestión para poblar roles y permisos base.

Este comando es idempotente: puede ejecutarse múltiples veces sin
crear duplicados. Está pensado para el entorno de SuperAdmin,
asegurando que existan los roles estándar y un conjunto mínimo de
permisos globales asociados.

Uso:
    python manage.py populate_roles
"""
from django.core.management.base import BaseCommand
from django.db import transaction

from apps.users.models import Role, Permiso
from apps.users.models_extended import RolPermiso


class Command(BaseCommand):
    help = "Crea/actualiza roles estándar y asigna permisos base"

    # Definición de permisos globales base del sistema.
    # Si en el futuro el modelo Permiso incorpora campos como
    # categoria, nombre o activo, se pueden ampliar estos
    # diccionarios sin romper la compatibilidad actual.
    PERMISOS_BASE = [
        # Gestión de empleados / RRHH
        {
            "codigo": "empleados.ver",
            "descripcion": "Puede ver el listado de empleados de la empresa",
        },
        {
            "codigo": "empleados.editar",
            "descripcion": "Puede crear y editar empleados de la empresa",
        },
        {
            "codigo": "empleados.eliminar",
            "descripcion": "Puede desactivar o eliminar empleados de la empresa",
        },
        # Ausencias / permisos / vacaciones
        {
            "codigo": "ausencias.ver",
            "descripcion": "Puede ver ausencias, permisos y vacaciones",
        },
        {
            "codigo": "ausencias.aprobar",
            "descripcion": "Puede aprobar o rechazar solicitudes de ausencia",
        },
        # Reportes y métricas
        {
            "codigo": "reportes.ver",
            "descripcion": "Puede ver reportes y métricas básicas",
        },
        # Configuración
        {
            "codigo": "configuracion.ver",
            "descripcion": "Puede ver configuración básica de la empresa",
        },
        {
            "codigo": "configuracion.editar",
            "descripcion": "Puede editar configuración básica de la empresa",
        },
        # Auditoría
        {
            "codigo": "auditoria.ver",
            "descripcion": "Puede ver registros de auditoría del sistema",
        },
    ]

    # Mapa de roles estándar a los códigos de permisos que queremos
    # asociar por defecto.
    ROLES_PERMISOS = {
        Role.ROLE_ADMIN_RRHH: [
            "empleados.ver",
            "empleados.editar",
            "empleados.eliminar",
            "ausencias.ver",
            "ausencias.aprobar",
            "reportes.ver",
            "configuracion.ver",
            "configuracion.editar",
            "auditoria.ver",
        ],
        Role.ROLE_MANAGER: [
            "empleados.ver",
            "ausencias.ver",
            "ausencias.aprobar",
            "reportes.ver",
        ],
        Role.ROLE_EMPLEADO: [
            "empleados.ver",
            "ausencias.ver",
        ],
        Role.ROLE_AUDITOR: [
            "auditoria.ver",
            "reportes.ver",
        ],
    }

    def handle(self, *args, **options):  # pragma: no cover - comando de utilidad
        self.stdout.write(self.style.MIGRATE_HEADING("Poblando roles y permisos base..."))

        with transaction.atomic():
            self._crear_permisos_base()
            self._crear_roles_estandar_y_asignar_permisos()

        self.stdout.write(self.style.SUCCESS("Roles y permisos base actualizados correctamente."))

    def _crear_permisos_base(self):
        """Crea los permisos globales base si no existen.

        Los permisos se crean con empresa_id = None para que
        sean globales. Si ya existen, se actualiza únicamente la
        descripción (por si hubo ajustes de texto).
        """
        for perm_data in self.PERMISOS_BASE:
            codigo = perm_data["codigo"]
            descripcion = perm_data.get("descripcion", "")

            permiso, created = Permiso.objects.get_or_create(
                empresa_id=None,
                codigo=codigo,
                defaults={"descripcion": descripcion},
            )

            if not created:
                # Actualizar descripción si cambió
                if descripcion and permiso.descripcion != descripcion:
                    permiso.descripcion = descripcion
                    permiso.save(update_fields=["descripcion"])

            self.stdout.write(
                f"Permiso {'creado' if created else 'actualizado'}: {codigo}"
            )

    def _crear_roles_estandar_y_asignar_permisos(self):
        """Crea los roles estándar y les asigna permisos base.

        - Los roles se crean como globales (sin empresa asociada en
          el modelo actual de Role).
        - La relación rol-permiso se gestiona mediante el modelo
          intermedio RolPermiso.
        """
        # Crear/asegurar existencia de roles estándar (excepto superadmin,
        # que ya se maneja en otros flujos del sistema).
        descripciones_por_codigo = {
            Role.ROLE_ADMIN_RRHH: "Administrador de RRHH de la empresa",
            Role.ROLE_MANAGER: "Manager o jefe directo de equipo",
            Role.ROLE_EMPLEADO: "Empleado estándar de la empresa",
            Role.ROLE_AUDITOR: "Auditor con acceso de solo lectura",
        }

        roles_creados = {}
        for codigo_rol, permisos_codigos in self.ROLES_PERMISOS.items():
            rol, created = Role.objects.get_or_create(
                nombre=codigo_rol,
                defaults={"descripcion": descripciones_por_codigo.get(codigo_rol, codigo_rol)},
            )
            roles_creados[codigo_rol] = rol

            self.stdout.write(
                f"Rol {'creado' if created else 'encontrado'}: {codigo_rol} (ID={rol.id})"
            )

            # Asignar permisos correspondientes a este rol
            for codigo_permiso in permisos_codigos:
                try:
                    permiso = Permiso.objects.get(empresa_id=None, codigo=codigo_permiso)
                except Permiso.DoesNotExist:
                    self.stdout.write(
                        self.style.WARNING(
                            f"Permiso '{codigo_permiso}' no encontrado; se omitirá para el rol '{codigo_rol}'"
                        )
                    )
                    continue

                rp, created_rp = RolPermiso.objects.get_or_create(
                    rol=rol,
                    permiso=permiso,
                    defaults={"otorgado_por": None},
                )
                if created_rp:
                    self.stdout.write(
                        f"  - Permiso asignado al rol: {codigo_permiso}"
                    )

        return roles_creados
