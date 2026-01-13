import React, { useMemo, useRef, useState } from "react";

/**
 * AttendancePage (Employee)
 *
 * Frontend-only mocked attendance page.
 * - Register attendance with optional photo
 * - Mock GPS and IP
 * - 30-day history
 */

type AttendanceType = "check_in" | "check_out";

type AttendanceRecord = {
  id: string;
  type: AttendanceType;
  createdAt: string; // ISO
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  lat?: number;
  lng?: number;
  ip?: string;
  photo?: { name: string; size: number; type: string };
};

type BannerKind = "success" | "error" | "info" | "warning";

type BannerState = { kind: BannerKind; title: string; description?: string };

function uuid() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `att_${Math.random().toString(16).slice(2)}_${Date.now()}`;
}

function rand(min: number, max: number) {
  return Math.random() * (max - min) + min;
}

function mockIp() {
  // TEST-NET-3
  const a = 203;
  const b = 0;
  const c = 113;
  const d = Math.floor(rand(1, 254));
  return `${a}.${b}.${c}.${d}`;
}

function ymd(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

function hm(date = new Date()) {
  return date.toTimeString().slice(0, 5);
}

function formatDate(isoOrYmd: string) {
  const d = isoOrYmd.includes("T") ? new Date(isoOrYmd) : new Date(`${isoOrYmd}T00:00:00`);
  return new Intl.DateTimeFormat("en-US", { year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

function formatDateTime(iso: string) {
  const d = new Date(iso);
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

function toPhotoMeta(file?: File | null) {
  if (!file) return undefined;
  return { name: file.name, size: file.size, type: file.type };
}

function Banner({ kind, title, description, onClose }: BannerState & { onClose?: () => void }) {
  const cls = {
    info: "border-blue-200 bg-blue-50 text-blue-900",
    success: "border-emerald-200 bg-emerald-50 text-emerald-900",
    warning: "border-amber-200 bg-amber-50 text-amber-900",
    error: "border-red-200 bg-red-50 text-red-900",
  }[kind];

  return (
    <div className={`flex items-start gap-3 rounded-lg border p-4 ${cls}`}>
      <div className="min-w-0 flex-1">
        <p className="font-semibold leading-6">{title}</p>
        {description ? <p className="mt-1 text-sm opacity-90">{description}</p> : null}
      </div>
      {onClose ? (
        <button type="button" onClick={onClose} className="rounded-md px-2 py-1 text-sm font-medium hover:bg-white/50">
          Close
        </button>
      ) : null}
    </div>
  );
}

function seedHistory(): AttendanceRecord[] {
  const now = Date.now();
  const daysAgo = (n: number) => new Date(now - n * 24 * 60 * 60 * 1000);

  const r1: AttendanceRecord = {
    id: uuid(),
    type: "check_in",
    createdAt: daysAgo(2).toISOString(),
    date: ymd(daysAgo(2)),
    time: "08:53",
    lat: 40.7128,
    lng: -74.006,
    ip: mockIp(),
  };

  const r2: AttendanceRecord = {
    id: uuid(),
    type: "check_out",
    createdAt: daysAgo(2).toISOString(),
    date: ymd(daysAgo(2)),
    time: "17:38",
    lat: 40.7128,
    lng: -74.006,
    ip: mockIp(),
  };

  return [r1, r2];
}

export default function AttendancePage() {
  const [type, setType] = useState<AttendanceType>("check_in");
  const [photo, setPhoto] = useState<File | null>(null);
  const photoRef = useRef<HTMLInputElement | null>(null);

  const [history, setHistory] = useState<AttendanceRecord[]>(() => seedHistory());
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState<BannerState | null>(null);

  const todayCount = useMemo(() => {
    const t = ymd();
    return history.filter((h) => h.date === t).length;
  }, [history]);

  async function register() {
    setBanner(null);
    setSaving(true);

    try {
      await sleep(650);

      const lat = rand(40.70, 40.75);
      const lng = rand(-74.02, -73.98);

      const record: AttendanceRecord = {
        id: uuid(),
        type,
        createdAt: new Date().toISOString(),
        date: ymd(),
        time: hm(),
        lat: Math.round(lat * 100000) / 100000,
        lng: Math.round(lng * 100000) / 100000,
        ip: mockIp(),
        photo: toPhotoMeta(photo),
      };

      setHistory((prev) => [record, ...prev].slice(0, 60));
      setBanner({
        kind: "success",
        title: "Asistencia registrada (mock)",
        description: `${type === "check_in" ? "Entrada" : "Salida"} a las ${record.time}. IP ${record.ip}.`,
      });

      setPhoto(null);
      if (photoRef.current) photoRef.current.value = "";
    } catch {
      setBanner({ kind: "error", title: "Error al registrar (mock)", description: "Inténtalo de nuevo." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Mi asistencia</h1>
          <p className="mt-1 text-sm text-slate-600">Registra tu entrada y salida laboral (mocked).</p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700">
          Registros de hoy: <span className="font-semibold text-slate-900">{todayCount}</span>
        </div>
      </div>

      {banner ? <Banner {...banner} onClose={() => setBanner(null)} /> : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-1">
          <h2 className="text-sm font-bold uppercase tracking-wide text-slate-700">Registrar asistencia</h2>

          <div className="mt-4">
            <label className="text-sm font-semibold text-slate-900">Tipo</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as AttendanceType)}
              className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
            >
              <option value="check_in">Entrada</option>
              <option value="check_out">Salida</option>
            </select>
          </div>

          <div className="mt-4">
            <label className="text-sm font-semibold text-slate-900">Foto (opcional)</label>
            <input
              ref={photoRef}
              type="file"
              accept="image/*"
              onChange={(e) => setPhoto((e.target.files?.[0] as File) ?? null)}
              className="mt-2 block w-full text-sm text-slate-700 file:mr-4 file:rounded-lg file:border-0 file:bg-slate-900 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-slate-800"
            />
            {photo ? <p className="mt-2 text-xs text-slate-500">Seleccionada: {photo.name}</p> : null}
          </div>

          <button
            type="button"
            onClick={register}
            disabled={saving}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" /> : null}
            Registrar
          </button>

          <p className="mt-3 text-xs text-slate-500">GPS e IP simulados en esta demo.</p>
        </div>

        <div className="space-y-3 lg:col-span-2">
          <h2 className="text-sm font-bold uppercase tracking-wide text-slate-700">Historial de asistencia</h2>

          {history.length ? (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Tipo</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Fecha</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Hora</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Ubicación</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">IP</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Foto</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {history.slice(0, 30).map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 text-sm font-semibold text-slate-900">{r.type === "check_in" ? "Entrada" : "Salida"}</td>
                      <td className="px-4 py-3 text-sm text-slate-700">{formatDate(r.date)}</td>
                      <td className="px-4 py-3 text-sm text-slate-700">{r.time}</td>
                      <td className="px-4 py-3 text-sm text-slate-700">
                        {typeof r.lat === "number" && typeof r.lng === "number" ? (
                          <span className="rounded-md bg-slate-50 px-2 py-1 text-xs">{r.lat}, {r.lng}</span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-700">{r.ip ?? <span className="text-slate-400">—</span>}</td>
                      <td className="px-4 py-3 text-sm text-slate-700">
                        {r.photo ? <span className="text-xs">{r.photo.name}</span> : <span className="text-slate-400">—</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed p-10 text-center">
              <p className="text-sm font-semibold text-slate-900">Sin registros</p>
              <p className="mt-1 text-sm text-slate-600">Registra tu primera entrada/salida.</p>
            </div>
          )}

          <p className="text-xs text-slate-500">Últimos 30 días.</p>
        </div>
      </div>
    </div>
  );
}
