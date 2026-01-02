"""
Validadores personalizados reutilizables.

Funciones que validan datos y lanzan excepciones si no cumplen requisitos.
"""
from rest_framework.exceptions import ValidationError
from datetime import date


def validar_rango_fechas(fecha_inicio: date, fecha_fin: date) -> None:
    """
    Valida que un rango de fechas sea coherente.
    
    Args:
        fecha_inicio: Fecha de inicio
        fecha_fin: Fecha de fin
        
    Raises:
        ValidationError: Si fecha_fin < fecha_inicio
    """
    if fecha_fin < fecha_inicio:
        raise ValidationError({
            'fecha_fin': 'La fecha de fin no puede ser anterior a la fecha de inicio.'
        })


def validar_fecha_futura(fecha: date, permitir_hoy: bool = True) -> None:
    """
    Valida que una fecha no sea pasada.
    
    Args:
        fecha: Fecha a validar
        permitir_hoy: Si True, permite la fecha de hoy
        
    Raises:
        ValidationError: Si la fecha es del pasado
    """
    hoy = date.today()
    
    if permitir_hoy:
        if fecha < hoy:
            raise ValidationError({
                'fecha': 'La fecha no puede ser anterior a hoy.'
            })
    else:
        if fecha <= hoy:
            raise ValidationError({
                'fecha': 'La fecha debe ser futura.'
            })


def validar_email_corporativo(email: str, dominio: str) -> None:
    """
    Valida que un email pertenezca a un dominio corporativo específico.
    
    Args:
        email: Email a validar
        dominio: Dominio esperado (ej: "miempresa.com")
        
    Raises:
        ValidationError: Si el email no pertenece al dominio
    """
    if not email.endswith(f"@{dominio}"):
        raise ValidationError({
            'email': f'El email debe pertenecer al dominio @{dominio}'
        })


def validar_longitud_minima(valor: str, minimo: int, campo: str = 'campo') -> None:
    """
    Valida que un string tenga una longitud mínima.
    
    Args:
        valor: Valor a validar
        minimo: Longitud mínima requerida
        campo: Nombre del campo (para el mensaje de error)
        
    Raises:
        ValidationError: Si el valor es muy corto
    """
    if len(valor.strip()) < minimo:
        raise ValidationError({
            campo: f'Debe tener al menos {minimo} caracteres.'
        })
