/**
 * Utilidades y helpers para formateo
 * 
 * Funciones reutilizables para formatear datos para mostrar al usuario.
 */

/**
 * Formatea un número como moneda
 * @param valor - Número a formatear
 * @param moneda - Código de moneda (ISO 4217)
 * @returns String formateado como moneda
 * 
 * @example
 * formatearMoneda(1234.56) // "$1,234.56"
 * formatearMoneda(1234.56, 'EUR') // "€1,234.56"
 */
export function formatearMoneda(valor: number, moneda: string = 'USD'): string {
  return new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: moneda,
  }).format(valor);
}


/**
 * Formatea una fecha según el formato especificado
 * @param fecha - Fecha a formatear (Date, string ISO, etc.)
 * @param formato - 'corta' | 'larga' | 'relativa'
 * @returns String formateado
 * 
 * @example
 * formatearFecha(new Date()) // "01/01/2026"
 * formatearFecha(new Date(), 'larga') // "01 de enero de 2026, 14:30"
 * formatearFecha(new Date(), 'relativa') // "hace 2 horas"
 */
export function formatearFecha(
  fecha: Date | string | null,
  formato: 'corta' | 'larga' | 'relativa' = 'corta'
): string {
  if (!fecha) return '-';
  
  const fechaObj = typeof fecha === 'string' ? new Date(fecha) : fecha;
  
  if (isNaN(fechaObj.getTime())) {
    return 'Fecha inválida';
  }
  
  switch (formato) {
    case 'corta':
      return fechaObj.toLocaleDateString('es-ES');
    
    case 'larga':
      return fechaObj.toLocaleString('es-ES', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    
    case 'relativa':
      return formatearFechaRelativa(fechaObj);
    
    default:
      return fechaObj.toLocaleDateString('es-ES');
  }
}


/**
 * Formatea una fecha de manera relativa ("hace 2 horas", "en 3 días")
 * @param fecha - Fecha a formatear
 * @returns String con formato relativo
 */
function formatearFechaRelativa(fecha: Date): string {
  const ahora = new Date();
  const diferencia = ahora.getTime() - fecha.getTime();
  const segundos = Math.floor(diferencia / 1000);
  const minutos = Math.floor(segundos / 60);
  const horas = Math.floor(minutos / 60);
  const dias = Math.floor(horas / 24);
  
  if (dias > 30) {
    return fecha.toLocaleDateString('es-ES');
  } else if (dias > 0) {
    return `hace ${dias} día${dias > 1 ? 's' : ''}`;
  } else if (horas > 0) {
    return `hace ${horas} hora${horas > 1 ? 's' : ''}`;
  } else if (minutos > 0) {
    return `hace ${minutos} minuto${minutos > 1 ? 's' : ''}`;
  } else {
    return 'hace un momento';
  }
}


/**
 * Formatea un nombre completo
 * @param nombre - Primer nombre
 * @param apellido - Apellido
 * @returns Nombre formateado
 * 
 * @example
 * formatearNombre('Juan', 'Pérez') // "Pérez, Juan"
 */
export function formatearNombre(nombre?: string, apellido?: string): string {
  if (!nombre && !apellido) return 'Sin nombre';
  if (!apellido) return nombre || '';
  if (!nombre) return apellido;
  return `${apellido}, ${nombre}`;
}


/**
 * Trunca un texto si excede la longitud máxima
 * @param texto - Texto a truncar
 * @param longitud - Longitud máxima
 * @param sufijo - Sufijo a agregar (por defecto "...")
 * @returns Texto truncado
 * 
 * @example
 * truncarTexto('Este es un texto muy largo', 10) // "Este es un..."
 */
export function truncarTexto(
  texto: string,
  longitud: number = 50,
  sufijo: string = '...'
): string {
  if (!texto) return '';
  if (texto.length <= longitud) return texto;
  return texto.substring(0, longitud - sufijo.length) + sufijo;
}


/**
 * Formatea un tamaño de archivo en bytes a formato legible
 * @param bytes - Tamaño en bytes
 * @returns String formateado
 * 
 * @example
 * formatearTamanioArchivo(1024) // "1 KB"
 * formatearTamanioArchivo(1048576) // "1 MB"
 */
export function formatearTamanioArchivo(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const unidades = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + unidades[i];
}


/**
 * Capitaliza la primera letra de cada palabra
 * @param texto - Texto a capitalizar
 * @returns Texto capitalizado
 * 
 * @example
 * capitalizarTexto('hola mundo') // "Hola Mundo"
 */
export function capitalizarTexto(texto: string): string {
  if (!texto) return '';
  return texto
    .toLowerCase()
    .split(' ')
    .map(palabra => palabra.charAt(0).toUpperCase() + palabra.slice(1))
    .join(' ');
}


/**
 * Formatea un número de teléfono
 * @param telefono - Número de teléfono
 * @returns Teléfono formateado
 * 
 * @example
 * formatearTelefono('1234567890') // "(123) 456-7890"
 */
export function formatearTelefono(telefono: string): string {
  if (!telefono) return '';
  
  // Remover caracteres no numéricos
  const numeros = telefono.replace(/\D/g, '');
  
  // Formatear según longitud
  if (numeros.length === 10) {
    return `(${numeros.slice(0, 3)}) ${numeros.slice(3, 6)}-${numeros.slice(6)}`;
  }
  
  return telefono;
}


/**
 * Formatea un porcentaje
 * @param valor - Valor entre 0 y 1
 * @param decimales - Número de decimales
 * @returns String formateado como porcentaje
 * 
 * @example
 * formatearPorcentaje(0.8567) // "85.67%"
 * formatearPorcentaje(0.8567, 0) // "86%"
 */
export function formatearPorcentaje(valor: number, decimales: number = 2): string {
  return `${(valor * 100).toFixed(decimales)}%`;
}
