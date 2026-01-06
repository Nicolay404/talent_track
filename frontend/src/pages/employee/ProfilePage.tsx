import React, { useMemo, useRef, useState } from "react";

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

function InlineError({ children }: { children: React.ReactNode }) {
  return <p className="mt-1 text-xs font-medium text-red-600">{children}</p>;
}

// --------------------
// Mock initial profile
// --------------------

function seedProfile(): ProfileForm {
  const now = new Date();
  const y = now.getFullYear() - 26;
  const birthDate = new Date(y, 4, 15).toISOString().slice(0, 10);

  return {
    fullName: "Alex Employee",
    email: "alex.employee@company.com",
    phone: "+1 (555) 123-4567",
    address: "123 Main St, Springfield",
    emergencyContactName: "Taylor Employee",
    emergencyContactPhone: "+1 (555) 765-4321",
    birthDate,
  };
}

export default function ProfilePage() {
  const [form, setForm] = useState<ProfileForm>(() => seedProfile());
  const [saving, setSaving] = useState(false);

  const [attachments, setAttachments] = useState<File[]>([]);
  const filesRef = useRef<HTMLInputElement | null>(null);

  const [banner, setBanner] = useState<BannerState | null>(null);

  const errors = useMemo(() => {
    const e: Partial<Record<keyof ProfileForm, string>> = {};

    if (!form.fullName.trim()) e.fullName = "Full name is required.";
    if (!form.email.trim()) e.email = "Email is required.";
    else if (!isValidEmail(form.email)) e.email = "Invalid email format.";

    if (!form.phone.trim()) e.phone = "Phone is required.";
    else if (!isValidPhone(form.phone)) e.phone = "Invalid phone format.";

    if (!form.address.trim()) e.address = "Address is required.";

    if (!form.emergencyContactName.trim()) e.emergencyContactName = "Emergency contact name is required.";

    if (!form.emergencyContactPhone.trim()) e.emergencyContactPhone = "Emergency contact phone is required.";
    else if (!isValidPhone(form.emergencyContactPhone)) e.emergencyContactPhone = "Invalid phone format.";

    if (!form.birthDate) e.birthDate = "Birth date is required.";
    else {
      const age = calcAge(form.birthDate);
      if (age === null) e.birthDate = "Invalid birth date.";
      else if (age < 16) e.birthDate = "Employee must be at least 16 years old.";
      else if (age > 90) e.birthDate = "Please verify the birth date.";
    }

    return e;
  }, [form]);

  const hasErrors = Object.keys(errors).length > 0;

  async function simulateNotifyHR(payload: { profile: ProfileForm; attachments?: AttachmentMeta[] }) {
    // purely simulated notification
    await sleep(700);
    // include a fake ticket number
    const ticket = uuid().slice(0, 8).toUpperCase();
    setBanner({
      kind: "info",
      title: "HR notified (simulated)",
      description: `Your update request was sent to HR. Ticket: ${ticket}. Attachments: ${payload.attachments?.length ?? 0}.`,
    });
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBanner(null);

    if (hasErrors) {
      setBanner({ kind: "error", title: "Please fix the highlighted fields" });
      return;
    }

    setSaving(true);
    try {
      // mock save
      await sleep(800);

      const meta = toAttachmentMeta(attachments);
      await simulateNotifyHR({ profile: form, attachments: meta });

      setBanner({ kind: "success", title: "Profile updated (mock)", description: "Your changes were saved locally (mock)." });

      // clear attachments after submission
      setAttachments([]);
      if (filesRef.current) filesRef.current.value = "";
    } catch {
      setBanner({ kind: "error", title: "Save failed (mock)", description: "Please try again." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 px-4 py-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <SectionTitle title="Profile" subtitle="Update your personal information (mocked)." />
      </div>

      {banner ? <Banner {...banner} onClose={() => setBanner(null)} /> : null}

      <form onSubmit={onSubmit} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <FieldLabel label="Full name" />
            <input
              value={form.fullName}
              onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
              className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
              placeholder="Your full name"
            />
            {errors.fullName ? <InlineError>{errors.fullName}</InlineError> : null}
          </div>

          <div>
            <FieldLabel label="Email" />
            <input
              value={form.email}
              onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
              placeholder="name@company.com"
            />
            {errors.email ? <InlineError>{errors.email}</InlineError> : null}
          </div>

          <div>
            <FieldLabel label="Phone" />
            <input
              value={form.phone}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
              placeholder="+1 555 123 4567"
            />
            {errors.phone ? <InlineError>{errors.phone}</InlineError> : null}
          </div>

          <div className="sm:col-span-2">
            <FieldLabel label="Address" />
            <input
              value={form.address}
              onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
              className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
              placeholder="Street, city"
            />
            {errors.address ? <InlineError>{errors.address}</InlineError> : null}
          </div>

          <div>
            <FieldLabel label="Birth date" hint="Required" />
            <input
              type="date"
              value={form.birthDate}
              onChange={(e) => setForm((p) => ({ ...p, birthDate: e.target.value }))}
              className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
            />
            {errors.birthDate ? <InlineError>{errors.birthDate}</InlineError> : null}
          </div>

          <div>
            <FieldLabel label="Attachments" hint="Optional" />
            <input
              ref={filesRef}
              type="file"
              multiple
              onChange={(e) => setAttachments(Array.from(e.target.files ?? []))}
              className="mt-2 block w-full text-sm text-slate-700 file:mr-4 file:rounded-lg file:border-0 file:bg-slate-900 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-slate-800"
            />
            {attachments.length ? <p className="mt-2 text-xs text-slate-500">Selected {attachments.length} file(s).</p> : null}
          </div>

          <div className="sm:col-span-2">
            <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm font-semibold text-slate-900">Emergency contact</p>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                <div>
                  <FieldLabel label="Name" />
                  <input
                    value={form.emergencyContactName}
                    onChange={(e) => setForm((p) => ({ ...p, emergencyContactName: e.target.value }))}
                    className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                    placeholder="Contact name"
                  />
                  {errors.emergencyContactName ? <InlineError>{errors.emergencyContactName}</InlineError> : null}
                </div>
                <div>
                  <FieldLabel label="Phone" />
                  <input
                    value={form.emergencyContactPhone}
                    onChange={(e) => setForm((p) => ({ ...p, emergencyContactPhone: e.target.value }))}
                    className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                    placeholder="+1 555 000 0000"
                  />
                  {errors.emergencyContactPhone ? <InlineError>{errors.emergencyContactPhone}</InlineError> : null}
                </div>
              </div>
            </div>
          </div>

          <div className="sm:col-span-2 flex flex-wrap items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setForm(seedProfile());
                setAttachments([]);
                if (filesRef.current) filesRef.current.value = "";
                setBanner({ kind: "info", title: "Form reset (mock)" });
              }}
              className="rounded-lg bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-200"
            >
              Reset
            </button>

            <LoadingButton type="submit" loading={saving} disabled={hasErrors}>
              Save changes
            </LoadingButton>
          </div>
        </div>
      </form>

      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-bold uppercase tracking-wide text-slate-700">Validation notes</h2>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-600">
          <li>Email is validated with a basic regex.</li>
          <li>Phone allows digits and common separators.</li>
          <li>Birth date must indicate an age between 16 and 90 (mock rule).</li>
          <li>Attachments are optional and only stored as metadata in-memory.</li>
        </ul>
      </div>
    </div>
  );
}
