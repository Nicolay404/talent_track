import React, { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

/**
 * ProfilePage (Employee)
 *
 * Requirements:
 * - Update personal data
 * - Validate inputs
 * - Attach documents
 * - Simulate notification to HR
 *
 * Constraints:
 * - Frontend only
 * - No backend changes
 * - No global state changes
 */

type NotificationKind = "info" | "success" | "warning" | "error";

type BannerState = {
  kind: NotificationKind;
  title: string;
  description?: string;
};

type AttachmentMeta = {
  name: string;
  size: number;
  type: string;
};

type ProfileForm = {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  birthDate: string; // YYYY-MM-DD
};

function uuid() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `prf_${Math.random().toString(16).slice(2)}_${Date.now()}`;
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

function toAttachmentMeta(files?: File[]): AttachmentMeta[] | undefined {
  if (!files?.length) return undefined;
  return files.map((f) => ({ name: f.name, size: f.size, type: f.type }));
}

function isValidEmail(s: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());
}

function isValidPhone(s: string) {
  // Loose validation: digits + common separators
  const v = s.trim();
  if (v.length < 7) return false;
  return /^[0-9+()\-\s.]+$/.test(v);
}

function calcAge(birthDateYmd: string) {
  const d = new Date(`${birthDateYmd}T00:00:00`);
  if (Number.isNaN(d.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
  return age;
}

// --------------------
// Reusable UI bits
// --------------------

type BannerProps = BannerState & { onClose?: () => void };

function Banner({ kind, title, description, onClose }: BannerProps) {
  const { t } = useTranslation();
  const cls = {
    info: "border-blue-200 bg-blue-50 text-blue-900 dark:border-blue-900 dark:bg-blue-900/30 dark:text-blue-100",
    success: "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-900/30 dark:text-emerald-100",
    warning: "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-900/30 dark:text-amber-100",
    error: "border-red-200 bg-red-50 text-red-900 dark:border-red-900 dark:bg-red-900/30 dark:text-red-100",
  }[kind];

  return (
    <div className={`flex items-start gap-3 rounded-lg border p-4 ${cls}`}>
      <div className="min-w-0 flex-1">
        <p className="font-semibold leading-6">{title}</p>
        {description ? <p className="mt-1 text-sm opacity-90">{description}</p> : null}
      </div>
      {onClose ? (
        <button type="button" onClick={onClose} className="rounded-md px-2 py-1 text-sm font-medium hover:bg-white/50 dark:hover:bg-white/10">
          {t('employeeProfile.action.close')}
        </button>
      ) : null}
    </div>
  );
}

function SectionTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div>
      <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">{title}</h1>
      {subtitle ? <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{subtitle}</p> : null}
    </div>
  );
}

function FieldLabel({ label, hint }: { label: string; hint?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <label className="text-sm font-semibold text-slate-900 dark:text-slate-200">{label}</label>
      {hint ? <span className="text-xs text-slate-500 dark:text-slate-400">{hint}</span> : null}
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
        "bg-slate-900 text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-60 " +
        (className ?? "")
      }
    >
      {loading ? (
        <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white dark:border-slate-900/30 dark:border-t-slate-900" />
      ) : null}
      {children}
    </button>
  );
}

function InlineError({ children }: { children: React.ReactNode }) {
  return <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">{children}</p>;
}

// --------------------
// Mock initial profile
// --------------------

function seedProfile(): ProfileForm {
  const now = new Date();
  const y = now.getFullYear() - 26;
  const birthDate = new Date(y, 4, 15).toISOString().slice(0, 10);

  return {
    fullName: "Alejandro Empleado",
    email: "alex.empleado@empresa.com",
    phone: "+51 987 654 321",
    address: "Av. Principal 123, Lima",
    emergencyContactName: "Valeria Empleado",
    emergencyContactPhone: "+51 987 654 000",
    birthDate,
  };
}

export default function ProfilePage() {
  const { t } = useTranslation();
  const [form, setForm] = useState<ProfileForm>(() => seedProfile());
  const [saving, setSaving] = useState(false);

  const [attachments, setAttachments] = useState<File[]>([]);
  const filesRef = useRef<HTMLInputElement | null>(null);

  const [banner, setBanner] = useState<BannerState | null>(null);

  const errors = useMemo(() => {
    const e: Partial<Record<keyof ProfileForm, string>> = {};

    if (!form.fullName.trim()) e.fullName = t('employeeProfile.error.required.fullName');
    if (!form.email.trim()) e.email = t('employeeProfile.error.required.email');
    else if (!isValidEmail(form.email)) e.email = t('employeeProfile.error.format.email');

    if (!form.phone.trim()) e.phone = t('employeeProfile.error.required.phone');
    else if (!isValidPhone(form.phone)) e.phone = t('employeeProfile.error.format.phone');

    if (!form.address.trim()) e.address = t('employeeProfile.error.required.address');

    if (!form.emergencyContactName.trim()) e.emergencyContactName = t('employeeProfile.error.required.contactName');

    if (!form.emergencyContactPhone.trim()) e.emergencyContactPhone = t('employeeProfile.error.required.contactPhone');
    else if (!isValidPhone(form.emergencyContactPhone)) e.emergencyContactPhone = t('employeeProfile.error.format.phone');

    if (!form.birthDate) e.birthDate = t('employeeProfile.error.required.birthDate');
    else {
      const age = calcAge(form.birthDate);
      if (age === null) e.birthDate = t('employeeProfile.error.date.invalid');
      else if (age < 16) e.birthDate = t('employeeProfile.error.date.minAge');
      else if (age > 90) e.birthDate = t('employeeProfile.error.date.check');
    }

    return e;
  }, [form, t]);

  const hasErrors = Object.keys(errors).length > 0;

  async function simulateNotifyHR(payload: { profile: ProfileForm; attachments?: AttachmentMeta[] }) {
    // purely simulated notification
    await sleep(700);
    // include a fake ticket number
    const ticket = uuid().slice(0, 8).toUpperCase();
    setBanner({
      kind: "info",
      title: t('employeeProfile.success.notified'),
      description: t('employeeProfile.success.sent', { ticket, count: payload.attachments?.length ?? 0 }),
    });
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBanner(null);

    if (hasErrors) {
      setBanner({ kind: "error", title: t('employeeProfile.error.fix') });
      return;
    }

    setSaving(true);
    try {
      // mock save
      await sleep(800);

      const meta = toAttachmentMeta(attachments);
      await simulateNotifyHR({ profile: form, attachments: meta });

      setBanner({ kind: "success", title: t('employeeProfile.success.updated'), description: t('employeeProfile.success.saved') });

      // clear attachments after submission
      setAttachments([]);
      if (filesRef.current) filesRef.current.value = "";
    } catch {
      setBanner({ kind: "error", title: t('employeeProfile.error.save'), description: t('employeeProfile.error.tryAgain') });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 px-4 py-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <SectionTitle
          title={t('employeeProfile.title')}
          subtitle={t('employeeProfile.subtitle')}
        />
      </div>

      {banner ? <Banner {...banner} onClose={() => setBanner(null)} /> : null}

      <form onSubmit={onSubmit} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <FieldLabel label={t('employeeProfile.field.fullName')} />
            <input
              value={form.fullName}
              onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
              className="mt-2 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-slate-400 dark:focus:border-slate-500 focus:outline-none"
              placeholder={t('employeeProfile.field.fullNamePlaceholder')}
            />
            {errors.fullName ? <InlineError>{errors.fullName}</InlineError> : null}
          </div>

          <div>
            <FieldLabel label={t('employeeProfile.field.email')} />
            <input
              value={form.email}
              onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              className="mt-2 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-slate-400 dark:focus:border-slate-500 focus:outline-none"
              placeholder={t('employeeProfile.field.emailPlaceholder')}
            />
            {errors.email ? <InlineError>{errors.email}</InlineError> : null}
          </div>

          <div>
            <FieldLabel label={t('employeeProfile.field.phone')} />
            <input
              value={form.phone}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              className="mt-2 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-slate-400 dark:focus:border-slate-500 focus:outline-none"
              placeholder="+51 999 999 999"
            />
            {errors.phone ? <InlineError>{errors.phone}</InlineError> : null}
          </div>

          <div className="sm:col-span-2">
            <FieldLabel label={t('employeeProfile.field.address')} />
            <input
              value={form.address}
              onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
              className="mt-2 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-slate-400 dark:focus:border-slate-500 focus:outline-none"
              placeholder={t('employeeProfile.field.addressPlaceholder')}
            />
            {errors.address ? <InlineError>{errors.address}</InlineError> : null}
          </div>

          <div>
            <FieldLabel label={t('employeeProfile.field.birthDate')} />
            <input
              type="date"
              value={form.birthDate}
              onChange={(e) => setForm((p) => ({ ...p, birthDate: e.target.value }))}
              className="mt-2 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-slate-400 dark:focus:border-slate-500 focus:outline-none"
            />
            {errors.birthDate ? <InlineError>{errors.birthDate}</InlineError> : null}
          </div>
        </div>

        <div className="mt-6 border-t border-slate-100 dark:border-slate-800 pt-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">{t('employeeProfile.section.emergency')}</h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel label={t('employeeProfile.field.contactName')} />
              <input
                value={form.emergencyContactName}
                onChange={(e) => setForm((p) => ({ ...p, emergencyContactName: e.target.value }))}
                className="mt-2 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-slate-400 dark:focus:border-slate-500 focus:outline-none"
                placeholder={t('employeeProfile.field.contactNamePlaceholder')}
              />
              {errors.emergencyContactName ? <InlineError>{errors.emergencyContactName}</InlineError> : null}
            </div>
            <div>
              <FieldLabel label={t('employeeProfile.field.contactPhone')} />
              <input
                value={form.emergencyContactPhone}
                onChange={(e) => setForm((p) => ({ ...p, emergencyContactPhone: e.target.value }))}
                className="mt-2 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-slate-400 dark:focus:border-slate-500 focus:outline-none"
                placeholder="+51 999 999 999"
              />
              {errors.emergencyContactPhone ? <InlineError>{errors.emergencyContactPhone}</InlineError> : null}
            </div>
          </div>
        </div>

        <div className="mt-6 border-t border-slate-100 dark:border-slate-800 pt-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">{t('employeeProfile.section.documents')}</h3>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {t('employeeProfile.help.documents')}
          </p>

          <div className="mt-4">
            <input
              ref={filesRef}
              type="file"
              multiple
              className="block w-full text-sm text-slate-500 dark:text-slate-400 file:mr-4 file:rounded-full file:border-0 file:bg-slate-50 dark:file:bg-slate-800 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-slate-700 dark:file:text-slate-300 hover:file:bg-slate-100 dark:hover:file:bg-slate-700"
              onChange={(e) => {
                if (e.target.files) {
                  setAttachments(Array.from(e.target.files));
                }
              }}
            />
            <ul className="mt-2 list-inside list-disc text-xs text-slate-500 dark:text-slate-400">
              {attachments.map((f, i) => (
                <li key={i}>
                  {f.name} ({(f.size / 1024).toFixed(0)} KB)
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <LoadingButton type="submit" loading={saving} className="bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200">
            {t('employeeProfile.action.save')}
          </LoadingButton>
        </div>
      </form>
    </div>
  );
}
