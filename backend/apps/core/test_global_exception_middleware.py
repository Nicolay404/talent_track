
# Pruebas unitarias para el middleware de excepciones globales
import pytest
from django.test import RequestFactory
from django.contrib.auth import get_user_model

# Importa el middleware que captura errores 500
from apps.core.middleware import GlobalExceptionAlertMiddleware
# Importa el modelo que registra alertas críticas
from apps.core.models_extended import AlertaCritica
from apps.companies.models import Empresa
import uuid


@pytest.mark.django_db
class TestGlobalExceptionAlertMiddleware:
    # Clase de pruebas para el middleware de errores globales

    def setup_method(self):
        # Se ejecuta antes de cada test: crea un RequestFactory y el middleware
        self.factory = RequestFactory()
        # get_response dummy, no-op; el middleware solo usa process_exception
        self.middleware = GlobalExceptionAlertMiddleware(get_response=lambda request: None)

    def test_crea_alerta_sin_usuario_y_no_traga_error(self):
        """
        Test: Si ocurre una Exception genérica, se crea una AlertaCritica y
        el middleware no intercepta la respuesta (Django devuelve 500).
        """
        # Simula una petición GET sin usuario autenticado ni cuerpo
        request = self.factory.get("/api/test-error/?foo=bar")
        request.META["REMOTE_ADDR"] = "127.0.0.1"

        assert AlertaCritica.objects.count() == 0

        exc = Exception("Error genérico de prueba")

        # Llama directamente a process_exception (caja blanca)
        response = self.middleware.process_exception(request, exc)

        # Verifica que se crea una alerta crítica con los datos esperados
        assert AlertaCritica.objects.count() == 1
        alerta = AlertaCritica.objects.first()

        assert alerta.tipo == "error_sistema"
        assert alerta.titulo == "Error 500 en la API"
        assert alerta.prioridad == "critica"
        # Sin usuario autenticado ni empresa
        assert alerta.empresa_id is None
        assert alerta.usuario_afectado is None
        # Detalles básicos de la petición y error
        assert alerta.detalles["path"] == "/api/test-error/"
        assert alerta.detalles["method"] == "GET"
        assert alerta.detalles["query_params"] == {"foo": ["bar"]}
        assert alerta.detalles["body_present"] is False
        assert "Error genérico de prueba" in alerta.detalles["exception"]
        assert "Exception" in alerta.detalles["traceback"]
        assert alerta.ip == "127.0.0.1"

        # El middleware no "traga" la excepción: devuelve None (Django sigue con el 500)
        assert response is None

    def test_alerta_con_usuario_autenticado_y_body_presente(self):
        """
        Test: Si hay usuario autenticado y cuerpo en la petición,
        la alerta incluye empresa_id, usuario y body_present=True.
        """
        User = get_user_model()
        
        # Crear empresa real para integridad referencial
        # Usamos un UUID pequeño explícito para que quepa en el campo BigInteger del usuario
        # (Esto es un workaround por la inconsistencia de tipos UUID vs BigInt en el proyecto)
        small_uuid = uuid.UUID(int=1)
        empresa = Empresa.objects.create(
            id=small_uuid,
            razon_social="Empresa Test", 
            plan="PRUEBA",
            estado="ACTIVO"
        )
        
        # Crea un usuario de prueba con empresa_id
        user = User.objects.create_user(
            email="user@example.com",
            password="pass1234",
            username="user1",
            empresa_id=1,  # Corresponde al int del UUID
        )

        # Simula una petición POST con usuario y cuerpo leído
        request = self.factory.post("/api/otra-ruta/?page=2", data={"k": "v"})
        request.user = user
        request._body = b"{\"k\": \"v\"}"
        request.META["REMOTE_ADDR"] = "10.0.0.5"

        count_before = AlertaCritica.objects.count()

        exc = ValueError("Fallo interno de prueba")
        response = self.middleware.process_exception(request, exc)

        # Verifica que se crea una alerta con empresa y usuario
        assert AlertaCritica.objects.count() == count_before + 1
        alerta = AlertaCritica.objects.order_by("-creado_el").first()

        assert alerta.empresa_id == small_uuid
        assert alerta.usuario_afectado == user
        assert alerta.detalles["path"] == "/api/otra-ruta/"
        assert alerta.detalles["method"] == "POST"
        assert alerta.detalles["query_params"] == {"page": ["2"]}
        assert alerta.detalles["body_present"] is True
        assert "Fallo interno de prueba" in alerta.detalles["exception"]
        assert "ValueError" in alerta.detalles["traceback"]
        assert alerta.ip == "10.0.0.5"

        # El middleware sigue sin devolver respuesta propia
        assert response is None
