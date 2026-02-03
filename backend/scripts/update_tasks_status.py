import os
import sys

# Añadir el directorio raíz del proyecto al path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import os
import sys
import django
import random

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'talenttrack_api.settings')
django.setup()

from apps.hr.models import Tarea

def update_tasks():
    tasks = Tarea.objects.all()
    count = 0
    for t in tasks:
        # 40% completed, 30% in progress, 30% pending
        r = random.random()
        if r < 0.4:
            t.estado = 'completada'
        elif r < 0.7:
            t.estado = 'en_progreso'
        else:
            t.estado = 'pendiente'
        t.save()
        count += 1
    print(f'Actualizadas {count} tareas.')

if __name__ == '__main__':
    update_tasks()
