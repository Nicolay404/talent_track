"""
Decoradores reutilizables para views y funciones.

Los decoradores añaden funcionalidad a funciones sin modificar su código interno.
"""
import functools
import logging
import time
from typing import Callable

logger = logging.getLogger('apps.core.utils')


def log_execution_time(func: Callable) -> Callable:
    """
    Decorador que registra el tiempo de ejecución de una función.
    
    Útil para detectar operaciones lentas.
    
    Uso:
        @log_execution_time
        def mi_funcion():
            # código...
    """
    @functools.wraps(func)
    def wrapper(*args, **kwargs):
        inicio = time.time()
        resultado = func(*args, **kwargs)
        fin = time.time()
        
        duracion = fin - inicio
        logger.info(f"{func.__name__} ejecutado en {duracion:.3f}s")
        
        return resultado
    
    return wrapper


def log_on_error(func: Callable) -> Callable:
    """
    Decorador que registra automáticamente excepciones.
    
    No detiene la excepción, solo la registra en el log.
    
    Uso:
        @log_on_error
        def mi_funcion():
            # código que puede fallar...
    """
    @functools.wraps(func)
    def wrapper(*args, **kwargs):
        try:
            return func(*args, **kwargs)
        except Exception as e:
            logger.error(
                f"Error en {func.__name__}: {str(e)}",
                exc_info=True  # Incluye el traceback completo
            )
            raise  # Re-lanza la excepción para que se maneje arriba
    
    return wrapper
