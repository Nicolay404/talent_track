/**
 * Helpers generales
 * 
 * Funciones de utilidad general que no encajan en otras categorías.
 */

import { STORAGE_KEYS } from '../constants/app';

/**
 * Hace una pausa (útil para testing o animaciones)
 * @param ms - Milisegundos a esperar
 */
export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}


/**
 * Debounce: retrasa la ejecución de una función hasta que pasen X milisegundos sin llamarla
 * Útil para búsquedas mientras el usuario escribe
 * 
 * @param func - Función a ejecutar
 * @param delay - Retraso en milisegundos
 * @returns Función con debounce aplicado
 * 
 * @example
 * const buscarDebounced = debounce((texto) => buscarEnAPI(texto), 500);
 * // Se llama cada vez que el usuario escribe, pero solo ejecuta después de 500ms sin escribir
 */
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout>;
  
  return function(...args: Parameters<T>) {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func(...args), delay);
  };
}


/**
 * Throttle: limita la frecuencia de ejecución de una función
 * A diferencia del debounce, garantiza ejecución periódica
 * 
 * @param func - Función a ejecutar
 * @param limit - Límite de tiempo en milisegundos
 * @returns Función con throttle aplicado
 */
export function throttle<T extends (...args: any[]) => any>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle: boolean;
  
  return function(...args: Parameters<T>) {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
}


/**
 * Copia texto al portapapeles
 * @param texto - Texto a copiar
 * @returns Promise que resuelve cuando se copia exitosamente
 */
export async function copiarAlPortapapeles(texto: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(texto);
  } catch (error) {
    // Fallback para navegadores antiguos
    const textArea = document.createElement('textarea');
    textArea.value = texto;
    textArea.style.position = 'fixed';
    textArea.style.left = '-999999px';
    document.body.appendChild(textArea);
    textArea.select();
    document.execCommand('copy');
    document.body.removeChild(textArea);
  }
}


/**
 * Descarga un archivo desde el navegador
 * @param contenido - Contenido del archivo
 * @param nombreArchivo - Nombre del archivo
 * @param tipo - Tipo MIME del archivo
 */
export function descargarArchivo(
  contenido: string | Blob,
  nombreArchivo: string,
  tipo: string = 'text/plain'
): void {
  const blob = contenido instanceof Blob ? contenido : new Blob([contenido], { type: tipo });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = nombreArchivo;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}


/**
 * Genera un ID único (UUID v4 simplificado)
 * @returns String con ID único
 */
export function generarId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}


/**
 * Agrupa un array por una propiedad
 * @param array - Array a agrupar
 * @param propiedad - Propiedad por la cual agrupar
 * @returns Objeto con los grupos
 * 
 * @example
 * const usuarios = [{nombre: 'Juan', rol: 'admin'}, {nombre: 'Ana', rol: 'user'}];
 * agruparPor(usuarios, 'rol') 
 * // { admin: [{nombre: 'Juan', rol: 'admin'}], user: [{nombre: 'Ana', rol: 'user'}] }
 */
export function agruparPor<T>(array: T[], propiedad: keyof T): Record<string, T[]> {
  return array.reduce((grupos, item) => {
    const clave = String(item[propiedad]);
    if (!grupos[clave]) {
      grupos[clave] = [];
    }
    grupos[clave].push(item);
    return grupos;
  }, {} as Record<string, T[]>);
}


/**
 * Ordena un array por una propiedad
 * @param array - Array a ordenar
 * @param propiedad - Propiedad por la cual ordenar
 * @param direccion - 'asc' o 'desc'
 * @returns Array ordenado
 */
export function ordenarPor<T>(
  array: T[],
  propiedad: keyof T,
  direccion: 'asc' | 'desc' = 'asc'
): T[] {
  return [...array].sort((a, b) => {
    const valorA = a[propiedad];
    const valorB = b[propiedad];
    
    if (valorA < valorB) return direccion === 'asc' ? -1 : 1;
    if (valorA > valorB) return direccion === 'asc' ? 1 : -1;
    return 0;
  });
}


/**
 * Guarda un valor en localStorage
 * @param clave - Clave del storage
 * @param valor - Valor a guardar (se serializa automáticamente)
 */
export function guardarEnStorage(clave: string, valor: any): void {
  try {
    localStorage.setItem(clave, JSON.stringify(valor));
  } catch (error) {
    console.error('Error al guardar en localStorage:', error);
  }
}


/**
 * Obtiene un valor de localStorage
 * @param clave - Clave del storage
 * @param valorPorDefecto - Valor a retornar si no existe
 * @returns Valor parseado o valor por defecto
 */
export function obtenerDeStorage<T>(clave: string, valorPorDefecto?: T): T | null {
  try {
    const item = localStorage.getItem(clave);
    return item ? JSON.parse(item) : valorPorDefecto ?? null;
  } catch (error) {
    console.error('Error al leer de localStorage:', error);
    return valorPorDefecto ?? null;
  }
}


/**
 * Elimina un valor de localStorage
 * @param clave - Clave del storage
 */
export function eliminarDeStorage(clave: string): void {
  try {
    localStorage.removeItem(clave);
  } catch (error) {
    console.error('Error al eliminar de localStorage:', error);
  }
}


/**
 * Limpia todo el localStorage de la aplicación
 */
export function limpiarStorage(): void {
  try {
    // Solo limpia las claves de la aplicación
    Object.values(STORAGE_KEYS).forEach(clave => {
      localStorage.removeItem(clave);
    });
  } catch (error) {
    console.error('Error al limpiar localStorage:', error);
  }
}
