import React, { useMemo, useRef, useState } from "react";

/**
 * TasksPage (Employee)
 *
 * Features:
 * - Task panel with list of activities
 * - Change task status (pending / completed)
 * - Filters by status and date
 * - Comments and file attachments
 * - Progress percentage per task
 *
 * Constraints:
 * - Mock data only
 * - Do not alter backend or global state
 */

type TaskStatus = "pendiente" | "completada";

type TaskAttachment = {
  name: string;
  size: number;
  type: string;
};

type TaskComment = {
  id: string;
  createdAt: string; // ISO
  author: "yo" | "supervisor";
  message: string;
  attachments?: TaskAttachment[];
};

type EmployeeTask = {
  id: string;
  title: string;
  description?: string;
  dueDate: string; // YYYY-MM-DD
  status: TaskStatus;
  progress: number; // 0..100
  tags?: string[];
  createdAt: string; // ISO
  comments: TaskComment[];
};

function uuid() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `tsk_${Math.random().toString(16).slice(2)}_${Date.now()}`;
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function formatDate(isoOrYmd: string) {
  const d = isoOrYmd.includes("T") ? new Date(isoOrYmd) : new Date(`${isoOrYmd}T00:00:00`);
  return new Intl.DateTimeFormat("es-PE", { year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

function formatDateTime(iso: string) {
  const d = new Date(iso);
  return new Intl.DateTimeFormat("es-PE", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

function todayYmd() {
  return new Date().toISOString().slice(0, 10);
}

function toAttachmentMeta(files?: File[]): TaskAttachment[] | undefined {
  if (!files?.length) return undefined;
  return files.map((f) => ({ name: f.name, size: f.size, type: f.type }));
}

function sameOrAfter(a: string, b: string) {
  // compare YYYY-MM-DD strings safely
  return a >= b;
}

function sameOrBefore(a: string, b: string) {
  return a <= b;
}

// --------------------
// Reusable UI bits
// --------------------

type BannerProps = {
  kind: "success" | "error" | "info" | "warning";
  title: string;
  description?: string;
  onClose?: () => void;
};

function Banner({ kind, title, description, onClose }: BannerProps) {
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
          Cerrar
        </button>
      ) : null}
    </div>
  );
}

function SectionTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div>
      <h1 className="text-xl font-bold text-slate-900">{title}</h1>
      {subtitle ? <p className="mt-1 text-sm text-slate-600">{subtitle}</p> : null}
    </div>
  );
}

function FieldLabel({ label, hint }: { label: string; hint?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <label className="text-sm font-semibold text-slate-900">{label}</label>
      {hint ? <span className="text-xs text-slate-500">{hint}</span> : null}
    </div>
  );
}

type LoadingButtonProps = {
  loading?: boolean;
  children: React.ReactNode;
  className?: string;
  type?: "button" | "submit";
  onClick?: () => void;
  disabled?: boolean;
};

function LoadingButton({ loading, children, className, type = "button", onClick, disabled }: LoadingButtonProps) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={
        "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold " +
        "bg-slate-900 text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60 " +
        (className ?? "")
      }
    >
      {loading ? (
        <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
      ) : null}
      {children}
    </button>
  );
}

function StatusPill({ status }: { status: TaskStatus }) {
  const map: Record<TaskStatus, string> = {
    pendiente: "bg-amber-50 text-amber-800",
    completada: "bg-emerald-50 text-emerald-700",
  };
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${map[status]}`}>{status}</span>;
}

function ProgressBar({ value }: { value: number }) {
  const v = clamp(Math.round(value), 0, 100);
  return (
    <div className="w-full">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-700">Progreso</span>
        <span className="text-xs font-semibold text-slate-900">{v}%</span>
      </div>
      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className={"h-full rounded-full " + (v >= 100 ? "bg-emerald-500" : v >= 60 ? "bg-indigo-500" : "bg-amber-500")}
          style={{ width: `${v}%` }}
        />
      </div>
    </div>
  );
}

// --------------------
// Mock data
// --------------------

function seedTasks(): EmployeeTask[] {
  const now = Date.now();
  const d = (daysAgo: number) => new Date(now - 1000 * 60 * 60 * 24 * daysAgo);
  const ymd = (daysFromNow: number) => new Date(now + 1000 * 60 * 60 * 24 * daysFromNow).toISOString().slice(0, 10);

  return [
    {
      id: uuid(),
      title: "Actualizar datos del perfil",
      description: "Verifica tu información de contacto y adjunta un documento de identificación actualizado.",
      dueDate: ymd(3),
      status: "pendiente",
      progress: 40,
      tags: ["perfil", "documentación"],
      createdAt: d(2).toISOString(),
      comments: [
        {
          id: uuid(),
          createdAt: d(2).toISOString(),
          author: "supervisor",
          message: "Por favor actualiza tu número de teléfono y adjunta tu nuevo documento de identidad.",
        },
      ],
    },
    {
      id: uuid(),
      title: "Completar capacitación de seguridad",
      description: "Revisa los videos de capacitación y completa el cuestionario.",
      dueDate: ymd(10),
      status: "pendiente",
      progress: 70,
      tags: ["capacitación"],
      createdAt: d(6).toISOString(),
      comments: [],
    },
    {
      id: uuid(),
      title: "Enviar reporte mensual de asistencia",
      description: "Confirma tus marcaciones y reporta cualquier registro faltante.",
      dueDate: ymd(-2),
      status: "completada",
      progress: 100,
      tags: ["asistencia"],
      createdAt: d(25).toISOString(),
      comments: [
        {
          id: uuid(),
          createdAt: d(20).toISOString(),
          author: "yo",
          message: "Reporte enviado. Todos los registros se ven correctos.",
          attachments: [{ name: "reporte_asistencia.pdf", size: 184_220, type: "application/pdf" }],
        },
      ],
    },
  ];
}

// --------------------
// Page
// --------------------

type DateFilterPreset = "cualquiera" | "vencidas" | "hoy" | "proximos7";

type Filters = {
  status: "todas" | TaskStatus;
  datePreset: DateFilterPreset;
  from?: string;
  to?: string;
};

function matchesDateFilter(task: EmployeeTask, filters: Filters) {
  const due = task.dueDate;
  const today = todayYmd();

  if (filters.datePreset === "cualquiera") {
    // Optional custom range
    if (filters.from && !sameOrAfter(due, filters.from)) return false;
    if (filters.to && !sameOrBefore(due, filters.to)) return false;
    return true;
  }

  if (filters.datePreset === "vencidas") return due < today;
  if (filters.datePreset === "hoy") return due === today;
  if (filters.datePreset === "proximos7") {
    const next7 = new Date(Date.now() + 1000 * 60 * 60 * 24 * 7).toISOString().slice(0, 10);
    return due >= today && due <= next7;
  }

  return true;
}

function TaskCard({
  task,
  onToggleStatus,
  onUpdateProgress,
  onAddComment,
}: {
  task: EmployeeTask;
  onToggleStatus: (id: string) => void;
  onUpdateProgress: (id: string, progress: number) => void;
  onAddComment: (id: string, input: { message: string; files?: File[] }) => Promise<void>;
}) {
  const [comment, setComment] = useState("");
  const [commentFiles, setCommentFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);
  const filesRef = useRef<HTMLInputElement | null>(null);

  const canSubmit = comment.trim().length > 0 || commentFiles.length > 0;

  async function submit() {
    if (!canSubmit || saving) return;
    setSaving(true);
    try {
      await onAddComment(task.id, { message: comment.trim() || "(adjunto)", files: commentFiles });
      setComment("");
      setCommentFiles([]);
      if (filesRef.current) filesRef.current.value = "";
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate text-base font-bold text-slate-900">{task.title}</h3>
            <StatusPill status={task.status} />
          </div>
          {task.description ? <p className="mt-1 text-sm text-slate-600">{task.description}</p> : null}
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-600">
            <span className="rounded-md bg-slate-50 px-2 py-1">Vence: {formatDate(task.dueDate)}</span>
            <span className="rounded-md bg-slate-50 px-2 py-1">Creada: {formatDateTime(task.createdAt)}</span>
            {task.tags?.map((t) => (
              <span key={t} className="rounded-md bg-slate-100 px-2 py-1 text-slate-700">
                #{t}
              </span>
            ))}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleStatus(task.id)}
            className={
              "rounded-lg px-3 py-2 text-sm font-semibold " +
              (task.status === "completada"
                ? "bg-slate-100 text-slate-800 hover:bg-slate-200"
                : "bg-emerald-600 text-white hover:bg-emerald-500")
            }
          >
            Marcar como completado
          </button>
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-slate-200 p-3">
          <ProgressBar value={task.progress} />
          <div className="mt-3">
            <FieldLabel label="Ajustar progreso" hint="0–100" />
            <input
              type="range"
              min={0}
              max={100}
              value={task.progress}
              onChange={(e) => onUpdateProgress(task.id, clamp(Number(e.target.value), 0, 100))}
              className="mt-2 w-full accent-slate-900"
            />
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 p-3">
          <FieldLabel label="Comentarios" hint={`${task.comments.length} en total`} />

          <div className="mt-3 space-y-3">
            {task.comments.length ? (
              <div className="max-h-48 space-y-2 overflow-auto rounded-md border border-slate-100 bg-slate-50 p-2">
                {task.comments
                  .slice()
                  .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
                  .map((c) => (
                    <div key={c.id} className="rounded-md bg-white p-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs font-semibold text-slate-900">{c.author === "yo" ? "Tú" : "Supervisor"}</div>
                        <div className="text-xs text-slate-500">{formatDateTime(c.createdAt)}</div>
                      </div>
                      <p className="mt-1 text-sm text-slate-700">{c.message}</p>
                      {c.attachments?.length ? (
                        <div className="mt-2 flex flex-wrap gap-2">
                          {c.attachments.map((a) => (
                            <span
                              key={a.name}
                              className="inline-flex items-center rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-700"
                              title={`${a.type} • ${Math.round(a.size / 1024)} KB`}
                            >
                              {a.name}
                            </span>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  ))}
              </div>
            ) : (
              <div className="rounded-md border border-dashed p-4 text-center text-sm text-slate-600">Aún no hay comentarios.</div>
            )}

            <div className="grid gap-2">
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={3}
                className="w-full rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                placeholder="Escribe un comentario…"
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <input
                  ref={filesRef}
                  type="file"
                  multiple
                  onChange={(e) => setCommentFiles(Array.from(e.target.files ?? []))}
                  className="block w-full max-w-[340px] text-sm text-slate-700 file:mr-4 file:rounded-lg file:border-0 file:bg-slate-900 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-slate-800"
                />

                <LoadingButton loading={saving} disabled={!canSubmit} onClick={submit} className="min-w-[160px]">
                  Agregar comentario
                </LoadingButton>
              </div>

              {commentFiles.length ? <p className="text-xs text-slate-500">Se seleccionaron {commentFiles.length} archivo(s).</p> : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function TasksPage() {
  const [tasks, setTasks] = useState<EmployeeTask[]>(() => seedTasks());
  const [filters, setFilters] = useState<Filters>({ status: "todas", datePreset: "cualquiera" });

  const [banner, setBanner] = useState<null | { kind: BannerProps["kind"]; title: string; description?: string }>(null);

  const visibleTasks = useMemo(() => {
    return tasks
      .filter((t) => (filters.status === "todas" ? true : t.status === filters.status))
      .filter((t) => matchesDateFilter(t, filters))
      .slice()
      .sort((a, b) => {
        // Pendientes primero, luego por fecha de vencimiento ascendente
        if (a.status !== b.status) return a.status === "pendiente" ? -1 : 1;
        return a.dueDate.localeCompare(b.dueDate);
      });
  }, [tasks, filters]);

  const summary = useMemo(() => {
    const total = tasks.length;
    const completadas = tasks.filter((t) => t.status === "completada").length;
    const pendientes = total - completadas;
    const progresoPromedio = total ? Math.round(tasks.reduce((acc, t) => acc + t.progress, 0) / total) : 0;
    return { total, completadas, pendientes, progresoPromedio };
  }, [tasks]);

  async function simulateSupervisorNotification(taskTitle: string) {
    // purely simulated
    await new Promise((r) => setTimeout(r, 550));
    setBanner({
      kind: "info",
      title: "Supervisor notificado (simulado)",
      description: `Se envió una notificación sobre: ${taskTitle}`,
    });
  }

  function toggleStatus(id: string) {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const nextStatus: TaskStatus = t.status === "completada" ? "pendiente" : "completada";
        const nextProgress = nextStatus === "completada" ? 100 : clamp(t.progress, 0, 99);
        // Fire and forget simulation
        void simulateSupervisorNotification(t.title);
        return { ...t, status: nextStatus, progress: nextProgress };
      })
    );
  }

  function updateProgress(id: string, progress: number) {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const p = clamp(progress, 0, 100);
        const status: TaskStatus = p >= 100 ? "completada" : "pendiente";
        return { ...t, progress: p, status };
      })
    );
  }

  async function addComment(taskId: string, input: { message: string; files?: File[] }) {
    // mock delay
    await new Promise((r) => setTimeout(r, 450));

    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== taskId) return t;
        const c: TaskComment = {
          id: uuid(),
          createdAt: new Date().toISOString(),
          author: "yo",
          message: input.message,
          attachments: toAttachmentMeta(input.files),
        };
        return { ...t, comments: [...t.comments, c] };
      })
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <SectionTitle title="Mis tareas" subtitle="Gestiona tus actividades asignadas (simulado)." />

        <div className="grid w-full gap-3 sm:w-auto sm:grid-cols-2">
          <div>
            <FieldLabel label="Estado" />
            <select
              value={filters.status}
              onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value as Filters["status"] }))}
              className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
            >
              <option value="todas">Todas</option>
              <option value="pendiente">Pendientes</option>
              <option value="completada">Completadas</option>
            </select>
          </div>

          <div>
            <FieldLabel label="Fecha" />
            <select
              value={filters.datePreset}
              onChange={(e) =>
                setFilters((p) => ({
                  ...p,
                  datePreset: e.target.value as DateFilterPreset,
                }))
              }
              className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
            >
              <option value="cualquiera">Cualquiera</option>
              <option value="vencidas">Vencidas</option>
              <option value="hoy">Vencen hoy</option>
              <option value="proximos7">Próximos 7 días</option>
            </select>
          </div>
        </div>
      </div>

      {filters.datePreset === "cualquiera" ? (
        <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2">
          <div>
            <FieldLabel label="Últimos 30 días" hint="Opcional" />
            <input
              type="date"
              value={filters.from ?? ""}
              onChange={(e) => setFilters((p) => ({ ...p, from: e.target.value || undefined }))}
              className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
            />
          </div>
          <div>
            <FieldLabel label="Registrar asistencia" hint="Opcional" />
            <input
              type="date"
              value={filters.to ?? ""}
              onChange={(e) => setFilters((p) => ({ ...p, to: e.target.value || undefined }))}
              className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <p className="text-xs text-slate-500">Últimos 30 días.</p>
          </div>
        </div>
      ) : null}

      {banner ? <Banner {...banner} onClose={() => setBanner(null)} /> : null}

      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-4">
        <div className="rounded-lg bg-slate-50 p-3">
          <p className="text-xs font-semibold text-slate-600">Últimos 30 días</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">{summary.total}</p>
        </div>
        <div className="rounded-lg bg-slate-50 p-3">
          <p className="text-xs font-semibold text-slate-600">Historial de asistencia</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">{summary.pendientes}</p>
        </div>
        <div className="rounded-lg bg-slate-50 p-3">
          <p className="text-xs font-semibold text-slate-600">Permisos y vacaciones</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">{summary.completadas}</p>
        </div>
        <div className="rounded-lg bg-slate-50 p-3">
          <p className="text-xs font-semibold text-slate-600">Mi asistencia</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">{summary.progresoPromedio}%</p>
        </div>
      </div>

      <div className="grid gap-4">
        {visibleTasks.length ? (
          visibleTasks.map((t) => (
            <TaskCard
              key={t.id}
              task={t}
              onToggleStatus={toggleStatus}
              onUpdateProgress={updateProgress}
              onAddComment={addComment}
            />
          ))
        ) : (
          <div className="rounded-xl border border-dashed p-10 text-center">
            <p className="text-sm font-semibold text-slate-900">No se encontraron tareas</p>
            <p className="mt-1 text-sm text-slate-600">Últimos 30 días</p>
          </div>
        )}
      </div>
    </div>
  );
}
