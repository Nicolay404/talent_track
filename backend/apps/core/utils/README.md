# Utils - Utilidades Reutilizables

Este paquete contiene funciones de utilidad que se usan en todo el proyecto.

## 📁 Estructura

```
utils/
├── __init__.py       # Exports públicos
├── helpers.py        # Funciones de ayuda general
├── validators.py     # Validadores reutilizables
└── decorators.py     # Decoradores útiles
```

---

## 🔧 helpers.py

### `obtener_ip_cliente(request)`
Obtiene la IP del cliente considerando proxies y load balancers.

```python
from apps.core.utils import obtener_ip_cliente

ip = obtener_ip_cliente(request)
# "192.168.1.100"
```

### `calcular_dias_habiles(fecha_inicio, fecha_fin)`
Calcula días hábiles entre dos fechas (excluye sábados y domingos).

```python
from apps.core.utils import calcular_dias_habiles
from datetime import date

inicio = date(2026, 1, 1)
fin = date(2026, 1, 10)
dias = calcular_dias_habiles(inicio, fin)  # 8 (excluye fines de semana)
```

### `formatear_nombre_completo(nombre, apellido)`
Formatea nombre completo de manera consistente.

```python
from apps.core.utils import formatear_nombre_completo

nombre = formatear_nombre_completo("Juan", "Pérez")
# "Pérez, Juan"
```

### `es_hora_laboral()`
Verifica si la hora actual está en horario laboral (8am - 6pm).

```python
from apps.core.utils import es_hora_laboral

if es_hora_laboral():
    # Permitir check-in
    pass
```

### `truncar_texto(texto, longitud_maxima=100, sufijo="...")`
Trunca un texto si excede la longitud máxima.

```python
from apps.core.utils import truncar_texto

texto_corto = truncar_texto("Este es un texto muy largo...", 20)
# "Este es un texto..."
```

---

## ✅ validators.py

Todos los validadores lanzan `ValidationError` si la validación falla.

### `validar_rango_fechas(fecha_inicio, fecha_fin)`
Valida que un rango de fechas sea coherente.

```python
from apps.core.utils import validar_rango_fechas
from rest_framework.exceptions import ValidationError

try:
    validar_rango_fechas(fecha_inicio, fecha_fin)
except ValidationError as e:
    # Manejar error
    pass
```

### `validar_fecha_futura(fecha, permitir_hoy=True)`
Valida que una fecha no sea pasada.

```python
from apps.core.utils import validar_fecha_futura
from datetime import date

validar_fecha_futura(date(2026, 12, 31))  # OK
validar_fecha_futura(date(2020, 1, 1))    # ValidationError
```

### `validar_email_corporativo(email, dominio)`
Valida que un email pertenezca a un dominio específico.

```python
from apps.core.utils import validar_email_corporativo

validar_email_corporativo("juan@empresa.com", "empresa.com")  # OK
validar_email_corporativo("juan@otro.com", "empresa.com")      # ValidationError
```

### `validar_longitud_minima(valor, minimo, campo='campo')`
Valida que un string tenga una longitud mínima.

```python
from apps.core.utils import validar_longitud_minima

validar_longitud_minima("abc", 5, "nombre")  # ValidationError
```

---

## 🎨 decorators.py

### `@log_execution_time`
Registra el tiempo de ejecución de una función.

```python
from apps.core.utils import log_execution_time

@log_execution_time
def procesar_nomina():
    # código...
    pass

# Log: "procesar_nomina ejecutado en 1.234s"
```

### `@log_on_error`
Registra automáticamente excepciones en el log.

```python
from apps.core.utils import log_on_error

@log_on_error
def operacion_critica():
    # Si falla, se registra automáticamente en el log
    pass
```

---

## 💡 Cómo Usar

### Importar Todo

```python
from apps.core.utils import *
```

### Importar Específico

```python
from apps.core.utils.helpers import calcular_dias_habiles
from apps.core.utils.validators import validar_rango_fechas
from apps.core.utils.decorators import log_execution_time
```

---

## 🎯 Cuándo Agregar Nuevas Utilidades

Agrega una nueva función a `utils` cuando:

- ✅ La usarás en 2+ lugares
- ✅ Es una operación común (formatear, calcular, validar)
- ✅ No depende de lógica de negocio específica
- ✅ Es reutilizable en diferentes contextos

**NO agregues a utils:**
- ❌ Lógica de negocio específica de un modelo
- ❌ Funciones que solo usarás en un lugar
- ❌ Código que cambia frecuentemente

---

## 📝 Convenciones

### Nombres de Funciones

- Usa verbos: `calcular_`, `validar_`, `formatear_`, `obtener_`
- Sé descriptivo: `calcular_dias_habiles` no `calc_dias`
- Usa snake_case (Python estándar)

### Documentación

Todas las funciones deben tener docstring:

```python
def mi_funcion(param1: int, param2: str) -> str:
    """
    Descripción breve de lo que hace.
    
    Args:
        param1: Descripción del primer parámetro
        param2: Descripción del segundo parámetro
        
    Returns:
        str: Descripción del valor de retorno
        
    Raises:
        ValueError: Cuándo y por qué lanza esta excepción
        
    Example:
        >>> mi_funcion(1, "test")
        "resultado"
    """
    pass
```

### Type Hints

Usa type hints para mejor autodocumentación:

```python
from typing import Optional, List
from datetime import date

def calcular_algo(
    valor: int,
    opciones: Optional[List[str]] = None
) -> date:
    pass
```

---

## 🧪 Testing

Todas las funciones en utils deben tener tests:

```python
# tests/test_helpers.py
from apps.core.utils.helpers import calcular_dias_habiles
from datetime import date

def test_calcular_dias_habiles():
    inicio = date(2026, 1, 1)  # Jueves
    fin = date(2026, 1, 10)    # Sábado
    
    dias = calcular_dias_habiles(inicio, fin)
    
    assert dias == 8  # 8 días hábiles (excluye sábado y domingo)
```

---

## 🔄 Versionado

Si cambias una función existente:

1. Mantén compatibilidad hacia atrás si es posible
2. Depreca funciones viejas antes de eliminarlas
3. Documenta los cambios en el commit

---

## 📚 Referencias

- [Python Best Practices](https://docs.python-guide.org/)
- [Django Coding Style](https://docs.djangoproject.com/en/stable/internals/contributing/writing-code/coding-style/)
- [Clean Code Principles](https://www.oreilly.com/library/view/clean-code-a/9780136083238/)
