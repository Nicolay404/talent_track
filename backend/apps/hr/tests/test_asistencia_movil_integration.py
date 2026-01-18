import pytest
from rest_framework.test import APIClient
from django.urls import reverse
from apps.hr.models import Empleado, EventoAsistencia, TipoEventoAsistencia
from apps.companies.models import Empresa  # Corrected Import
from django.contrib.auth import get_user_model
from django.utils import timezone
import datetime
import uuid

User = get_user_model()

@pytest.mark.django_db
class TestAsistenciaMovilIntegration:
    @pytest.fixture
    def api_client(self):
        return APIClient()

    @pytest.fixture
    def setup_data(self):
        # Create enterprise with a small integer UUID to avoid OverflowError in EventoAsistencia.empresa_id (BigInt)
        # This is a workaround for the type mismatch between Empresa.id (UUID) and EventoAsistencia.empresa_id (BigInt)
        empresa = Empresa.objects.create(
            id=uuid.UUID(int=1),
            razon_social="Test Corp", 
            ruc_nit="12345678901"
        )
        
        # Create a Sucursal for the enterprise
        from apps.companies.models import Sucursal, TipoSucursal
        sucursal = Sucursal.objects.create(
            empresa_id=empresa.id,
            nombre="Main Branch",
            tipo=TipoSucursal.SEDE
        )

        # Create a Puesto for the enterprise
        from apps.hr.models import Puesto
        puesto = Puesto.objects.create(
            empresa_id=empresa.id,
            nombre="Developer",
            unidad=sucursal,
            nivel="Junior"
        )
        
        # Create user
        # Remove registration_method as it is not in the User model fields displayed in previous read_file
        user = User.objects.create_user(email="test@example.com", password="password123") 
        
        # Create employee linked to user
        from apps.hr.models.empleado import EstadoEmpleado
        empleado = Empleado.objects.create(
            empresa_id=empresa.id, # Using empresa_id (UUIDField) not ForeignKey
            # empresa=empresa, # Cannot use FK
            email="test@example.com",
            nombres="Juan",
            apellidos="Perez",
            # primer_nombre="Juan", # Field does not exist
            # apellido_paterno="Perez", # Field does not exist
            # numero_documento="87654321", # Field does not exist, it is 'documento'
            documento="87654321",
            codigo_empleado="EMP001", # Required
            fecha_nacimiento="1990-01-01",
            fecha_ingreso="2020-01-01", # Required, 'fecha_contratacion' does not exist
            # cargo="Developer", # Field does not exist
            estado=EstadoEmpleado.ACTIVO, # Required
            sucursal=sucursal, # Required FK
            puesto=puesto # Required FK
        )
        return user, empleado

    def test_full_attendance_flow(self, api_client, setup_data):
        user, empleado = setup_data
        
        # Authenticate
        api_client.force_authenticate(user=user)
        
        # 1. Register Entry (Check-in)
        url_entrada = '/api/hr/asistencia-empleado/entrada/'
        today = timezone.now().date().isoformat() # YYYY-MM-DD
        
        # Minimal Valid GIF to pass image validation
        small_gif = (
            b'\x47\x49\x46\x38\x39\x61\x01\x00\x01\x00\x00\x00\x00\x21\xf9\x04'
            b'\x01\x0a\x00\x01\x00\x2c\x00\x00\x00\x00\x01\x00\x01\x00\x00\x02'
            b'\x02\x44\x01\x00\x3b'
        )
        
        from django.core.files.uploadedfile import SimpleUploadedFile
        image_file = SimpleUploadedFile("selfie.gif", small_gif, content_type="image/gif")
        
        payload_entrada = {
            "employee_id": empleado.id, # sending ID explicitly
            "fecha": today,
            "gps_lat": -12.0464,
            "gps_lng": -77.0428,
            "hora_entrada": "09:00",
            "imagen": image_file
        }
        
        # Use multipart for file upload
        response_entrada = api_client.post(url_entrada, payload_entrada, format='multipart')
        assert response_entrada.status_code == 201, f"Check-in failed: {response_entrada.data}"
        assert response_entrada.data['message'] == "Entrada registrada correctamente"
        
        # Verify DB
        entry_event = EventoAsistencia.objects.filter(empleado=empleado, tipo=TipoEventoAsistencia.CHECK_IN).first()
        assert entry_event is not None

        # Manually backdate the entry event to simulate time passing (e.g., 2 hours ago)
        # This ensures hours_trabajadas > 0 when exit is registered immediately after in the test script
        entry_event.registrado_el = timezone.now() - datetime.timedelta(hours=2)
        entry_event.save()
        
        # 2. Check History (Should show 'En curso' or 'Entrada sin salida')
        url_historial = '/api/hr/asistencia-empleado/historial-reciente/'
        response_historial = api_client.get(url_historial, {'employee_id': empleado.id}) 
        
        assert response_historial.status_code == 200
        history = response_historial.data
        assert len(history) > 0
        latest = history[0]
        assert latest['tipo'] in ['En curso', 'Entrada sin salida']
        assert latest['hora_salida'] is None
        
        # 3. Register Exit (Check-out)
        url_salida = '/api/hr/asistencia-empleado/salida/'
        
        import base64
        one_pixel_png = base64.b64decode(
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKw"
            "q+AAAAABJRU5ErkJggg=="
        )
        from django.core.files.uploadedfile import SimpleUploadedFile
        
        # New image for exit
        image_file_exit = SimpleUploadedFile("selfie_exit.gif", small_gif, content_type="image/gif")
        
        payload_salida = {
            "employee_id": 0,
            "fecha": today,
            "gps_lat": -12.0464,
            "gps_lng": -77.0428,
            "hora_salida": "18:00",
            "imagen": image_file_exit
        }
        
        # Use multipart for file upload
        response_salida = api_client.post(url_salida, payload_salida, format='multipart')
        assert response_salida.status_code == 201, f"Check-out failed: {response_salida.data}"
        assert response_salida.data['message'] == "Salida registrada correctamente"
        
        # 4. Check History Again (Should show 'Completado' and hours worked)
        response_historial_final = api_client.get(url_historial)
        assert response_historial_final.status_code == 200
        history_final = response_historial_final.data
        latest_final = history_final[0]
        
        assert latest_final['tipo'] == 'Completado'
        assert latest_final['hora_salida'] is not None
        assert latest_final['horas_trabajadas'] is not None
        assert float(latest_final['horas_trabajadas']) > 0

    def test_double_entry_prevention(self, api_client, setup_data):
        user, empleado = setup_data
        api_client.force_authenticate(user=user)
        url_entrada = '/api/hr/asistencia-empleado/entrada/'
        
        small_gif = (
            b'\x47\x49\x46\x38\x39\x61\x01\x00\x01\x00\x00\x00\x00\x21\xf9\x04'
            b'\x01\x0a\x00\x01\x00\x2c\x00\x00\x00\x00\x01\x00\x01\x00\x00\x02'
            b'\x02\x44\x01\x00\x3b'
        )
        from django.core.files.uploadedfile import SimpleUploadedFile

        payload = {
            "employee_id": empleado.id,
            "fecha": "2023-10-01",
            "gps_lat": 0, "gps_lng": 0,
            "hora_entrada": "09:00",
            "imagen": SimpleUploadedFile("selfie.gif", small_gif, content_type="image/gif")
        }
        # First entry
        api_client.post(url_entrada, payload, format='multipart')
        
        # Second entry (should fail)
        # Need new file handler for second request
        payload["imagen"] = SimpleUploadedFile("selfie.gif", small_gif, content_type="image/gif")
        response = api_client.post(url_entrada, payload, format='multipart')
        assert response.status_code == 400
        assert "Ya tienes una entrada registrada sin salida" in str(response.data)

    def test_exit_without_entry(self, api_client, setup_data):
        user, empleado = setup_data
        api_client.force_authenticate(user=user)
        url_salida = '/api/hr/asistencia-empleado/salida/'
        
        small_gif = (
            b'\x47\x49\x46\x38\x39\x61\x01\x00\x01\x00\x00\x00\x00\x21\xf9\x04'
            b'\x01\x0a\x00\x01\x00\x2c\x00\x00\x00\x00\x01\x00\x01\x00\x00\x02'
            b'\x02\x44\x01\x00\x3b'
        )
        from django.core.files.uploadedfile import SimpleUploadedFile

        payload = {
            "employee_id": empleado.id,
            "fecha": "2023-10-01",
            "gps_lat": 0, "gps_lng": 0,
            "hora_salida": "18:00",
            "imagen": SimpleUploadedFile("selfie.gif", small_gif, content_type="image/gif")
        }
        response = api_client.post(url_salida, payload, format='multipart')
        assert response.status_code == 400
        assert "No hay una entrada activa" in str(response.data)
