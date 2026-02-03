import os
import sys

# Añadir el directorio raíz del proyecto al path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import os
import sys
import django
import traceback
from rest_framework.test import APIRequestFactory

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'talenttrack_api.settings')
django.setup()

from apps.users.models import User
from apps.hr.views.performance import PerformanceViewSet

def test_kpi_view():
    factory = APIRequestFactory()
    try:
        user = User.objects.get(email='carlos.vargas@technova.com')
        request = factory.get('/api/performance/kpis/')
        request.user = user
        view = PerformanceViewSet.as_view({'get': 'kpis'})
        response = view(request)
        print(f"Status Code: {response.status_code}")
        if response.status_code != 200:
            print(f"Error Data: {response.data}")
        else:
            print(f"Success! Data count: {len(response.data)}")
    except Exception:
        traceback.print_exc()

if __name__ == '__main__':
    test_kpi_view()
