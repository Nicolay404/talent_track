import os
import sys

# Añadir el directorio raíz del proyecto al path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import os
import sys
import django
from rest_framework.test import APIRequestFactory, force_authenticate
from apps.users.models import User
from apps.rrhh.views import DocumentoViewSet

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'talenttrack_api.settings')
django.setup()

def test_docs_view():
    factory = APIRequestFactory()
    user = User.objects.get(email='carlos.vargas@technova.com')
    view = DocumentoViewSet.as_view({'get': 'list'})
    
    request = factory.get('/api/rrhh/documentos/')
    force_authenticate(request, user=user)
    
    response = view(request)
    print(f"Status: {response.status_code}")
    print(f"Data: {response.data}")

if __name__ == '__main__':
    test_docs_view()
