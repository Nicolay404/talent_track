import os
import sys

# Añadir el directorio raíz del proyecto al path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


import os
import sys, django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'talenttrack_api.settings')
django.setup()

from apps.support.models import SupportTicket
from apps.users.models import User
from apps.companies.models import Empresa

def seed_tickets():
    # Carlos Vargas
    try:
        carlos_user = User.objects.get(email='carlos.vargas@technova.com')
        # Obtener la empresa de Carlos (Tech Solutions S.A.)
        # El user tiene empresa_id directamente
        empresa = Empresa.objects.get(id=carlos_user.empresa_id)
        
        print(f"Creando tickets para {carlos_user.email} en {empresa.razon_social}...")
    except Exception as e:
        print(f"Error al encontrar usuario o empresa: {e}")
        return

    tickets_data = [
        {
            "titulo": "Error al cargar reporte de KPIs",
            "descripcion": "Al intentar exportar el reporte de KPIs del equipo el sistema se queda cargando y lanza un error 500.",
            "prioridad": "alta",
            "estado": "en_progreso",
            "solicitante": carlos_user,
            "empresa": empresa,
            "observaciones": "El equipo de soporte técnico está revisando los logs del servidor."
        },
        {
            "titulo": "Solicitud de nuevo rol: Auditor Interno",
            "descripcion": "Necesitamos que se habilite un rol de auditor interno para la sucursal de Quito.",
            "prioridad": "media",
            "estado": "abierto",
            "solicitante": carlos_user,
            "empresa": empresa
        },
        {
            "titulo": "Actualización de logo empresarial",
            "descripcion": "He subido el nuevo logo en formato SVG pero no se visualiza correctamente en los encabezados de los PDF.",
            "prioridad": "baja",
            "estado": "abierto",
            "solicitante": carlos_user,
            "empresa": empresa
        },
        {
            "titulo": "Duda sobre cálculo de horas extras",
            "descripcion": "Solicito aclaración sobre cómo el sistema está calculando el recargo nocturno para el personal de IT.",
            "prioridad": "media",
            "estado": "cerrado",
            "solicitante": carlos_user,
            "empresa": empresa,
            "observaciones": "Se envió el manual de compensaciones adjunto y se resolvió la duda."
        }
    ]

    for data in tickets_data:
        ticket, created = SupportTicket.objects.get_or_create(
            titulo=data['titulo'],
            solicitante=data['solicitante'],
            defaults=data
        )
        if created:
            print(f"Ticket creado: {ticket.titulo}")
        else:
            print(f"Ticket ya existe: {ticket.titulo}")

if __name__ == "__main__":
    seed_tickets()
