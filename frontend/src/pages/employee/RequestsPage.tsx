import React, { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

/**
 * RequestsPage (Employee)
 *
 * Requirements:
 * - Form to request permission or vacation
 * - Select request type
 * - Validate available balance (mocked)
 * - Attach documents
 * - Send notification to supervisor (simulated)
 * - Show request history
 *
 * Constraints:
 * - Frontend only
 * - No backend changes
 * - No global state changes
 */

type RequestType = "vacation" | "permission";

type RequestStatus = "pending" | "approved" | "rejected";

type AttachmentMeta = {
  name: string;
  size: number;
  type: string;
};

type EmployeeRequest = {
  id: string;
  type: RequestType;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  days: number;
  reason?: string;
  status: RequestStatus;
  createdAt: string; // ISO
  attachments?: AttachmentMeta[];
  supervisorNotified: boolean;
};

type Balance = {
  vacationDaysAvailable: number;
  permissionHoursAvailable: number;
};

function uuid() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `req_${Math.random().toString(16).slice(2)}_${Date.now()}`;
}

function formatDate(isoOrYmd: string, locale: string) {
  const d = isoOrYmd.includes("T") ? new Date(isoOrYmd) : new Date(`${isoOrYmd}T00:00:00`);
  return new Intl.DateTimeFormat(locale, { year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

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

function daysBetweenInclusive(startYmd: string, endYmd: string) {
  const start = new Date(`${startYmd}T00:00:00`);
  const end = new Date(`${endYmd}T00:00:00`);
  const diff = end.getTime() - start.getTime();
  const raw = Math.floor(diff / (24 * 60 * 60 * 1000)) + 1;
  return Number.isFinite(raw) ? raw : 0;
}

function toAttachmentMeta(files?: File[]): AttachmentMeta[] | undefined {
  if (!files?.length) return undefined;
  return files.map((f) => ({ name: f.name, size: f.size, type: f.type }));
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
  const { t } = useTranslation();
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
          {t("common.close")}
        </button>
      ) : null}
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

function StatusPill({ status }: { status: RequestStatus }) {
  const { t } = useTranslation();
  const map: Record<RequestStatus, string> = {
    pending: "bg-amber-50 text-amber-800",
    approved: "bg-emerald-50 text-emerald-700",
    rejected: "bg-red-50 text-red-700",
  };
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${map[status]}`}>{t(`employeeRequests.status.${status}`)}</span>
  );
}

function TypePill({ type }: { type: RequestType }) {
  const { t } = useTranslation();
  return (
    <span
      className={
        "inline-flex rounded-full px-2.5 py-1 text-xs font-semibold " +
        (type === "vacation" ? "bg-indigo-50 text-indigo-700" : "bg-sky-50 text-sky-700")
      }
    >
      {type === "vacation" ? t("employeeRequests.newRequest.vacation") : t("employeeRequests.newRequest.permission")}
    </span>
  );
}

function HistoryTable({ rows }: { rows: EmployeeRequest[] }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === "es" ? "es-ES" : "en-US";

  if (!rows.length) {
    return (
      <div className="rounded-lg border border-dashed p-6 text-center text-sm text-slate-600">{t("employeeRequests.history.empty")}</div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-slate-200">
      <table className="min-w-full divide-y divide-slate-200">
        <thead className="bg-slate-50">
          <tr>
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">{t("employeeRequests.table.type")}</th>
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">{t("employeeRequests.table.period")}</th>
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">{t("employeeRequests.table.days")}</th>
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">{t("employeeRequests.table.status")}</th>
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">{t("employeeRequests.table.attachments")}</th>
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">{t("employeeRequests.table.created")}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 bg-white">
          {rows.map((r) => (
            <tr key={r.id} className="hover:bg-slate-50">
              <td className="px-4 py-3 text-sm">
                <TypePill type={r.type} />
              </td>
              <td className="px-4 py-3 text-sm text-slate-700">
                {formatDate(r.startDate, locale)} — {formatDate(r.endDate, locale)}
              </td>
              <td className="px-4 py-3 text-sm font-semibold text-slate-900">{r.days}</td>
              <td className="px-4 py-3 text-sm">
                <StatusPill status={r.status} />
              </td>
              <td className="px-4 py-3 text-sm text-slate-700">
                {r.attachments?.length ? r.attachments.length : <span className="text-slate-400">—</span>}
              </td>
              <td className="px-4 py-3 text-sm text-slate-700">{formatDateTime(r.createdAt, locale)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// --------------------
// Mock business logic
// --------------------

const INITIAL_BALANCE: Balance = {
  vacationDaysAvailable: 12,
  permissionHoursAvailable: 16,
};

function seedHistory(): EmployeeRequest[] {
  const now = Date.now();
  const d = (daysAgo: number) => new Date(now - 1000 * 60 * 60 * 24 * daysAgo);

  const r1: EmployeeRequest = {
    id: uuid(),
    type: "permission",
    startDate: d(10).toISOString().slice(0, 10),
    endDate: d(10).toISOString().slice(0, 10),
    days: 1,
    reason: "Medical appointment",
    status: "approved",
    createdAt: d(11).toISOString(),
    attachments: [{ name: "receipt.pdf", size: 220_000, type: "application/pdf" }],
    supervisorNotified: true,
  };

  const r2: EmployeeRequest = {
    id: uuid(),
    type: "vacation",
    startDate: d(35).toISOString().slice(0, 10),
    endDate: d(33).toISOString().slice(0, 10),
    days: 3,
    reason: "Family trip",
    status: "pending",
    createdAt: d(36).toISOString(),
    supervisorNotified: true,
  };

  return [r1, r2].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

async function simulateNotifySupervisor(_request: EmployeeRequest): Promise<void> {
  await new Promise<void>((resolve) => setTimeout(resolve, 350));
}

export default function RequestsPage() {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === "es" ? "es-ES" : "en-US";

  const [balance, setBalance] = useState<Balance>(INITIAL_BALANCE);
  const [history, setHistory] = useState<EmployeeRequest[]>(() => seedHistory());

  const [type, setType] = useState<RequestType>("vacation");
  const [startDate, setStartDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [reason, setReason] = useState<string>("");

  const [files, setFiles] = useState<File[]>([]);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [submitStatus, setSubmitStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [submitError, setSubmitError] = useState<string | null>(null);

  const requestedDays = useMemo(() => {
    if (!startDate || !endDate) return 0;
    if (endDate < startDate) return 0;
    return daysBetweenInclusive(startDate, endDate);
  }, [startDate, endDate]);

  const validation = useMemo(() => {
    const errors: string[] = [];

    if (!startDate) errors.push(t("employeeRequests.validation.startRequired"));
    if (!endDate) errors.push(t("employeeRequests.validation.endRequired"));
    if (startDate && endDate && endDate < startDate) errors.push(t("employeeRequests.validation.endBeforeStart"));

    if (requestedDays <= 0) errors.push(t("employeeRequests.validation.invalidRange"));

    if (type === "vacation") {
      if (requestedDays > balance.vacationDaysAvailable) {
        errors.push(t("employeeRequests.validation.insufficientVacation", { count: balance.vacationDaysAvailable }));
      }
    } else {
      const requestedHours = requestedDays * 8;
      if (requestedHours > balance.permissionHoursAvailable) {
        errors.push(t("employeeRequests.validation.insufficientPermission", { count: balance.permissionHoursAvailable }));
      }
    }

    return { ok: errors.length === 0, errors };
  }, [balance.permissionHoursAvailable, balance.vacationDaysAvailable, endDate, requestedDays, startDate, t, type]);

  function onPickFiles(e: React.ChangeEvent<HTMLInputElement>) {
    setFiles(Array.from(e.target.files ?? []));
  }

  function clearFiles() {
    setFiles([]);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitStatus("submitting");
    setSubmitError(null);

    if (!validation.ok) {
      setSubmitStatus("error");
      setSubmitError(validation.errors[0] ?? t("employeeRequests.error.checkForm"));
      return;
    }

    try {
      const req: EmployeeRequest = {
        id: uuid(),
        type,
        startDate,
        endDate,
        days: requestedDays,
        reason: reason.trim() ? reason.trim() : undefined,
        status: "pending",
        createdAt: new Date().toISOString(),
        attachments: toAttachmentMeta(files),
        supervisorNotified: false,
      };

      await simulateNotifySupervisor(req);
      req.supervisorNotified = true;

      setBalance((prev) => {
        if (type === "vacation") {
          return { ...prev, vacationDaysAvailable: Math.max(0, prev.vacationDaysAvailable - requestedDays) };
        }
        const hours = requestedDays * 8;
        return { ...prev, permissionHoursAvailable: Math.max(0, prev.permissionHoursAvailable - hours) };
      });

      setHistory((prev) => [req, ...prev]);

      setReason("");
      clearFiles();
      setSubmitStatus("success");
    } catch (err: any) {
      setSubmitStatus("error");
      setSubmitError(err?.message ?? t("employeeRequests.error.description"));
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">{t("employeeRequests.title")}</h1>
        <p className="text-sm text-slate-600">{t("employeeRequests.subtitle")}</p>
      </div>

      {submitStatus === "success" ? (
        <Banner
          kind="success"
          title={t("employeeRequests.success.title")}
          description={t("employeeRequests.success.description")}
          onClose={() => setSubmitStatus("idle")}
        />
      ) : null}

      {submitStatus === "error" ? (
        <Banner
          kind="error"
          title={t("employeeRequests.error.title")}
          description={submitError ?? t("employeeRequests.error.description")}
          onClose={() => setSubmitStatus("idle")}
        />
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <form onSubmit={onSubmit} className="lg:col-span-2">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">{t("employeeRequests.newRequest.title")}</h2>
                <p className="mt-1 text-sm text-slate-600">{t("employeeRequests.newRequest.subtitle")}</p>
              </div>
              <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">{t("employeeRequests.newRequest.mockBalance")}</div>
            </div>

            <div className="mt-4 space-y-3">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-semibold text-slate-900">{t("employeeRequests.newRequest.balance.vacation")}</span>
                  <span className="text-sm font-semibold text-slate-900">
                    {balance.vacationDaysAvailable} {t("employeeRequests.newRequest.balance.days")}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between gap-3">
                  <span className="text-sm font-semibold text-slate-900">{t("employeeRequests.newRequest.balance.permission")}</span>
                  <span className="text-sm font-semibold text-slate-900">
                    {balance.permissionHoursAvailable} {t("employeeRequests.newRequest.balance.hours")}
                  </span>
                </div>
                <p className="mt-2 text-xs text-slate-500">{t("employeeRequests.newRequest.balance.demoRule")}</p>
              </div>

              <div className="space-y-2">
                <FieldLabel label={t("employeeRequests.newRequest.requestType")} />
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setType("vacation")}
                    className={
                      "rounded-lg border px-3 py-2 text-sm font-semibold " +
                      (type === "vacation"
                        ? "border-indigo-300 bg-indigo-50 text-indigo-900"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50")
                    }
                  >
                    {t("employeeRequests.newRequest.vacation")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setType("permission")}
                    className={
                      "rounded-lg border px-3 py-2 text-sm font-semibold " +
                      (type === "permission"
                        ? "border-sky-300 bg-sky-50 text-sky-900"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50")
                    }
                  >
                    {t("employeeRequests.newRequest.permission")}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                  <FieldLabel label={t("employeeRequests.newRequest.start")} />
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200"
                  />
                </div>
                <div className="space-y-2">
                  <FieldLabel label={t("employeeRequests.newRequest.end")} />
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200"
                  />
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-700">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-semibold">{t("employeeRequests.newRequest.duration")}</span>
                  <span className="font-semibold">{requestedDays || 0} {t("employeeRequests.newRequest.balance.days")}</span>
                </div>
              </div>

              <div className="space-y-2">
                <FieldLabel label={t("employeeRequests.newRequest.attachments.label")} hint={t("employeeRequests.newRequest.attachments.optional")} />
                <input
                  ref={fileRef}
                  type="file"
                  multiple
                  onChange={onPickFiles}
                  className="block w-full cursor-pointer rounded-lg border border-slate-200 bg-white text-sm text-slate-700 file:mr-3 file:rounded-md file:border-0 file:bg-slate-900 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-slate-800"
                />

                {files.length ? (
                  <div className="rounded-lg border border-slate-200 bg-white p-3">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-semibold text-slate-900">
                        {t("employeeRequests.newRequest.attachments.selected", { count: files.length })}
                      </p>
                      <button type="button" onClick={clearFiles} className="text-sm font-semibold text-slate-700 hover:underline">
                        {t("employeeRequests.newRequest.attachments.remove")}
                      </button>
                    </div>
                    <ul className="mt-2 space-y-1">
                      {files.map((f) => (
                        <li key={f.name} className="flex items-center justify-between gap-3 text-sm text-slate-700">
                          <span className="truncate">{f.name}</span>
                          <span className="shrink-0 text-xs text-slate-500">{Math.ceil(f.size / 1024)} KB</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">{t("employeeRequests.newRequest.attachments.none")}</p>
                )}
              </div>

              <div className="space-y-2">
                <FieldLabel label={t("employeeRequests.newRequest.reason.label")} hint={t("employeeRequests.newRequest.reason.optional")} />
                <textarea
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  rows={3}
                  placeholder={t("employeeRequests.newRequest.reason.placeholder")}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200"
                />
              </div>

              {!validation.ok ? (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                  <p className="font-semibold">{t("employeeRequests.newRequest.review.title")}</p>
                  <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
                    {validation.errors.slice(0, 4).map((e) => (
                      <li key={e}>{e}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <div className="pt-1">
                <LoadingButton type="submit" loading={submitStatus === "submitting"} disabled={!validation.ok} className="w-full">
                  {t("employeeRequests.newRequest.submit")}
                </LoadingButton>
                <p className="mt-2 text-xs text-slate-500">{t("employeeRequests.success.description")}</p>
              </div>
            </div>
          </div>
        </form>

        <section className="lg:col-span-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">{t("employeeRequests.history.title")}</h2>
                <p className="mt-1 text-sm text-slate-600">{t("employeeRequests.history.subtitle")}</p>
              </div>
              <div className="text-xs text-slate-500">{t("employeeRequests.history.total", { count: history.length })}</div>
            </div>

            <div className="mt-4">
              <HistoryTable rows={history} />
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
            <p className="font-semibold">{t("employeeRequests.notes.title")}</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600">
              <li>{t("employeeRequests.notes.items.mocked")}</li>
              <li>{t("employeeRequests.notes.items.attachments")}</li>
              <li>{t("employeeRequests.notes.items.constraints")}</li>
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}
