/**
 * Validadores reutilizables
 * 
 * Funciones para validar datos en formularios y entradas del usuario.
 */

import { VALIDACIONES } from '../constants/app';

/**
 * Valida un email
 * @param email - Email a validar
 * @returns true si es válido, mensaje de error si no
 */
export function validarEmail(email: string): true | string {
  if (!email) {
    return 'El email es requerido';
  }
  
  if (!VALIDACIONES.EMAIL_PATTERN.test(email)) {
    return 'Email inválido';
  }
  
  if (email.length > VALIDACIONES.MAX_EMAIL_LENGTH) {
    return `El email no puede exceder ${VALIDACIONES.MAX_EMAIL_LENGTH} caracteres`;
  }
  
  return true;
}


/**
 * Valida una contraseña
 * @param password - Contraseña a validar
 * @returns true si es válida, mensaje de error si no
 */
export function validarPassword(password: string): true | string {
  if (!password) {
    return 'La contraseña es requerida';
  }
  
  if (password.length < VALIDACIONES.MIN_PASSWORD_LENGTH) {
    return `La contraseña debe tener al menos ${VALIDACIONES.MIN_PASSWORD_LENGTH} caracteres`;
  }
  
  if (password.length > VALIDACIONES.MAX_PASSWORD_LENGTH) {
    return `La contraseña no puede exceder ${VALIDACIONES.MAX_PASSWORD_LENGTH} caracteres`;
  }
  
  // Validar que tenga al menos una letra y un número
  if (!/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
    return 'La contraseña debe contener letras y números';
  }
  
  return true;
}


/**
 * Valida que dos contraseñas coincidan
 * @param password - Contraseña
 * @param confirmPassword - Confirmación de contraseña
 * @returns true si coinciden, mensaje de error si no
 */
export function validarPasswordsCoinciden(
  password: string,
  confirmPassword: string
): true | string {
  if (password !== confirmPassword) {
    return 'Las contraseñas no coinciden';
  }
  return true;
}


/**
 * Valida un nombre
 * @param nombre - Nombre a validar
 * @returns true si es válido, mensaje de error si no
 */
export function validarNombre(nombre: string): true | string {
  if (!nombre || !nombre.trim()) {
    return 'El nombre es requerido';
  }
  
  if (nombre.length < VALIDACIONES.MIN_NOMBRE_LENGTH) {
    return `El nombre debe tener al menos ${VALIDACIONES.MIN_NOMBRE_LENGTH} caracteres`;
  }
  
  if (nombre.length > VALIDACIONES.MAX_NOMBRE_LENGTH) {
    return `El nombre no puede exceder ${VALIDACIONES.MAX_NOMBRE_LENGTH} caracteres`;
  }
  
  return true;
}


/**
 * Valida un rango de fechas
 * @param fechaInicio - Fecha de inicio
 * @param fechaFin - Fecha de fin
 * @returns true si es válido, mensaje de error si no
 */
export function validarRangoFechas(
  fechaInicio: Date | string,
  fechaFin: Date | string
): true | string {
  const inicio = typeof fechaInicio === 'string' ? new Date(fechaInicio) : fechaInicio;
  const fin = typeof fechaFin === 'string' ? new Date(fechaFin) : fechaFin;
  
  if (isNaN(inicio.getTime()) || isNaN(fin.getTime())) {
    return 'Fechas inválidas';
  }
  
  if (fin < inicio) {
    return 'La fecha de fin debe ser posterior a la fecha de inicio';
  }
  
  return true;
}


/**
 * Valida el tamaño de un archivo
 * @param archivo - Archivo a validar
 * @param maxSizeMB - Tamaño máximo en MB
 * @returns true si es válido, mensaje de error si no
 */
export function validarTamanioArchivo(
  archivo: File,
  maxSizeMB: number = VALIDACIONES.MAX_FILE_SIZE_MB
): true | string {
  const maxBytes = maxSizeMB * 1024 * 1024;
  
  if (archivo.size > maxBytes) {
    return `El archivo no puede exceder ${maxSizeMB} MB`;
  }
  
  return true;
}


/**
 * Valida el tipo de un archivo
 * @param archivo - Archivo a validar
 * @param tiposPermitidos - Array de tipos MIME permitidos
 * @returns true si es válido, mensaje de error si no
 */
export function validarTipoArchivo(
  archivo: File,
  tiposPermitidos: string[]
): true | string {
  if (!tiposPermitidos.includes(archivo.type)) {
    return 'Tipo de archivo no permitido';
  }
  
  return true;
}


/**
 * Valida un número de teléfono
 * @param telefono - Teléfono a validar
 * @returns true si es válido, mensaje de error si no
 */
export function validarTelefono(telefono: string): true | string {
  if (!telefono) {
    return 'El teléfono es requerido';
  }
  
  if (!VALIDACIONES.TELEFONO_PATTERN.test(telefono)) {
    return 'Teléfono inválido';
  }
  
  return true;
}


/**
 * Valida que un campo no esté vacío
 * @param valor - Valor a validar
 * @param nombreCampo - Nombre del campo (para el mensaje de error)
 * @returns true si no está vacío, mensaje de error si lo está
 */
export function validarRequerido(valor: any, nombreCampo: string = 'campo'): true | string {
  if (valor === null || valor === undefined || valor === '') {
    return `El ${nombreCampo} es requerido`;
  }
  
  if (typeof valor === 'string' && !valor.trim()) {
    return `El ${nombreCampo} es requerido`;
  }
  
  return true;
}


/**
 * Valida un número dentro de un rango
 * @param valor - Número a validar
 * @param min - Valor mínimo
 * @param max - Valor máximo
 * @returns true si está en el rango, mensaje de error si no
 */
export function validarRangoNumerico(
  valor: number,
  min: number,
  max: number
): true | string {
  if (isNaN(valor)) {
    return 'Debe ser un número válido';
  }
  
  if (valor < min || valor > max) {
    return `Debe estar entre ${min} y ${max}`;
  }
  
  return true;
}
