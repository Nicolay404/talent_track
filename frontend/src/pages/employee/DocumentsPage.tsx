import React, { useMemo, useState } from "react";

/**
 * DocumentsPage (Employee)
 *
 * Requirements:
 * - List personal and labor documents
 * - Download files (mock)
 * - View notifications
 *
 * Constraints:
 * - Frontend only
 * - No backend changes
 * - No global state changes
 */

type DocumentCategory = "personal" | "labor";

type DocStatus = "valid" | "expired" | "missing";

type EmployeeDocument = {
  id: string;
  category: DocumentCategory;
  name: string;
  description?: string;
  fileName?: string;
  uploadedAt?: string; // ISO
  status: DocStatus;
};

type NotificationKind = "info" | "success" | "warning" | "error";

type Notification = {
  id: string;
  kind: NotificationKind;
  title: string;
  description?: string;
  createdAt: string; // ISO
  read: boolean;
};

function uuid() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `doc_${Math.random().toString(16).slice(2)}_${Date.now()}`;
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

// --------------------
// Reusable UI bits
// --------------------

type BannerProps = {
  kind: NotificationKind;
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

function StatusPill({ status }: { status: DocStatus }) {
  const map: Record<DocStatus, string> = {
    valid: "bg-emerald-50 text-emerald-700",
    expired: "bg-amber-50 text-amber-800",
    missing: "bg-red-50 text-red-700",
  };
  const labels: Record<DocStatus, string> = {
    valid: "Vigente",
    expired: "Vencido",
    missing: "Pendiente",
  };
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${map[status]}`}>{labels[status]}</span>;
}

function EmptyState({ title, description }: { title: string; description?: string }) {
  return (
    <div className="rounded-xl border border-dashed p-10 text-center">
      <p className="text-sm font-semibold text-slate-900">{title}</p>
      {description ? <p className="mt-1 text-sm text-slate-600">{description}</p> : null}
    </div>
  );
}

// --------------------
// Mock data
// --------------------

function seedDocuments(): EmployeeDocument[] {
  const now = Date.now();
  const d = (daysAgo: number) => new Date(now - 1000 * 60 * 60 * 24 * daysAgo).toISOString();

  return [
    {
      id: uuid(),
      category: "personal",
      name: "DNI / Identificación",
      description: "Documento de identidad.",
      fileName: "dni_scan.pdf",
      uploadedAt: d(40),
      status: "valid",
    },
    {
      id: uuid(),
      category: "personal",
      name: "Comprobante de domicilio",
      description: "Recibo de luz, agua o teléfono.",
      fileName: "recibo_luz.pdf",
      uploadedAt: d(130),
      status: "expired",
    },
    {
      id: uuid(),
      category: "labor",
      name: "Contrato de Trabajo",
      description: "Contrato firmado.",
      fileName: "contrato_firmado.pdf",
      uploadedAt: d(200),
      status: "valid",
    },
    {
      id: uuid(),
      category: "labor",
      name: "Acuerdo de Confidencialidad",
      description: "NDA firmado.",
      status: "missing",
    },
  ];
}

function seedNotifications(): Notification[] {
  const now = Date.now();
  const d = (daysAgo: number) => new Date(now - 1000 * 60 * 60 * 24 * daysAgo).toISOString();

  return [
    {
      id: uuid(),
      kind: "warning",
      title: "Documento por vencer",
      description: "Tu comprobante de domicilio tiene más de 3 meses. Por favor actualízalo.",
      createdAt: d(2),
      read: false,
    },
    {
      id: uuid(),
      kind: "info",
      title: "Nuevo documento laboral requerido",
      description: "Por favor revisa y firma el acuerdo de confidencialidad.",
      createdAt: d(12),
      read: true,
    },
  ];
}

async function mockDownload(doc: EmployeeDocument) {
  await sleep(650);
  // simulate a download by creating a small blob
  const content = `Mock download for: ${doc.name}\nFile: ${doc.fileName ?? "(no file)"}\nGenerated: ${new Date().toISOString()}\n`;
  const blob = new Blob([content], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = doc.fileName ?? "documento.txt";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function DocumentsPage() {
  const [documents] = useState<EmployeeDocument[]>(() => seedDocuments());
  const [notifications, setNotifications] = useState<Notification[]>(() => seedNotifications());

  const [banner, setBanner] = useState<null | { kind: NotificationKind; title: string; description?: string }>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const groups = useMemo(() => {
    return {
      personal: documents.filter((d) => d.category === "personal"),
      labor: documents.filter((d) => d.category === "labor"),
    };
  }, [documents]);

  const unreadCount = useMemo(() => notifications.filter((n) => !n.read).length, [notifications]);

  async function onDownload(doc: EmployeeDocument) {
    if (!doc.fileName) {
      setBanner({ kind: "warning", title: "Sin archivo", description: "Este documento no tiene un archivo cargado aun." });
      return;
    }

    setDownloadingId(doc.id);
    try {
      await mockDownload(doc);
      setBanner({ kind: "success", title: "Descarga iniciada (mock)", description: `Descargando: ${doc.fileName}` });
    } catch {
      setBanner({ kind: "error", title: "Error en descarga (mock)", description: "Inténtalo de nuevo." });
    } finally {
      setDownloadingId(null);
    }
  }

  function markAllAsRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setBanner({ kind: "info", title: "Notificaciones marcadas como leídas" });
  }

  function toggleRead(id: string) {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: !n.read } : n)));
  }

  function DocTable({ rows }: { rows: EmployeeDocument[] }) {
    if (!rows.length) return <EmptyState title="Sin documentos" description="No hay items en esta categoría." />;

    return (
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Documento</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Estado</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Subido el</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Archivo</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {rows.map((d) => (
              <tr key={d.id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <div className="text-sm font-semibold text-slate-900">{d.name}</div>
                  {d.description ? <div className="mt-1 text-xs text-slate-600">{d.description}</div> : null}
                </td>
                <td className="px-4 py-3 text-sm">
                  <StatusPill status={d.status} />
                </td>
                <td className="px-4 py-3 text-sm text-slate-700">
                  {d.uploadedAt ? formatDateTime(d.uploadedAt) : <span className="text-slate-400">—</span>}
                </td>
                <td className="px-4 py-3 text-sm text-slate-700">
                  {d.fileName ?? <span className="text-slate-400">—</span>}
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => onDownload(d)}
                    disabled={!d.fileName || downloadingId === d.id}
                    className={
                      "inline-flex items-center justify-center rounded-lg px-3 py-2 text-sm font-semibold " +
                      "bg-slate-900 text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
                    }
                  >
                    {downloadingId === d.id ? "Descargando…" : "Descargar documento"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 px-4 py-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <SectionTitle title="Mis documentos" subtitle="Gestiona y descarga tus documentos laborales y personales." />

        {unreadCount > 0 ? (
           <button onClick={markAllAsRead} className="text-sm font-medium text-slate-600 hover:text-slate-900 hover:underline">
             Marcar notificaciones como leídas
           </button>
        ) : null}
      </div>

      {banner ? <Banner {...banner} onClose={() => setBanner(null)} /> : null}

      {notifications.length > 0 && (
         <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
           <h3 className="text-sm font-bold text-blue-900">Notificaciones</h3>
           <ul className="mt-2 space-y-2">
             {notifications.map(n => (
               <li key={n.id} className={`flex items-start justify-between gap-2 text-sm ${n.read ? 'opacity-60' : ''}`}>
                 <span className={n.kind === 'warning' ? 'text-amber-700 font-medium' : 'text-blue-800'}>
                    • {n.title}: {n.description}
                 </span>
                 {!n.read && (
                   <button onClick={() => toggleRead(n.id)} className="text-xs text-blue-600 hover:underline shrink-0">
                     Marcar leído
                   </button>
                 )}
               </li>
             ))}
           </ul>
         </div>
      )}

      <div>
        <h2 className="mb-4 text-lg font-bold text-slate-900">Descargar mis documentos laborales</h2>
        <DocTable rows={groups.labor} />
      </div>

      <div>
        <h2 className="mb-4 text-lg font-bold text-slate-900">Documentos Personales</h2>
        <DocTable rows={groups.personal} />
      </div>
    </div>
  );
}
