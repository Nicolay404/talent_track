import React, { useMemo, useState, useEffect } from "react";
import documentsService, { Documento } from "../../services/employee/documents.service";
import { useTranslation } from "react-i18next";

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

function formatDateTime(iso: string, locale: string) {
  const d = new Date(iso);
  return new Intl.DateTimeFormat(locale, {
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
  const { t } = useTranslation();
  const styles: Record<NotificationKind, string> = {
    info: "border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-900/20 text-blue-900 dark:text-blue-200",
    success: "border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-900 dark:text-emerald-200",
    warning: "border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/20 text-amber-900 dark:text-amber-200",
    error: "border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 text-red-900 dark:text-red-200",
  };

  return (
    <div className={`flex items-start gap-3 rounded-lg border p-4 ${styles[kind]}`}>
      <div className="min-w-0 flex-1">
        <p className="font-semibold leading-6">{title}</p>
        {description ? <p className="mt-1 text-sm opacity-90">{description}</p> : null}
      </div>
      {onClose ? (
        <button type="button" onClick={onClose} className="rounded-md px-2 py-1 text-sm font-medium hover:bg-white/50 dark:hover:bg-white/10">
          {t('employeeDocuments.banner.close')}
        </button>
      ) : null}
    </div>
  );
}

function SectionTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div>
      <h1 className="text-xl font-bold text-slate-900 dark:text-white">{title}</h1>
      {subtitle ? <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{subtitle}</p> : null}
    </div>
  );
}

function StatusPill({ status }: { status: DocStatus }) {
  const { t } = useTranslation();
  const map: Record<DocStatus, string> = {
    valid: "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    expired: "bg-amber-50 dark:bg-amber-500/10 text-amber-800 dark:text-amber-400",
    missing: "bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400",
  };
  const labels: Record<DocStatus, string> = {
    valid: t('employeeDocuments.status.valid'),
    expired: t('employeeDocuments.status.expired'),
    missing: t('employeeDocuments.status.missing'),
  };
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${map[status]}`}>{labels[status]}</span>;
}

function EmptyState({ title, description }: { title: string; description?: string }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 p-10 text-center bg-white dark:bg-slate-900/50">
      <p className="text-sm font-semibold text-slate-900 dark:text-white">{title}</p>
      {description ? <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{description}</p> : null}
    </div>
  );
}

export default function DocumentsPage() {
  const { t, i18n } = useTranslation();
  const [documents, setDocuments] = useState<Documento[]>([]);
  const [loading, setLoading] = useState(true);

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
      setBanner({
        kind: "error",
        title: t('employeeDocuments.messages.errorTitle'),
        description: t('employeeDocuments.messages.errorLoading')
      });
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


  async function onDownload(doc: Documento) {
    if (!doc.archivo) {
      setBanner({
        kind: "warning",
        title: t('employeeDocuments.messages.noFileTitle'),
        description: t('employeeDocuments.messages.noFile')
      });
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

      setBanner({
        kind: "success",
        title: t('employeeDocuments.messages.downloadStartedTitle'),
        description: t('employeeDocuments.messages.downloadStarted', { name: doc.nombre })
      });
    } catch {
      setBanner({
        kind: "error",
        title: t('employeeDocuments.messages.errorDownloadTitle'),
        description: t('employeeDocuments.messages.downloadError')
      });
    } finally {
      setDownloadingId(null);
    }
  }

  function DocTable({ rows }: { rows: Documento[] }) {
    if (!rows.length) return <EmptyState title={t('employeeDocuments.messages.emptyTitle')} description={t('employeeDocuments.table.empty')} />;

    return (
      <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
        <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800">
          <thead className="bg-slate-50 dark:bg-slate-800/50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">{t('employeeDocuments.table.document')}</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">{t('employeeDocuments.table.status')}</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">{t('employeeDocuments.table.uploadedAt')}</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {rows.map((d) => (
              <tr key={d.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                <td className="px-4 py-3">
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">{d.nombre}</div>
                  {d.descripcion ? <div className="mt-1 text-xs text-slate-600 dark:text-slate-400">{d.descripcion}</div> : null}
                </td>
                <td className="px-4 py-3 text-sm">
                  <StatusPill status={d.es_valido ? 'valid' : 'missing'} />
                </td>
                <td className="px-4 py-3 text-sm text-slate-700 dark:text-slate-300">
                  {d.fecha_subida ? formatDateTime(d.fecha_subida, i18n.language) : <span className="text-slate-400 dark:text-slate-600">—</span>}
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => onDownload(d)}
                    disabled={!d.archivo || downloadingId === d.id}
                    className={
                      "inline-flex items-center justify-center rounded-lg px-3 py-2 text-sm font-semibold " +
                      "bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white disabled:cursor-not-allowed disabled:opacity-60 transition-colors"
                    }
                  >
                    {downloadingId === d.id ? t('employeeDocuments.table.downloading') : t('employeeDocuments.table.download')}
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
    <div className="mx-auto w-full max-w-5xl space-y-8 px-4 py-6 text-slate-900 dark:text-slate-100 min-h-screen">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <SectionTitle title={t('employeeDocuments.title')} subtitle={t('employeeDocuments.subtitle')} />
      </div>

      {banner ? <Banner {...banner} onClose={() => setBanner(null)} /> : null}

      <div>
        <h2 className="mb-4 text-lg font-bold text-slate-900 dark:text-slate-100">{t('employeeDocuments.sections.labor')}</h2>
        <DocTable rows={groups.labor} />
      </div>

      <div>
        <h2 className="mb-4 text-lg font-bold text-slate-900 dark:text-slate-100">{t('employeeDocuments.sections.personal')}</h2>
        <DocTable rows={groups.personal} />
      </div>
    </div>
  );
}
