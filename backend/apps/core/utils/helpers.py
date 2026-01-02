"""
Helpers y funciones utilitarias generales.

Estas funciones encapsulan lógica común que se reutiliza en varios lugares.
"""
import logging
from typing import Optional
from django.utils import timezone
from datetime import datetime

logger = logging.getLogger('apps.core.utils')


def obtener_ip_cliente(request) -> str:
    """
    Obtiene la IP del cliente desde el request.
    
    Considera proxies y load balancers (X-Forwarded-For header).
    
    Args:
        request: HttpRequest de Django
        
    Returns:
        str: Dirección IP del cliente
    """
    x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
    if x_forwarded_for:
        # Si hay múltiples IPs (varios proxies), toma la primera
        ip = x_forwarded_for.split(',')[0].strip()
    else:
        ip = request.META.get('REMOTE_ADDR', '')
    return ip


def calcular_dias_habiles(fecha_inicio: datetime.date, fecha_fin: datetime.date) -> int:
    """
    Calcula días hábiles entre dos fechas (excluyendo sábados y domingos).
    
    Esta es una versión simplificada. En producción podrías:
    - Consultar una tabla de festivos
    - Usar librería como workalendar
    
    Args:
        fecha_inicio: Fecha de inicio
        fecha_fin: Fecha de fin (inclusiva)
        
    Returns:
        int: Número de días hábiles
    """
    if fecha_fin < fecha_inicio:
        return 0
    
    dias_totales = (fecha_fin - fecha_inicio).days + 1
    dias_habiles = 0
    
    # Iterar día por día y contar solo lunes a viernes
    from datetime import timedelta
    fecha_actual = fecha_inicio
    
    while fecha_actual <= fecha_fin:
        # weekday(): 0=Lunes, 6=Domingo
        if fecha_actual.weekday() < 5:  # Lunes a viernes
            dias_habiles += 1
        fecha_actual += timedelta(days=1)
    
    return dias_habiles


def formatear_nombre_completo(nombre: str, apellido: str) -> str:
    """
    Formatea nombre completo de manera consistente.
    
    Args:
        nombre: Primer nombre
        apellido: Apellido(s)
        
    Returns:
        str: Nombre formateado: "Apellido, Nombre"
    """
    nombre = nombre.strip() if nombre else ''
    apellido = apellido.strip() if apellido else ''
    
    if apellido and nombre:
        return f"{apellido}, {nombre}"
    elif apellido:
        return apellido
    elif nombre:
        return nombre
    else:
        return "Sin nombre"


def es_hora_laboral() -> bool:
    """
    Verifica si la hora actual está en horario laboral (8am - 6pm).
    
    Útil para validaciones de check-in/check-out.
    
    Returns:
        bool: True si es horario laboral
    """
    ahora = timezone.localtime(timezone.now())
    hora = ahora.hour
    return 8 <= hora < 18


def truncar_texto(texto: str, longitud_maxima: int = 100, sufijo: str = "...") -> str:
    """
    Trunca un texto si excede la longitud máxima.
    
    Args:
        texto: Texto a truncar
        longitud_maxima: Longitud máxima permitida
        sufijo: Sufijo a agregar si se trunca (ej: "...")
        
    Returns:
        str: Texto truncado o completo
    """
    if not texto:
        return ""
    
    if len(texto) <= longitud_maxima:
        return texto
    
    return texto[:longitud_maxima - len(sufijo)] + sufijo
