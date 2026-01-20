import React, { useMemo, useState, useEffect } from "react";
import documentsService, { Documento } from "../../services/employee/documents.service";

/**
 * DocumentsPage (Employee)
 */

type NotificationKind = "info" | "success" | "warning" | "error";
type DocStatus = "valid" | "expired" | "missing";

type Notification = {
  id: string;
  kind: NotificationKind;
  title: string;
  description?: string;
  createdAt: string; // ISO
  read: boolean;
};

function formatDateTime(iso: string) {
  const d = new Date(iso);
  return new Intl.DateTimeFormat("es-ES", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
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
  const styles: Record<NotificationKind, string> = {
    info: "border-blue-200 bg-blue-50 text-blue-900",
    success: "border-emerald-200 bg-emerald-50 text-emerald-900",
    warning: "border-amber-200 bg-amber-50 text-amber-900",
    error: "border-red-200 bg-red-50 text-red-900",
  };

  return (
    <div className={`flex items-start gap-3 rounded-lg border p-4 ${styles[kind]}`}>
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

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<Documento[]>([]);
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState<Notification[]>([]);

  const [banner, setBanner] = useState<null | { kind: NotificationKind; title: string; description?: string }>(null);
  const [downloadingId, setDownloadingId] = useState<string | number | null>(null);

  useEffect(() => {
    fetchDocuments();
  }, []);

  async function fetchDocuments() {
    setLoading(true);
    try {
        const data = await documentsService.getMyDocuments();
        setDocuments(data);
    } catch (error) {
        console.error("Error fetching documents:", error);
        setBanner({ kind: "error", title: "Error", description: "No se pudieron cargar los documentos." });
    } finally {
        setLoading(false);
    }
  }

  const groups = useMemo(() => {
    return {
      personal: documents.filter((d) => d.categoria?.toLowerCase() === "personal"),
      labor: documents.filter((d) => d.categoria?.toLowerCase() === "laboral"),
    };
  }, [documents]);

  const unreadCount = useMemo(() => notifications.filter((n) => !n.read).length, [notifications]);

  async function onDownload(doc: Documento) {
    if (!doc.archivo) {
      setBanner({ kind: "warning", title: "Sin archivo", description: "Este documento no tiene un archivo cargado aun." });
      return;
    }

    setDownloadingId(doc.id);
    try {
      const fullUrl = documentsService.getDownloadUrl(doc.archivo);
      const link = document.createElement('a');
      link.href = fullUrl;
      link.setAttribute('download', doc.nombre || 'documento');
      link.setAttribute('target', '_blank');
      document.body.appendChild(link);
      link.click();
      link.remove();
      
      setBanner({ kind: "success", title: "Descarga iniciada", description: `Iniciando descarga de: ${doc.nombre}` });
    } catch {
      setBanner({ kind: "error", title: "Error en descarga", description: "Ocurrió un error al intentar descargar el archivo." });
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

  function DocTable({ rows }: { rows: Documento[] }) {
    if (!rows.length) return <EmptyState title="Sin documentos" description="No hay items en esta categoría." />;

    return (
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Documento</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Estado</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Subido el</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {rows.map((d) => (
              <tr key={d.id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <div className="text-sm font-semibold text-slate-900">{d.nombre}</div>
                  {d.descripcion ? <div className="mt-1 text-xs text-slate-600">{d.descripcion}</div> : null}
                </td>
                <td className="px-4 py-3 text-sm">
                  <StatusPill status={d.es_valido ? 'valid' : 'missing'} />
                </td>
                <td className="px-4 py-3 text-sm text-slate-700">
                  {d.fecha_subida ? formatDateTime(d.fecha_subida) : <span className="text-slate-400">—</span>}
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => onDownload(d)}
                    disabled={!d.archivo || downloadingId === d.id}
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
