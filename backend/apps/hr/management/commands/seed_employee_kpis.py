from __future__ import annotations

import hashlib
from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model

from apps.hr.models import Empleado, KPI, ResultadoKPI, UnidadKPI, ClasificacionKPI


def _empresa_id_to_int(value) -> int:
    """Normaliza empresa_id a int para backends como SQLite.

    En este proyecto, varios modelos usan empresa_id como BigIntegerField.
    Si en datos demo aparece un UUID/str, SQLite fallará (INTEGER es int64).
    Convertimos a int64 estable usando un hash.
    """

    if value is None:
        return 1
    if isinstance(value, bool):
        return int(value)
    if isinstance(value, int):
        # SQLite int64 max
        max_i64 = 2**63 - 1
        return value if abs(value) <= max_i64 else (abs(value) % max_i64)
    try:
        # Si viene numérico en string
        return _empresa_id_to_int(int(str(value)))
    except Exception:
        pass
    # Hash estable: 8 bytes => int64 positivo
    h = hashlib.sha256(str(value).encode("utf-8")).digest()[:8]
    return int.from_bytes(h, byteorder="big", signed=False) % (2**63 - 1) or 1


class Command(BaseCommand):
    help = "Crea KPIs y resultados demo para la pantalla Mis KPIs del empleado (periodo 2026-01)."

    def add_arguments(self, parser):
        parser.add_argument(
            "--periodo",
            default="2026-01",
            help="Periodo a poblar (YYYY-MM). Default: 2026-01",
        )
        parser.add_argument(
            "--empleado-id",
            type=int,
            default=None,
            help="ID del empleado a poblar. Si no se indica, se usa el primer empleado disponible.",
        )
        parser.add_argument(
            "--user-id",
            type=int,
            default=None,
            help="ID del usuario para detectar su empleado asociado (por user.empleado_id).",
        )
        parser.add_argument(
            "--force",
            action="store_true",
            help="Recrear resultados aunque ya existan para el periodo.",
        )

    def handle(self, *args, **options):
        periodo: str = options["periodo"]
        empleado_id: int | None = options["empleado_id"]
        user_id: int | None = options["user_id"]
        force: bool = options["force"]

        empleado = None

        if user_id is not None:
            User = get_user_model()
            user = User.objects.filter(id=user_id).first()
            if user is not None:
                emp_id = getattr(user, "empleado_id", None)
                if emp_id:
                    empleado = Empleado.objects.filter(id=emp_id).first()

        if empleado is None and empleado_id is not None:
            empleado = Empleado.objects.filter(id=empleado_id).first()

        if empleado is None:
            empleado = Empleado.objects.first()

        if empleado is None:
            self.stdout.write(self.style.ERROR("No existe ningún empleado en la base. Crea uno antes de ejecutar el seed."))
            return

        empresa_id_raw = getattr(empleado, "empresa_id", None)
        if not empresa_id_raw:
            self.stdout.write(self.style.ERROR("El empleado seleccionado no tiene empresa_id. No se puede sembrar (multiempresa)."))
            return

        empresa_id = _empresa_id_to_int(empresa_id_raw)

        # 1) KPIs base (catálogo)
        kpis_data = [
            {
                "codigo": "KPI_PUNT",
                "nombre": "Puntualidad",
                "unidad": UnidadKPI.PORCENTAJE,
                "meta": 95.0,
                "descripcion": "Cumplimiento de puntualidad del empleado.",
                "formula": "(entradas a tiempo / entradas totales) * 100",
            },
            {
                "codigo": "KPI_ASIS",
                "nombre": "Asistencia",
                "unidad": UnidadKPI.NUMERO,
                "meta": 20.0,
                "descripcion": "Días asistidos en el mes.",
                "formula": "días asistidos",
            },
            {
                "codigo": "KPI_HE",
                "nombre": "Horas Extra",
                "unidad": UnidadKPI.HORAS,
                "meta": 10.0,
                "descripcion": "Horas extra trabajadas en el mes.",
                "formula": "suma de horas extra",
            },
        ]

        kpis = {}
        for data in kpis_data:
            kpi, created = KPI.objects.update_or_create(
                empresa_id=empresa_id,
                codigo=data["codigo"],
                defaults={
                    "nombre": data["nombre"],
                    "descripcion": data["descripcion"],
                    "unidad": data["unidad"],
                    "origen_datos": "SEED",
                    "meta": data["meta"],
                    "formula": data["formula"],
                },
            )
            kpis[data["codigo"]] = kpi
            self.stdout.write(self.style.SUCCESS(f"{'Creado' if created else 'Actualizado'} KPI catálogo: {kpi.codigo} - {kpi.nombre}"))

        # 2) Resultados de prueba
        if force:
            ResultadoKPI.objects.filter(empresa_id=empresa_id, empleado=empleado, periodo=periodo).delete()

        resultados_data = [
            {
                "kpi_codigo": "KPI_PUNT",
                "valor": 92.0,
                "cumplimiento_pct": 92.0,
                "clasificacion": ClasificacionKPI.VERDE,
            },
            {
                "kpi_codigo": "KPI_ASIS",
                "valor": 20.0,  # días
                "cumplimiento_pct": 100.0,
                "clasificacion": ClasificacionKPI.VERDE,
            },
            {
                "kpi_codigo": "KPI_HE",
                "valor": 5.0,  # horas
                "cumplimiento_pct": 50.0,
                "clasificacion": ClasificacionKPI.AMARILLO,
            },
        ]

        for r in resultados_data:
            kpi = kpis[r["kpi_codigo"]]
            obj, created = ResultadoKPI.objects.update_or_create(
                empresa_id=empresa_id,
                empleado=empleado,
                kpi=kpi,
                periodo=periodo,
                defaults={
                    "valor": r["valor"],
                    "cumplimiento_pct": r["cumplimiento_pct"],
                    "clasificacion": r["clasificacion"],
                    "fuente": "SEED",
                },
            )
            self.stdout.write(
                self.style.SUCCESS(
                    f"{'Creado' if created else 'Actualizado'} ResultadoKPI: {kpi.nombre} ({periodo}) valor={obj.valor} cumplimiento={obj.cumplimiento_pct}% clasif={obj.clasificacion}"
                )
            )

        self.stdout.write(self.style.SUCCESS("Seed de KPIs de empleado completado."))
