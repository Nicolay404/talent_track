import traceback

from django.http import JsonResponse
from django.utils.deprecation import MiddlewareMixin

from apps.core.models_extended import AlertaCritica


class GlobalExceptionAlertMiddleware(MiddlewareMixin):
    """Middleware global para capturar errores 500 y generar alertas críticas.

    - Solo crea la alerta; deja que el manejador estándar devuelva la respuesta.
    - Evita registrar errores 404 y 400, se centra en excepciones no controladas.
    """

    def process_exception(self, request, exception):
        # Construir un resumen del error y stacktrace truncado
        tb = "".join(traceback.format_exception(type(exception), exception, exception.__traceback__))
        resumen = str(exception)[:500]

        # Intentar asociar empresa y usuario cuando sea posible
        empresa_id = getattr(getattr(request, "user", None), "empresa_id", None)
        usuario = getattr(request, "user", None) if getattr(request, "user", None) and request.user.is_authenticated else None

        # Determinar si el cuerpo estaba presente sin forzar la lectura del stream
        body_present = False
        try:
            # Algunos tipos de request ya han consumido el body y acceder a
            # request.body aquí puede lanzar RawPostDataException
            raw_body = getattr(request, "_body", None)
            if raw_body is not None:
                body_present = bool(raw_body)
        except Exception:
            body_present = False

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

        # Dejar que el manejador estándar continúe; no devolvemos respuesta
        return None
