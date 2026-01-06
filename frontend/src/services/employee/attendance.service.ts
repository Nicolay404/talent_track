/**
 * Servicio de Asistencia (Empleado)
 *
 * - Implementación con datos simulados (in-memory).
 * - API basada en Promesas para imitar llamadas HTTP.
 * - Preparado para migrar a una API real (reemplazar el provider por `apiClient`).
 */

export type AttendanceType = "check_in" | "check_out";

export type GeoPoint = {
  lat: number;
  lng: number;
  accuracy?: number;
};

export type AttendancePhotoMeta = {
  name: string;
  size: number;
  type: string;
};

export type AttendanceRecord = {
  id: string;
  type: AttendanceType;
  timestamp: string; // ISO
  geo?: GeoPoint;
  ip?: string;
  note?: string;
  photos?: AttendancePhotoMeta[];
};

export type RegisterAttendancePayload = {
  type: AttendanceType;
  note?: string;
  geo?: GeoPoint;
  ip?: string;
  photos?: File[];
};

export type GetAttendanceHistoryParams = {
  /** Cantidad de días hacia atrás. Default: 30 */
  days?: number;
  /** Ordenamiento por timestamp. Default: desc */
  sort?: "asc" | "desc";
};

// ---------------------------
// Utilidades internas
// ---------------------------

function sleep(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

function uuid() {
  // `crypto.randomUUID()` no existe en algunos entornos antiguos.
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `att_${Math.random().toString(16).slice(2)}_${Date.now()}`;
}

function toPhotoMeta(files?: File[]): AttendancePhotoMeta[] | undefined {
  if (!files?.length) return undefined;
  return files.map((f) => ({ name: f.name, size: f.size, type: f.type }));
}

function withinLastDays(iso: string, days: number) {
  const t = new Date(iso).getTime();
  const now = Date.now();
  const ms = days * 24 * 60 * 60 * 1000;
  return now - t <= ms;
}

function sortByTimestamp(rows: AttendanceRecord[], order: "asc" | "desc") {
  rows.sort((a, b) => {
    const ta = new Date(a.timestamp).getTime();
    const tb = new Date(b.timestamp).getTime();
    return order === "asc" ? ta - tb : tb - ta;
  });
}

// ---------------------------
// Store simulado (in-memory)
// ---------------------------

let STORE: AttendanceRecord[] = seed();

function seed(): AttendanceRecord[] {
  // Semilla: algunos registros recientes para que la UI no salga vacía.
  const now = new Date();
  const mk = (daysAgo: number, type: AttendanceType): AttendanceRecord => {
    const d = new Date(now);
    d.setDate(d.getDate() - daysAgo);
    d.setHours(type === "check_in" ? 9 : 18, type === "check_in" ? 5 : 10, 0, 0);

    return {
      id: uuid(),
      type,
      timestamp: d.toISOString(),
      ip: `10.0.${(daysAgo % 9) + 1}.${(daysAgo % 200) + 10}`,
      geo: { lat: -12.046374 + daysAgo * 0.0001, lng: -77.042793 + daysAgo * 0.0001, accuracy: 25 },
      note: daysAgo % 7 === 0 ? "Registro generado (demo)" : undefined,
    };
  };

  const sample: AttendanceRecord[] = [];
  for (let i = 0; i < 8; i++) {
    sample.push(mk(i * 2, "check_in"));
    sample.push(mk(i * 2, "check_out"));
  }

  // Orden desc por defecto
  sortByTimestamp(sample, "desc");
  return sample;
}

/**
 * Utilidad de desarrollo: sobrescribe el store en memoria.
 * (No usar en producción; sirve para pruebas manuales / storybook, etc.)
 */
export function __setAttendanceStoreForDev(records: AttendanceRecord[]) {
  STORE = Array.isArray(records) ? records.slice() : [];
}

/**
 * Utilidad de desarrollo: reinicia el store a la semilla.
 */
export function __resetAttendanceStoreForDev() {
  STORE = seed();
}

// ---------------------------
// API pública
// ---------------------------

/**
 * Registra la asistencia (simulado).
 *
 * En una implementación real:
 * - POST /attendance
 * - enviar geo/ip/note/fotos (multipart/form-data si hay archivos)
 */
export async function registerAttendance(payload: RegisterAttendancePayload): Promise<AttendanceRecord> {
  // Simular latencia de red
  await sleep(450);

  // Validación mínima (ampliable)
  if (!payload?.type) throw new Error("El tipo de asistencia es requerido.");

  const record: AttendanceRecord = {
    id: uuid(),
    type: payload.type,
    timestamp: new Date().toISOString(),
    geo: payload.geo,
    ip: payload.ip,
    note: payload.note,
    photos: toPhotoMeta(payload.photos),
  };

  STORE = [record, ...STORE];
  return record;
}

/**
 * Obtiene el historial de asistencia (simulado).
 *
 * En una implementación real:
 * - GET /attendance?days=30
 */
export async function getAttendanceHistory(params: GetAttendanceHistoryParams = {}): Promise<AttendanceRecord[]> {
  await sleep(350);

  const days = typeof params.days === "number" ? params.days : 30;
  const sort = params.sort ?? "desc";

  // Filtrar y devolver
  const rows = STORE.filter((r) => withinLastDays(r.timestamp, days));
  sortByTimestamp(rows, sort);

  return rows;
}

// ---------------------------
// Nota: listo para API real
// ---------------------------
//
// Para conectarlo a backend real luego, reemplaza el STORE por llamadas a `apiClient`:
//
// import { apiClient } from "../apiClient";
// export async function registerAttendance(payload: RegisterAttendancePayload) {
//   const form = new FormData();
//   ...
//   return apiClient.post("/employee/attendance", form);
// }
//
// export async function getAttendanceHistory(params: GetAttendanceHistoryParams = {}) {
//   return apiClient.get("/employee/attendance", { params });
// }
