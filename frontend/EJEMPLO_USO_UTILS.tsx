/**
 * EJEMPLO: Cómo Usar los Nuevos Utils en el Frontend
 * 
 * Este archivo muestra ejemplos prácticos de uso.
 * No es parte del código funcional, es solo para aprendizaje.
 * 
 * NOTA: Estos son ejemplos de pseudocódigo. No todos los componentes
 * están completamente funcionales. Úsalos como referencia de cómo
 * integrar los utils en tus componentes reales.
 */

// =============================================================================
// 📅 FORMATEO DE FECHAS
// =============================================================================

// NOTA: En producción, importa solo lo que necesites una sola vez
// import { formatearFecha, formatearMoneda, formatearNombre, truncarTexto, ordenarPor } from '@/utils';
// import { ESTADOS_SOLICITUD, BADGE_COLORS_USUARIO, LABELS_ESTADOS_SOLICITUD, STORAGE_KEYS } from '@/constants/app';

// ❌ ANTES: Código repetido en cada componente
function ComponenteAntes() {
  const fecha = new Date();
  const fechaFormateada = fecha.toLocaleDateString('es-ES');
  
  return <div>{fechaFormateada}</div>;
}

// ✅ DESPUÉS: Usando helper reutilizable
// Recuerda: formatearFecha viene de @/utils
function ComponenteDespues() {
  const fecha = new Date();
  
  return (
    <div>
      {/* Formato corto */}
      {/* <p>{formatearFecha(fecha)}</p>  */}  {/* "01/01/2026" */}
      
      {/* Formato largo */}
      {/* <p>{formatearFecha(fecha, 'larga')}</p>  */}  {/* "01 de enero de 2026, 14:30" */}
      
      {/* Formato relativo */}
      {/* <p>{formatearFecha(fecha, 'relativa')}</p>  */}  {/* "hace 2 horas" */}
    </div>
  );
}


// =============================================================================
// 💰 FORMATEO DE MONEDA
// =============================================================================

function TablaEmpleados({ empleados }: { empleados: Array<{ id: number; nombre: string; apellido: string; salario: number }> }) {
  // Recuerda: formatearNombre viene de @/utils
  return (
    <table>
      <tbody>
        {empleados.map((emp) => (
          <tr key={emp.id}>
            <td>{emp.nombre} {emp.apellido}</td>
            <td>{/* formatearMoneda(emp.salario) */} {emp.salario}</td>  {/* "$1,234.56" */}
          </tr>
        ))}
      </tbody>
    </table>
  );
}


// =============================================================================
// ✅ VALIDACIÓN DE FORMULARIOS
// =============================================================================

// Recuerda: Importar estas funciones en tu componente real
// import { validarEmail, validarPassword, validarRequerido } from '@/utils';
// import { useState } from 'react';

// Ejemplo de cómo validar en un formulario
function FormularioRegistroEjemplo() {
  // type FormularioRegistro = {
  //   email: string;
  //   password: string;
  //   errores: Record<string, string>;
  // };
  
  // const [email, setEmail] = useState('');
  // const [password, setPassword] = useState('');
  // const [errores, setErrores] = useState<Record<string, string>>({});
  
  // const validarFormulario = () => {
  //   const nuevosErrores: Record<string, string> = {};
  //   
  //   // Validar email
  //   const errorEmail = validarEmail(email);
  //   if (errorEmail !== true) {
  //     nuevosErrores.email = errorEmail;
  //   }
  //   
  //   // Validar password
  //   const errorPassword = validarPassword(password);
  //   if (errorPassword !== true) {
  //     nuevosErrores.password = errorPassword;
  //   }
  //   
  //   setErrores(nuevosErrores);
  //   return Object.keys(nuevosErrores).length === 0;
  // };
  
  // const handleSubmit = (e: React.FormEvent) => {
  //   e.preventDefault();
  //   
  //   if (validarFormulario()) {
  //     // Enviar formulario...
  //   }
  // };
  
  return (
    <form>
      {/* <div>
        <input 
          type="email" 
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        {errores.email && <span className="error">{errores.email}</span>}
      </div>
      
      <div>
        <input 
          type="password" 
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {errores.password && <span className="error">{errores.password}</span>}
      </div>
      
      <button type="submit">Registrar</button> */}
    </form>
  );
}


// =============================================================================
// 🔍 BÚSQUEDA CON DEBOUNCE
// =============================================================================

// Recuerda: import { debounce } from '@/utils';
// import { useEffect } from 'react';

// Mock de función de búsqueda
// const buscarEnAPI = async (query: string) => {
//   console.log('Buscando:', query);
// };

// ❌ ANTES: Búsqueda sin debounce (hace una petición por cada tecla)
function BusquedaAntes() {
  // const [query, setQuery] = useState('');
  
  // useEffect(() => {
  //   buscarEnAPI(query);  // Se ejecuta en cada tecla ❌
  // }, [query]);
  
  // return <input onChange={(e) => setQuery(e.target.value)} />;
  return <div>Ver comentario arriba para el código</div>;
}

// ✅ DESPUÉS: Con debounce (espera 500ms después de que el usuario deje de escribir)
function BusquedaDespues() {
  // const [query, setQuery] = useState('');
  
  // // Crear función con debounce fuera del render
  // useEffect(() => {
  //   const buscarDebounced = debounce((q: string) => {
  //     buscarEnAPI(q);
  //   }, 500);
  //   
  //   if (query) {
  //     buscarDebounced(query);  // Solo se ejecuta después de 500ms sin escribir ✅
  //   }
  // }, [query]);
  
  // return <input onChange={(e) => setQuery(e.target.value)} />;
  return <div>Ver comentario arriba para el código</div>;
}


// =============================================================================
// 📋 COPIAR AL PORTAPAPELES
// =============================================================================

// import { copiarAlPortapapeles } from '@/utils';

function CodigoInvitacionEjemplo({ codigo = 'ABC123' }: { codigo?: string }) {
  // const handleCopiar = async () => {
  //   await copiarAlPortapapeles(codigo);
  //   alert('¡Código copiado!');
  // };
  
  return (
    <div>
      <span>{codigo}</span>
      {/* <button onClick={handleCopiar}>📋 Copiar</button> */}
    </div>
  );
}


// =============================================================================
// 🎨 BADGES CON COLORES SEGÚN ESTADO
// =============================================================================

// import { ESTADOS_SOLICITUD, BADGE_COLORS_SOLICITUD, LABELS_ESTADOS_SOLICITUD } from '@/constants/app';

function BadgeEstadoEjemplo({ estado = 'PENDIENTE' }: { estado?: string }) {
  // En un componente real, importarías y usarías las constantes
  const estadoLabels: Record<string, string> = {
    PENDIENTE: 'Pendiente',
    APROBADA: 'Aprobada',
    RECHAZADA: 'Rechazada',
  };
  
  const label = estadoLabels[estado] || estado;
  
  return (
    <span className={`badge badge-${estado.toLowerCase()}`}>
      {label}
    </span>
  );
}

// Uso:
function ListaSolicitudesEjemplo({ solicitudes = [] }: { solicitudes?: Array<{ id: number; descripcion: string; estado: string }> }) {
  return (
    <div>
      {solicitudes.map((sol) => (
        <div key={sol.id}>
          <span>{sol.descripcion}</span>
          <BadgeEstadoEjemplo estado={sol.estado} />
        </div>
      ))}
    </div>
  );
}


// =============================================================================
// 🗂️ AGRUPAR DATOS
// =============================================================================

// import { agruparPor } from '@/utils';

function EmpleadosPorDepartamentoEjemplo({ 
  empleados = [] 
}: { 
  empleados?: Array<{ id: number; nombre: string; departamento: string }> 
}) {
  // En un componente real
  // const porDepartamento = agruparPor(empleados, 'departamento');
  
  // Para este ejemplo, agrupamos manualmente
  const porDepartamento: Record<string, typeof empleados> = {};
  empleados.forEach(emp => {
    if (!porDepartamento[emp.departamento]) {
      porDepartamento[emp.departamento] = [];
    }
    porDepartamento[emp.departamento].push(emp);
  });
  
  return (
    <div>
      {Object.entries(porDepartamento).map(([depto, emps]) => (
        <div key={depto}>
          <h3>{depto} ({emps.length})</h3>
          <ul>
            {emps.map((emp) => (
              <li key={emp.id}>{emp.nombre}</li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}


// =============================================================================
// 💾 LOCAL STORAGE
// =============================================================================

// import { guardarEnStorage, obtenerDeStorage, limpiarStorage } from '@/utils';
// import { STORAGE_KEYS } from '@/constants/app';

// Guardar preferencias del usuario
function guardarPreferenciasEjemplo(tema: string, idioma: string) {
  // guardarEnStorage(STORAGE_KEYS.THEME, tema);
  // guardarEnStorage(STORAGE_KEYS.LANGUAGE, idioma);
  console.log(`Preferencias guardadas: tema=${tema}, idioma=${idioma}`);
}

// Obtener preferencias
function cargarPreferenciasEjemplo() {
  // const tema = obtenerDeStorage(STORAGE_KEYS.THEME, 'light');
  // const idioma = obtenerDeStorage(STORAGE_KEYS.LANGUAGE, 'es');
  // return { tema, idioma };
  return { tema: 'light', idioma: 'es' };
}

// Al cerrar sesión
function cerrarSesionEjemplo() {
  // limpiarStorage();  // Limpia todos los datos de la app
  console.log('Sesión cerrada');
}


// =============================================================================
// 📊 EJEMPLO COMPLETO: Tabla de Empleados
// =============================================================================

// En tu código real, importarías de una sola vez al principio:
// import { 
//   formatearFecha, 
//   formatearMoneda, 
//   formatearNombre,
//   truncarTexto,
//   ordenarPor 
// } from '@/utils';
// import { ESTADOS_USUARIO, BADGE_COLORS_USUARIO } from '@/constants/app';

interface Empleado {
  id: number;
  nombre: string;
  apellido: string;
  email: string;
  salario: number;
  fechaIngreso: string;
  estado: string;
  bio: string;
}

function TablaEmpleadosCompletaEjemplo({ empleados }: { empleados: Empleado[] }) {
  // En un componente real:
  // const empleadosOrdenados = ordenarPor(empleados, 'fechaIngreso', 'desc');
  
  const empleadosOrdenados = [...empleados].sort((a, b) => 
    new Date(b.fechaIngreso).getTime() - new Date(a.fechaIngreso).getTime()
  );
  
  return (
    <table className="tabla-empleados">
      <thead>
        <tr>
          <th>Nombre</th>
          <th>Email</th>
          <th>Salario</th>
          <th>Ingreso</th>
          <th>Estado</th>
          <th>Biografía</th>
        </tr>
      </thead>
      <tbody>
        {empleadosOrdenados.map((emp) => (
          <tr key={emp.id}>
            <td>{emp.apellido}, {emp.nombre}</td>
            <td>{emp.email}</td>
            <td>{/* formatearMoneda(emp.salario) */} ${emp.salario}</td>
            <td>{/* formatearFecha(emp.fechaIngreso, 'relativa') */} {emp.fechaIngreso}</td>
            <td>
              <span className={`badge ${emp.estado.toLowerCase()}`}>
                {emp.estado}
              </span>
            </td>
            <td title={emp.bio}>
              {/* truncarTexto(emp.bio, 50) */}
              {emp.bio.substring(0, 50)}{emp.bio.length > 50 ? '...' : ''}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}


// =============================================================================
// 💡 LECCIONES CLAVE
// =============================================================================
/**
 * 1. REUTILIZACIÓN
 *    - No escribas la misma lógica dos veces
 *    - Crea funciones en /utils y úsalas en todos lados
 * 
 * 2. CONSTANTES
 *    - Nunca pongas strings directamente en el código
 *    - Usa constantes: ESTADOS_SOLICITUD.PENDIENTE
 * 
 * 3. TIPADO
 *    - TypeScript te ayuda a evitar errores
 *    - Las funciones de utils están todas tipadas
 * 
 * 4. PERFORMANCE
 *    - Usa debounce para búsquedas
 *    - Usa throttle para scroll events
 * 
 * 5. USER EXPERIENCE
 *    - Formateo consistente de fechas/monedas
 *    - Validaciones claras y útiles
 *    - Feedback inmediato al usuario
 */

export {};
