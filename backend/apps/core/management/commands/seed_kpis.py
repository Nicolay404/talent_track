from django.core.management.base import BaseCommand
from apps.core.models_extended import KPIInstitucional
from apps.companies.models import Empresa
import random

class Command(BaseCommand):
    help = 'Crea KPIs institucionales de ejemplo'

    def handle(self, *args, **options):
        # Intentar obtener la primera empresa para asociar los KPIs
        empresa = Empresa.objects.first()
        
        kpis_data = [
            {
                "codigo": "RET_TA",
                "nombre": "Tasa de Retención",
                "categoria": "rotacion",
                "tipo_medicion": "porcentaje",
                "valor_objetivo": 90.0,
                "umbral_alerta": 85.0,
                "umbral_critico": 80.0,
                "es_mayor_mejor": True,
                "descripcion": "Porcentaje de empleados que permanecen en la empresa"
            },
            {
                "codigo": "ASI_GR",
                "nombre": "Asistencia General",
                "categoria": "asistencia",
                "tipo_medicion": "porcentaje",
                "valor_objetivo": 95.0,
                "umbral_alerta": 92.0,
                "umbral_critico": 90.0,
                "es_mayor_mejor": True,
                "descripcion": "Porcentaje de asistencia diaria"
            },
            {
                "codigo": "HE_CR",
                "nombre": "Horas Extra Críticas",
                "categoria": "horas_extra",
                "tipo_medicion": "tiempo_horas",
                "valor_objetivo": 100.0,
                "umbral_alerta": 150.0,
                "umbral_critico": 200.0,
                "es_mayor_mejor": False,
                "descripcion": "Total de horas extra acumuladas en el mes"
            },
            {
                "codigo": "SAT_CL",
                "nombre": "Satisfacción de Clientes",
                "categoria": "satisfaccion",
                "tipo_medicion": "porcentaje",
                "valor_objetivo": 85.0,
                "umbral_alerta": 80.0,
                "umbral_critico": 75.0,
                "es_mayor_mejor": True,
                "descripcion": "Nivel de satisfacción según encuestas"
            },
            {
                "codigo": "CUMP_LG",
                "nombre": "Cumplimiento Legal",
                "categoria": "cumplimiento",
                "tipo_medicion": "porcentaje",
                "valor_objetivo": 100.0,
                "umbral_alerta": 98.0,
                "umbral_critico": 95.0,
                "es_mayor_mejor": True,
                "descripcion": "Porcentaje de cumplimiento de normativas"
            }
        ]

        # Crear o actualizar
        for data in kpis_data:
            kpi, created = KPIInstitucional.objects.update_or_create(
                codigo=data["codigo"],
                defaults={**data, "empresa": empresa}
            )
            status = "Creado" if created else "Actualizado"
            self.stdout.write(self.style.SUCCESS(f"{status} KPI: {kpi.nombre}"))

        self.stdout.write(self.style.SUCCESS('Seed de KPIs completado con éxito.'))
