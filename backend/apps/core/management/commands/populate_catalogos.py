"""Comando para poblar catálogos globales (País, Banco, SectorIndustrial).

Uso:
    python manage.py populate_catalogos

El comando es idempotente: puede ejecutarse múltiples veces sin
crear duplicados.
"""
from django.core.management.base import BaseCommand
from django.db import transaction

from apps.core.models_extended import Pais, Banco, SectorIndustrial


class Command(BaseCommand):
    help = "Puebla catálogos globales de países, bancos y sectores industriales"

    PAISES_BASE = [
        {
            "nombre": "Ecuador",
            "codigo_iso": "EC",
            "moneda_oficial": "USD",
            "simbolo_moneda": "$",
        },
        {
            "nombre": "México",
            "codigo_iso": "MX",
            "moneda_oficial": "MXN",
            "simbolo_moneda": "$",
        },
        {
            "nombre": "Colombia",
            "codigo_iso": "CO",
            "moneda_oficial": "COP",
            "simbolo_moneda": "$",
        },
        {
            "nombre": "Perú",
            "codigo_iso": "PE",
            "moneda_oficial": "PEN",
            "simbolo_moneda": "S/",
        },
    ]

    SECTORES_BASE = [
        "Tecnología",
        "Agricultura",
        "Finanzas",
        "Educación",
        "Salud",
    ]

    BANCOS_BASE = [
        {
            "nombre": "Banco Pichincha",
            "codigo_swift": "PICHECEQ",
            "codigo_pais": "EC",
        },
        {
            "nombre": "BBVA",
            "codigo_swift": "BCMRMXMM",
            "codigo_pais": "MX",
        },
        {
            "nombre": "Bancolombia",
            "codigo_swift": "COLOCOBM",
            "codigo_pais": "CO",
        },
    ]

    @transaction.atomic
    def handle(self, *args, **options):  # pragma: no cover - comando de utilidad
        self.stdout.write(self.style.MIGRATE_HEADING("Poblando catálogos globales..."))

        paises_por_codigo = self._crear_paises()
        self._crear_sectores()
        self._crear_bancos(paises_por_codigo)

        self.stdout.write(self.style.SUCCESS("Catálogos globales actualizados correctamente."))

    def _crear_paises(self):
        """Crea/actualiza países base y retorna un mapa codigo_iso -> instancia."""
        paises_por_codigo = {}

        for data in self.PAISES_BASE:
            codigo = data["codigo_iso"]
            defaults = {
                "nombre": data["nombre"],
                "moneda_oficial": data["moneda_oficial"],
                "simbolo_moneda": data["simbolo_moneda"],
            }

            pais, created = Pais.objects.update_or_create(
                codigo_iso=codigo,
                defaults=defaults,
            )
            paises_por_codigo[codigo] = pais

            self.stdout.write(
                f"País {'creado' if created else 'actualizado'}: {pais.nombre} ({pais.codigo_iso})"
            )

        return paises_por_codigo

    def _crear_sectores(self):
        """Crea/asegura los sectores industriales base."""
        for nombre in self.SECTORES_BASE:
            sector, created = SectorIndustrial.objects.get_or_create(nombre=nombre)
            self.stdout.write(
                f"Sector {'creado' if created else 'encontrado'}: {sector.nombre}"
            )

    def _crear_bancos(self, paises_por_codigo):
        """Crea/asegura los bancos base asociados a sus países."""
        for data in self.BANCOS_BASE:
            codigo_pais = data["codigo_pais"]
            pais = paises_por_codigo.get(codigo_pais)

            if not pais:
                self.stdout.write(
                    self.style.WARNING(
                        f"País con código {codigo_pais} no encontrado; se omite banco {data['nombre']}"
                    )
                )
                continue

            defaults = {
                "codigo_swift": data.get("codigo_swift"),
                "pais": pais,
            }

            banco, created = Banco.objects.update_or_create(
                nombre=data["nombre"],
                pais=pais,
                defaults=defaults,
            )

            self.stdout.write(
                f"Banco {'creado' if created else 'actualizado'}: {banco.nombre} ({pais.codigo_iso})"
            )
