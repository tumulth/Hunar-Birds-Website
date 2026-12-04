import * as AlertDialog from "@radix-ui/react-alert-dialog";
import { Check, Plus, X } from "lucide-react";
import { useId, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Buttons                                                             */
/* ------------------------------------------------------------------ */

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

export function Button({
  variant = "secondary",
  size = "md",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: "sm" | "md" }) {
  return (
    <button
      type="button"
      {...props}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors active:translate-y-px disabled:pointer-events-none disabled:opacity-50",
        size === "md" ? "min-h-[44px] px-4 text-[15px]" : "min-h-[36px] px-3 text-[14px]",
        variant === "primary" && "bg-accent text-white hover:bg-accent-hover",
        variant === "secondary" && "border border-line bg-white text-ink hover:border-ink/30 hover:bg-paper",
        variant === "ghost" && "text-ink hover:bg-ink/5",
        variant === "danger" && "border border-bad/30 bg-white text-bad hover:bg-bad-soft",
        className,
      )}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Fields                                                              */
/* ------------------------------------------------------------------ */

export function Field({
  label,
  hint,
  error,
  htmlFor,
  aside,
  children,
  id,
}: {
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  htmlFor?: string;
  aside?: ReactNode;
  children: ReactNode;
  id?: string;
}) {
  return (
    <div id={id} className="scroll-mt-28">
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <label htmlFor={htmlFor} className="text-[14px] font-semibold text-ink">
          {label}
        </label>
        {aside ? <span className="text-[13px] text-soft">{aside}</span> : null}
      </div>
      {children}
      {error ? (
        <p role="alert" className="mt-1.5 text-[13px] font-medium text-bad">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-[13px] leading-snug text-soft">{hint}</p>
      ) : null}
    </div>
  );
}

/** "84 / 160" style counter that turns green inside the ideal range. */
export function Counter({ value, min, max, ideal }: { value: string; min?: number; max: number; ideal?: [number, number] }) {
  const n = value.trim().length;
  const tone =
    n > max || (min !== undefined && n > 0 && n < min)
      ? "text-bad"
      : ideal && n >= ideal[0] && n <= ideal[1]
        ? "text-ok"
        : "text-soft";
  return (
    <span className={cn("tabular-nums", tone)}>
      {n} / {max}
    </span>
  );
}

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  const { invalid, className, ...rest } = props;
  return <input {...rest} aria-invalid={invalid || undefined} className={cn("field-input", className)} />;
}

export function TextArea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }) {
  const { invalid, className, ...rest } = props;
  return <textarea {...rest} aria-invalid={invalid || undefined} className={cn("field-input min-h-[96px] resize-y", className)} />;
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }) {
  const { invalid, className, ...rest } = props;
  return <select {...rest} aria-invalid={invalid || undefined} className={cn("field-input pr-8", className)} />;
}

/* ------------------------------------------------------------------ */
/* Choice cards                                                        */
/* ------------------------------------------------------------------ */

/** A labelled tick box with an explanation of what ticking it does. */
export function ToggleCard({
  checked,
  onChange,
  title,
  help,
  disabled,
  locked,
}: {
  checked: boolean;
  onChange?: (value: boolean) => void;
  title: ReactNode;
  help: ReactNode;
  disabled?: boolean;
  locked?: boolean;
}) {
  const id = useId();
  return (
    <label
      htmlFor={id}
      className={cn(
        "flex cursor-pointer gap-3 rounded-xl border p-3.5 transition-colors",
        checked ? "border-accent bg-accent-soft/60" : "border-line bg-white hover:border-ink/30",
        (disabled || locked) && "cursor-default",
        disabled && "opacity-60",
      )}
    >
      <input
        id={id}
        type="checkbox"
        className="peer sr-only"
        checked={checked}
        disabled={disabled || locked}
        onChange={(event) => onChange?.(event.target.checked)}
      />
      <span
        aria-hidden
        className={cn(
          "mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border-2 peer-focus-visible:ring-2 peer-focus-visible:ring-accent peer-focus-visible:ring-offset-2",
          checked ? "border-accent bg-accent text-white" : "border-ink/35 bg-white",
        )}
      >
        {checked ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : null}
      </span>
      <span className="min-w-0">
        <span className="block text-[15px] font-semibold leading-tight">
          {title}
          {locked ? <span className="ml-2 text-[12px] font-medium text-soft">(automatic)</span> : null}
        </span>
        <span className="mt-1 block text-[13px] leading-snug text-soft">{help}</span>
      </span>
    </label>
  );
}

export function ChoiceCards<T extends string>({
  name,
  value,
  onChange,
  options,
  columns = 3,
}: {
  name: string;
  value: T;
  onChange: (value: T) => void;
  options: Array<{ value: T; title: ReactNode; help?: ReactNode }>;
  columns?: 2 | 3;
}) {
  return (
    <div role="radiogroup" className={cn("grid gap-2.5", columns === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2")}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <label
            key={option.value}
            className={cn(
              "flex cursor-pointer flex-col rounded-xl border p-3.5 transition-colors",
              selected ? "border-accent bg-accent-soft/60" : "border-line bg-white hover:border-ink/30",
            )}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={selected}
              onChange={() => onChange(option.value)}
              className="peer sr-only"
            />
            <span className="flex items-center gap-2 text-[15px] font-semibold peer-focus-visible:underline">
              <span
                aria-hidden
                className={cn(
                  "grid h-4 w-4 shrink-0 place-items-center rounded-full border-2",
                  selected ? "border-accent" : "border-ink/35",
                )}
              >
                {selected ? <span className="h-2 w-2 rounded-full bg-accent" /> : null}
              </span>
              {option.title}
            </span>
            {option.help ? <span className="mt-1 pl-6 text-[13px] leading-snug text-soft">{option.help}</span> : null}
          </label>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Lists of short words (sizes, colours, materials…)                    */
/* ------------------------------------------------------------------ */

export function ChipList({
  values,
  onChange,
  presets = [],
  placeholder,
  max = 12,
  invalid,
  inputId,
}: {
  values: string[];
  onChange: (values: string[]) => void;
  presets?: readonly string[];
  placeholder?: string;
  max?: number;
  invalid?: boolean;
  inputId?: string;
}) {
  const [draft, setDraft] = useState("");
  const add = (raw: string) => {
    const value = raw.trim().replace(/\s+/g, " ");
    if (!value || values.some((v) => v.toLowerCase() === value.toLowerCase()) || values.length >= max) return;
    onChange([...values, value]);
  };
  const unused = presets.filter((preset) => !values.some((v) => v.toLowerCase() === preset.toLowerCase()));

  return (
    <div className={cn("rounded-xl border bg-white p-2.5", invalid ? "border-bad" : "border-line")}>
      {values.length > 0 ? (
        <ul className="mb-2 flex flex-wrap gap-1.5">
          {values.map((value, index) => (
            <li
              key={`${value}-${index}`}
              className="inline-flex items-center gap-1 rounded-full bg-paper py-1 pl-3 pr-1 text-[14px]"
            >
              {value}
              <button
                type="button"
                aria-label={`Remove ${value}`}
                onClick={() => onChange(values.filter((_, i) => i !== index))}
                className="grid h-6 w-6 place-items-center rounded-full text-soft hover:bg-ink/10 hover:text-ink"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="flex gap-2">
        <input
          id={inputId}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === ",") {
              event.preventDefault();
              add(draft);
              setDraft("");
            }
          }}
          placeholder={values.length >= max ? `Up to ${max}` : placeholder}
          disabled={values.length >= max}
          className="min-h-[40px] min-w-0 flex-1 rounded-lg border border-transparent bg-paper/60 px-3 text-[15px] focus:border-accent focus:outline-none"
        />
        <Button
          size="sm"
          onClick={() => {
            add(draft);
            setDraft("");
          }}
          disabled={!draft.trim()}
        >
          Add
        </Button>
      </div>
      {unused.length > 0 ? (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {unused.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => add(preset)}
              className="inline-flex items-center gap-1 rounded-full border border-dashed border-ink/25 px-2.5 py-1 text-[13px] text-soft hover:border-accent hover:text-accent"
            >
              <Plus className="h-3 w-3" />
              {preset}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Messages                                                            */
/* ------------------------------------------------------------------ */

export function Notice({
  tone = "info",
  title,
  children,
  className,
}: {
  tone?: "info" | "ok" | "warn" | "bad";
  title?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border px-4 py-3 text-[14px] leading-relaxed",
        tone === "info" && "border-line bg-white",
        tone === "ok" && "border-ok/25 bg-ok-soft",
        tone === "warn" && "border-warn/25 bg-warn-soft",
        tone === "bad" && "border-bad/25 bg-bad-soft",
        className,
      )}
    >
      {title ? <p className="font-semibold">{title}</p> : null}
      {children ? <div className={cn(title && "mt-1")}>{children}</div> : null}
    </div>
  );
}

export function Section({ title, intro, children, id }: { title: string; intro?: ReactNode; children: ReactNode; id?: string }) {
  return (
    <section id={id} className="panel scroll-mt-24 p-5 md:p-6">
      <h2 className="text-[21px] leading-tight">{title}</h2>
      {intro ? <p className="mt-1 max-w-[62ch] text-[14px] text-soft">{intro}</p> : null}
      <div className="mt-5 space-y-5">{children}</div>
    </section>
  );
}

export function PageHeader({ title, intro, actions }: { title: string; intro?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[30px] leading-tight md:text-[36px]">{title}</h1>
        {intro ? <p className="mt-1.5 max-w-[64ch] text-[15px] text-soft">{intro}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </header>
  );
}

/* ------------------------------------------------------------------ */
/* Confirm before something that cannot be undone                       */
/* ------------------------------------------------------------------ */

export function ConfirmButton({
  trigger,
  title,
  description,
  confirmLabel,
  onConfirm,
  danger = true,
}: {
  trigger: ReactNode;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  danger?: boolean;
}) {
  return (
    <AlertDialog.Root>
      <AlertDialog.Trigger asChild>{trigger}</AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-50 bg-ink/40" />
        <AlertDialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-card p-6 shadow-xl">
          <AlertDialog.Title className="font-serif text-[22px] leading-tight">{title}</AlertDialog.Title>
          <AlertDialog.Description asChild>
            <div className="mt-2 text-[15px] leading-relaxed text-soft">{description}</div>
          </AlertDialog.Description>
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <AlertDialog.Cancel asChild>
              <Button>Cancel</Button>
            </AlertDialog.Cancel>
            <AlertDialog.Action asChild>
              <Button variant={danger ? "danger" : "primary"} onClick={onConfirm}>
                {confirmLabel}
              </Button>
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

export function Badge({ children, tone = "plain" }: { children: ReactNode; tone?: "plain" | "accent" | "ok" | "warn" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-[12px] font-medium",
        tone === "plain" && "bg-paper text-soft",
        tone === "accent" && "bg-accent-soft text-accent",
        tone === "ok" && "bg-ok-soft text-ok",
        tone === "warn" && "bg-warn-soft text-warn",
      )}
    >
      {children}
    </span>
  );
}
