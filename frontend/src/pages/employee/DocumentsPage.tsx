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
          Close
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
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${map[status]}`}>{status}</span>;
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
      name: "National ID",
      description: "Identity document.",
      fileName: "id_card.pdf",
      uploadedAt: d(40),
      status: "valid",
    },
    {
      id: uuid(),
      category: "personal",
      name: "Proof of address",
      description: "Utility bill or official certificate.",
      fileName: "address_proof.pdf",
      uploadedAt: d(130),
      status: "expired",
    },
    {
      id: uuid(),
      category: "labor",
      name: "Employment contract",
      description: "Signed contract.",
      fileName: "contract_signed.pdf",
      uploadedAt: d(200),
      status: "valid",
    },
    {
      id: uuid(),
      category: "labor",
      name: "Confidentiality agreement",
      description: "NDA.",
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
      title: "Document expiring",
      description: "Your proof of address is older than 3 months. Please upload an updated document.",
      createdAt: d(2),
      read: false,
    },
    {
      id: uuid(),
      kind: "info",
      title: "New labor document required",
      description: "Please review and upload the signed NDA.",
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
  a.download = doc.fileName ?? "document.txt";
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
      setBanner({ kind: "warning", title: "No file available", description: "This document has no file uploaded yet." });
      return;
    }

    setDownloadingId(doc.id);
    try {
      await mockDownload(doc);
      setBanner({ kind: "success", title: "Download started (mock)", description: `Downloading: ${doc.fileName}` });
    } catch {
      setBanner({ kind: "error", title: "Download failed (mock)", description: "Please try again." });
    } finally {
      setDownloadingId(null);
    }
  }

  function markAllAsRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setBanner({ kind: "info", title: "Notifications marked as read" });
  }

  function toggleRead(id: string) {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: !n.read } : n)));
  }

  function DocTable({ rows }: { rows: EmployeeDocument[] }) {
    if (!rows.length) return <EmptyState title="No documents" description="No items in this category." />;

    return (
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Document</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Status</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Uploaded</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">File</th>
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
                    {downloadingId === d.id ? "Downloading…" : "Download"}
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
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <SectionTitle title="Documents" subtitle="Your personal and labor documents (mocked)." />

        <div className="flex flex-wrap items-center gap-2">
          <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700">
            Unread notifications: <span className="font-semibold text-slate-900">{unreadCount}</span>
          </div>
          <button
            type="button"
            onClick={markAllAsRead}
            className="rounded-lg bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-200"
          >
            Mark all as read
          </button>
        </div>
      </div>

      {banner ? <Banner {...banner} onClose={() => setBanner(null)} /> : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wide text-slate-700">Personal</h2>
            <div className="mt-2">
              <DocTable rows={groups.personal} />
            </div>
          </div>

          <div>
            <h2 className="text-sm font-bold uppercase tracking-wide text-slate-700">Labor</h2>
            <div className="mt-2">
              <DocTable rows={groups.labor} />
            </div>
          </div>
        </div>

        <aside className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wide text-slate-700">Notifications</h2>
            <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">{notifications.length}</span>
          </div>

          <div className="mt-3 space-y-2">
            {notifications.length ? (
              notifications
                .slice()
                .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                .map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => toggleRead(n.id)}
                    className={
                      "w-full rounded-lg border p-3 text-left transition " +
                      (n.read ? "border-slate-200 bg-white" : "border-slate-200 bg-slate-50")
                    }
                    title="Click to toggle read/unread"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900">{n.title}</p>
                        {n.description ? <p className="mt-1 text-xs text-slate-600">{n.description}</p> : null}
                        <p className="mt-2 text-xs text-slate-500">{formatDateTime(n.createdAt)}</p>
                      </div>
                      <span
                        className={
                          "inline-flex rounded-full px-2 py-1 text-xs font-semibold " +
                          (n.kind === "success"
                            ? "bg-emerald-50 text-emerald-700"
                            : n.kind === "warning"
                              ? "bg-amber-50 text-amber-800"
                              : n.kind === "error"
                                ? "bg-red-50 text-red-700"
                                : "bg-blue-50 text-blue-900")
                        }
                      >
                        {n.read ? "read" : "new"}
                      </span>
                    </div>
                  </button>
                ))
            ) : (
              <EmptyState title="No notifications" description="You're all caught up." />
            )}
          </div>

          <p className="mt-4 text-xs text-slate-500">
            Tip: Clicking a notification toggles read/unread (mock behavior).
          </p>
        </aside>
      </div>
    </div>
  );
}
