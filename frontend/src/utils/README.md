# Utils - Utilidades del Frontend

Funciones reutilizables para formateo, validación y operaciones comunes.

## 📁 Estructura

```
utils/
├── index.ts          # Barrel export (exporta todo)
├── formatters.ts     # Formateo de datos
├── validators.ts     # Validaciones de formularios
└── helpers.ts        # Utilidades generales
```

---

## 🎨 formatters.ts - Formateo de Datos

### `formatearMoneda(valor, moneda?)`
Formatea números como moneda.

```typescript
import { formatearMoneda } from '@/utils';

formatearMoneda(1234.56)           // "$1,234.56"
formatearMoneda(1234.56, 'EUR')    // "€1,234.56"
```

### `formatearFecha(fecha, formato?)`
Formatea fechas de diferentes maneras.

```typescript
import { formatearFecha } from '@/utils';

const fecha = new Date();

formatearFecha(fecha)               // "01/01/2026"
formatearFecha(fecha, 'larga')      // "01 de enero de 2026, 14:30"
formatearFecha(fecha, 'relativa')   // "hace 2 horas"
```

### `formatearNombre(nombre, apellido)`
Formatea nombre completo.

```typescript
import { formatearNombre } from '@/utils';

formatearNombre('Juan', 'Pérez')    // "Pérez, Juan"
```

### `truncarTexto(texto, longitud?, sufijo?)`
Trunca texto largo.

```typescript
import { truncarTexto } from '@/utils';

truncarTexto('Texto muy largo...', 10)  // "Texto muy..."
```

### `formatearTamanioArchivo(bytes)`
Formatea tamaño de archivos.

```typescript
import { formatearTamanioArchivo } from '@/utils';

formatearTamanioArchivo(1024)       // "1 KB"
formatearTamanioArchivo(1048576)    // "1 MB"
```

### `capitalizarTexto(texto)`
Capitaliza cada palabra.

```typescript
import { capitalizarTexto } from '@/utils';

capitalizarTexto('hola mundo')      // "Hola Mundo"
```

### `formatearTelefono(telefono)`
Formatea número de teléfono.

```typescript
import { formatearTelefono } from '@/utils';

formatearTelefono('1234567890')     // "(123) 456-7890"
```

### `formatearPorcentaje(valor, decimales?)`
Formatea como porcentaje.

```typescript
import { formatearPorcentaje } from '@/utils';

formatearPorcentaje(0.8567)         // "85.67%"
formatearPorcentaje(0.8567, 0)      // "86%"
```

---

## ✅ validators.ts - Validaciones

Todos retornan `true` si es válido, o un `string` con el mensaje de error.

### `validarEmail(email)`
```typescript
import { validarEmail } from '@/utils';

validarEmail('user@example.com')    // true
validarEmail('invalid')             // "Email inválido"
```

### `validarPassword(password)`
Verifica longitud mínima, letras y números.

```typescript
import { validarPassword } from '@/utils';

validarPassword('miPass123')        // true
validarPassword('abc')              // "La contraseña debe tener al menos 8 caracteres"
```

### `validarPasswordsCoinciden(password, confirmPassword)`
```typescript
import { validarPasswordsCoinciden } from '@/utils';

validarPasswordsCoinciden('pass123', 'pass123')   // true
validarPasswordsCoinciden('pass123', 'different') // "Las contraseñas no coinciden"
```

### `validarNombre(nombre)`
```typescript
import { validarNombre } from '@/utils';

validarNombre('Juan')               // true
validarNombre('J')                  // "El nombre debe tener al menos 2 caracteres"
```

### `validarRangoFechas(fechaInicio, fechaFin)`
```typescript
import { validarRangoFechas } from '@/utils';

const inicio = new Date('2026-01-01');
const fin = new Date('2026-01-10');

validarRangoFechas(inicio, fin)     // true
```

### `validarTamanioArchivo(archivo, maxSizeMB?)`
```typescript
import { validarTamanioArchivo } from '@/utils';

const resultado = validarTamanioArchivo(file, 5); // Max 5MB
```

### `validarTipoArchivo(archivo, tiposPermitidos)`
```typescript
import { validarTipoArchivo } from '@/utils';

const tipos = ['image/jpeg', 'image/png'];
validarTipoArchivo(file, tipos);
```

### `validarRequerido(valor, nombreCampo?)`
```typescript
import { validarRequerido } from '@/utils';

validarRequerido('', 'nombre')      // "El nombre es requerido"
validarRequerido('Juan', 'nombre')  // true
```

---

## 🛠️ helpers.ts - Utilidades Generales

### `sleep(ms)`
Pausa la ejecución.

```typescript
import { sleep } from '@/utils';

await sleep(1000);  // Espera 1 segundo
```

### `debounce(func, delay)`
Retrasa ejecución hasta que pasen X ms sin llamadas.

```typescript
import { debounce } from '@/utils';

const buscarDebounced = debounce((query) => {
  buscarEnAPI(query);
}, 500);

// Uso en input
<input onChange={(e) => buscarDebounced(e.target.value)} />
```

### `throttle(func, limit)`
Limita frecuencia de ejecución.

```typescript
import { throttle } from '@/utils';

const handleScroll = throttle(() => {
  console.log('scroll');
}, 1000);  // Máximo 1 vez por segundo

window.addEventListener('scroll', handleScroll);
```

### `copiarAlPortapapeles(texto)`
Copia texto al portapapeles.

```typescript
import { copiarAlPortapapeles } from '@/utils';

await copiarAlPortapapeles('Texto a copiar');
```

### `descargarArchivo(contenido, nombreArchivo, tipo?)`
Descarga un archivo desde el navegador.

```typescript
import { descargarArchivo } from '@/utils';

descargarArchivo('Contenido CSV', 'datos.csv', 'text/csv');
```

### `generarId()`
Genera un ID único (UUID v4).

```typescript
import { generarId } from '@/utils';

const id = generarId();  // "f47ac10b-58cc-4372-a567-0e02b2c3d479"
```

### `agruparPor(array, propiedad)`
Agrupa array por una propiedad.

```typescript
import { agruparPor } from '@/utils';

const usuarios = [
  { nombre: 'Juan', rol: 'admin' },
  { nombre: 'Ana', rol: 'user' },
  { nombre: 'Pedro', rol: 'admin' }
];

const porRol = agruparPor(usuarios, 'rol');
// {
//   admin: [{nombre: 'Juan', ...}, {nombre: 'Pedro', ...}],
//   user: [{nombre: 'Ana', ...}]
// }
```

### `ordenarPor(array, propiedad, direccion?)`
Ordena array por una propiedad.

```typescript
import { ordenarPor } from '@/utils';

const ordenados = ordenarPor(usuarios, 'nombre', 'asc');
```

### `guardarEnStorage(clave, valor)`
Guarda en localStorage (serializa automáticamente).

```typescript
import { guardarEnStorage } from '@/utils';

guardarEnStorage('preferencias', { tema: 'dark', idioma: 'es' });
```

### `obtenerDeStorage(clave, valorPorDefecto?)`
Obtiene de localStorage (parsea automáticamente).

```typescript
import { obtenerDeStorage } from '@/utils';

const prefs = obtenerDeStorage('preferencias', { tema: 'light' });
```

### `eliminarDeStorage(clave)` y `limpiarStorage()`
```typescript
import { eliminarDeStorage, limpiarStorage } from '@/utils';

eliminarDeStorage('token');   // Elimina una clave
limpiarStorage();              // Limpia todo lo de la app
```

---

## 💡 Ejemplos de Uso

### Tabla con Formateo

```tsx
import { formatearFecha, formatearMoneda, formatearNombre } from '@/utils';

function TablaEmpleados({ empleados }) {
  return (
    <table>
      <tbody>
        {empleados.map(emp => (
          <tr key={emp.id}>
            <td>{formatearNombre(emp.nombre, emp.apellido)}</td>
            <td>{formatearMoneda(emp.salario)}</td>
            <td>{formatearFecha(emp.fechaIngreso, 'relativa')}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
```

### Formulario con Validación

```tsx
import { validarEmail, validarPassword } from '@/utils';

function FormLogin() {
  const [errores, setErrores] = useState({});
  
  const validar = () => {
    const nuevosErrores = {};
    
    const errorEmail = validarEmail(email);
    if (errorEmail !== true) {
      nuevosErrores.email = errorEmail;
    }
    
    const errorPass = validarPassword(password);
    if (errorPass !== true) {
      nuevosErrores.password = errorPass;
    }
    
    setErrores(nuevosErrores);
    return Object.keys(nuevosErrores).length === 0;
  };
  
  // ...resto del componente
}
```

### Búsqueda con Debounce

```tsx
import { debounce } from '@/utils';
import { useEffect } from 'react';

function BuscadorEmpleados() {
  const [query, setQuery] = useState('');
  
  useEffect(() => {
    const buscar = debounce((q) => {
      buscarEnAPI(q);
    }, 500);
    
    if (query) {
      buscar(query);
    }
  }, [query]);
  
  return <input onChange={(e) => setQuery(e.target.value)} />;
}
```

---

## 🎯 Cuándo Agregar Nuevas Utilidades

Agrega a utils cuando:
- ✅ Se usa en 2+ componentes
- ✅ Es operación común (formatear, validar, calcular)
- ✅ No depende de estado global
- ✅ Es pura lógica de transformación

NO agregues:
- ❌ Componentes React
- ❌ Lógica de negocio específica
- ❌ Hooks personalizados (van en `/hooks`)
- ❌ Servicios de API (van en `/services`)

---

## 📝 Convenciones

### Nombres
- Usa verbos: `formatear`, `validar`, `obtener`
- Sé descriptivo
- camelCase (estándar TypeScript)

### Type Safety
Todas las funciones están tipadas:

```typescript
export function formatearMoneda(
  valor: number,
  moneda: string = 'USD'
): string {
  // implementación
}
```

### Documentación
Usa JSDoc para documentar:

```typescript
/**
 * Formatea un número como moneda
 * @param valor - Número a formatear
 * @param moneda - Código de moneda (ISO 4217)
 * @returns String formateado como moneda
 * 
 * @example
 * formatearMoneda(1234.56) // "$1,234.56"
 */
export function formatearMoneda(valor: number, moneda: string = 'USD'): string {
  // ...
}
```

---

## 🧪 Testing

Testea tus utilidades:

```typescript
import { formatearMoneda } from './formatters';

describe('formatearMoneda', () => {
  it('formatea números como moneda USD', () => {
    expect(formatearMoneda(1234.56)).toBe('$1,234.56');
  });
  
  it('acepta diferentes monedas', () => {
    expect(formatearMoneda(1234.56, 'EUR')).toBe('€1,234.56');
  });
});
```

---

## 📚 Referencias

- [TypeScript Best Practices](https://www.typescriptlang.org/docs/handbook/declaration-files/do-s-and-don-ts.html)
- [React Patterns](https://reactpatterns.com/)
- [Clean Code JavaScript](https://github.com/ryanmcdermott/clean-code-javascript)
