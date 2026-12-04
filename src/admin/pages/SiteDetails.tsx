import { useMemo, useState } from "react";
import { siteSchema, type SiteRecord } from "@/content/schema";
import { PATHS, useContent } from "../content";
import { ChecksPanel, MobilePublishBar, issuesByField, runPublish, useUnsavedGuard } from "../editing";
import { Counter, Field, PageHeader, Section, TextArea, TextInput } from "../ui";

type Key = keyof SiteRecord;

const FIELDS: Array<{
  title: string;
  intro?: string;
  fields: Array<{ key: Key; label: string; hint?: string; long?: boolean; max?: number; min?: number; type?: string }>;
}> = [
  {
    title: "Contact",
    intro: "Every 'Order on WhatsApp' and 'Ask about this piece' button uses the WhatsApp number.",
    fields: [
      { key: "whatsappNumber", label: "WhatsApp number (for links)", hint: "Digits only, with the country code and no plus sign, e.g. 919819716635." },
      { key: "whatsappDisplayNumber", label: "WhatsApp number (as shown)", hint: "How people read it, e.g. +91 98197 16635." },
      { key: "email", label: "Email", type: "email" },
      { key: "instagramUrl", label: "Instagram link", hint: "The full link to your profile, e.g. https://www.instagram.com/hunarbirds/" },
    ],
  },
  {
    title: "Payments",
    intro: "Leave a field empty if you do not use it.",
    fields: [
      { key: "razorpayPaymentLink", label: "Razorpay payment link", hint: "Optional. Starts with https://" },
      { key: "upiId", label: "UPI ID", hint: "Optional, e.g. hunarbirds@okaxis" },
      { key: "securePaymentNote", label: "How payment works", long: true, min: 10, max: 300 },
    ],
  },
  {
    title: "Policies",
    intro: "Short notes shown on product pages, the bag and the shipping page.",
    fields: [
      { key: "shippingNote", label: "Shipping", long: true, min: 10, max: 300 },
      { key: "returnPolicyNote", label: "Returns", long: true, min: 10, max: 300 },
      { key: "consultationNote", label: "Custom orders", long: true, min: 10, max: 300 },
    ],
  },
  {
    title: "About the shop",
    intro: "Used in Google results and when the site is shared.",
    fields: [
      { key: "name", label: "Shop name", max: 40 },
      { key: "shortDescription", label: "Short description", long: true, min: 20, max: 160 },
      { key: "description", label: "Description", long: true, min: 30, max: 200 },
      { key: "country", label: "Country", max: 40 },
    ],
  },
  {
    title: "Technical",
    intro: "Change these only when the website moves to a new address.",
    fields: [
      { key: "url", label: "Website address", hint: "e.g. https://www.hunarbirds.com, no slash at the end." },
      { key: "defaultOgImage", label: "Default share image", hint: "Shown when a page without its own photo is shared, e.g. /hunar-birds-logo.png" },
    ],
  },
];

const LABELS = Object.fromEntries(FIELDS.flatMap((group) => group.fields.map((f) => [f.key, f.label])));

export function SiteDetailsPage() {
  const { data, publish } = useContent();
  const [draft, setDraft] = useState<SiteRecord>(() => ({ ...data.site }));
  const [initial, setInitial] = useState(() => JSON.stringify(data.site));
  const [showErrors, setShowErrors] = useState(false);
  const [busy, setBusy] = useState(false);
  const dirty = JSON.stringify(draft) !== initial;
  useUnsavedGuard(dirty && !busy);

  const cleaned = useMemo(
    () => Object.fromEntries(Object.entries(draft).map(([k, v]) => [k, typeof v === "string" ? v.trim() : v])) as SiteRecord,
    [draft],
  );
  const errors = useMemo(() => {
    const parsed = siteSchema.safeParse(cleaned);
    return parsed.success ? {} : issuesByField(parsed.error.issues);
  }, [cleaned]);
  const problems = Object.entries(errors).map(([field, message]) => ({ field, label: LABELS[field] ?? field, message }));

  const handlePublish = async () => {
    setShowErrors(true);
    if (problems.length) {
      document.getElementById(`field-${problems[0].field}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setBusy(true);
    const ok = await runPublish(
      (progress) => publish({ message: "Update site details", changes: { [PATHS.site]: cleaned }, onProgress: progress }),
      "Site details were updated",
    );
    setBusy(false);
    if (ok) {
      setDraft(cleaned);
      setInitial(JSON.stringify(cleaned));
      setShowErrors(false);
    }
  };

  return (
    <div className="pb-24 lg:pb-0">
      <PageHeader title="Site details" intro="Contact details, payment notes and policies used across the whole website." />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <div className="space-y-6">
          {FIELDS.map((group) => (
            <Section key={group.title} title={group.title} intro={group.intro}>
              {group.fields.map((field) => {
                const value = String(draft[field.key] ?? "");
                const error = showErrors ? errors[field.key] : undefined;
                const onChange = (next: string) => setDraft((d) => ({ ...d, [field.key]: next }));
                return (
                  <Field
                    key={field.key}
                    id={`field-${field.key}`}
                    htmlFor={field.key}
                    label={field.label}
                    hint={field.hint}
                    error={error}
                    aside={field.max ? <Counter value={value} min={field.min} max={field.max} /> : undefined}
                  >
                    {field.long ? (
                      <TextArea id={field.key} rows={3} maxLength={field.max} value={value} invalid={!!error} onChange={(e) => onChange(e.target.value)} />
                    ) : (
                      <TextInput id={field.key} type={field.type ?? "text"} maxLength={field.max} value={value} invalid={!!error} onChange={(e) => onChange(e.target.value)} />
                    )}
                  </Field>
                );
              })}
            </Section>
          ))}
        </div>
        <aside className="lg:sticky lg:top-6">
          <ChecksPanel problems={problems} strict={showErrors} busy={busy} dirty={dirty} onPublish={() => void handlePublish()} publishLabel="Publish changes" />
        </aside>
      </div>
      <MobilePublishBar busy={busy} dirty={dirty} problemCount={showErrors ? problems.length : 0} onPublish={() => void handlePublish()} />
    </div>
  );
}
