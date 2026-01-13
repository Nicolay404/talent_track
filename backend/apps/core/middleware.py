
# Middleware para capturar errores globales (500) y registrar alertas críticas
import traceback

from django.http import JsonResponse
from django.utils.deprecation import MiddlewareMixin

# Modelo que almacena las alertas críticas del sistema
from apps.core.models_extended import AlertaCritica


class GlobalExceptionAlertMiddleware(MiddlewareMixin):
    """
    Middleware global que detecta excepciones no controladas (500) en cualquier petición.
    - Registra una alerta crítica en la base de datos.
    - No modifica la respuesta: deja que Django devuelva el error 500 estándar.
    """

    def process_exception(self, request, exception):
        # Este método se ejecuta cuando ocurre una excepción en una vista

        # Construye el traceback y un resumen del error
        tb = "".join(traceback.format_exception(type(exception), exception, exception.__traceback__))
        resumen = str(exception)[:500]

        # Intenta asociar empresa y usuario si están presentes en la request
        empresa_id = getattr(getattr(request, "user", None), "empresa_id", None)
        usuario = getattr(request, "user", None) if getattr(request, "user", None) and request.user.is_authenticated else None

        # Verifica si el cuerpo de la petición estaba presente (sin forzar lectura)
        body_present = False
        try:
            # Algunos tipos de request ya han consumido el body y acceder a
            # request.body aquí puede lanzar RawPostDataException
            raw_body = getattr(request, "_body", None)
            if raw_body is not None:
                body_present = bool(raw_body)
        except Exception:
            body_present = False

        # Crea el registro de alerta crítica con los datos relevantes
        AlertaCritica.objects.create(
            empresa_id=empresa_id,
            tipo="error_sistema",
            titulo="Error 500 en la API",
            descripcion=f"Se ha producido un error interno del servidor en la ruta {request.path}.",
            prioridad="critica",
            usuario_afectado=usuario,
            detalles={
                "path": request.path,
                "method": request.method,
                "query_params": dict(request.GET),
                "body_present": body_present,
                "exception": resumen,
                "traceback": tb[:4000],  # evitar almacenar trazas enormes
            },
            ip=request.META.get("REMOTE_ADDR", ""),
        )

        # No intercepta la excepción: Django sigue con el flujo normal (error 500)
        return None
