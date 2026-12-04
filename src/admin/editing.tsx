import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { useCallback, useEffect, useRef, type ReactNode } from "react";
import { useBlocker } from "react-router-dom";
import { toast } from "sonner";
import type { ZodIssue } from "zod";
import { cn } from "@/lib/utils";
import { ApiError } from "./api";
import { Button } from "./ui";

/** Warns before leaving a page with unpublished changes (closing the tab or clicking elsewhere in the admin). */
export function useUnsavedGuard(dirty: boolean) {
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;

  const blocker = useBlocker(
    useCallback(
      ({ currentLocation, nextLocation }) => dirtyRef.current && currentLocation.pathname !== nextLocation.pathname,
      [],
    ),
  );

  useEffect(() => {
    if (blocker.state !== "blocked") return;
    if (window.confirm("You have changes that are not published yet. Leave and lose them?")) blocker.proceed();
    else blocker.reset();
  }, [blocker]);

  useEffect(() => {
    const onUnload = (event: BeforeUnloadEvent) => {
      if (!dirtyRef.current) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onUnload);
    return () => window.removeEventListener("beforeunload", onUnload);
  }, []);

  /** Call just before navigating away after a successful publish. */
  return useCallback(() => {
    dirtyRef.current = false;
  }, []);
}

/** First message per field, keyed by the top-level field name. */
export function issuesByField(issues: ZodIssue[]) {
  const out: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "form");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

export function describeServerIssues(error: unknown) {
  if (error instanceof ApiError && Array.isArray(error.details)) {
    const lines = (error.details as ZodIssue[])
      .slice(0, 4)
      .map((issue) => `${issue.path.filter((p) => typeof p === "string").join(" › ") || "Entry"}: ${issue.message}`);
    return `${error.message} ${lines.join(". ")}`;
  }
  return error instanceof Error ? error.message : String(error);
}

/** Runs a publish with progress and a clear result message. Returns true when it worked. */
export async function runPublish(work: (progress: (text: string) => void) => Promise<void>, success: string) {
  const id = toast.loading("Getting ready…");
  try {
    await work((text) => toast.loading(text, { id }));
    toast.success(success, {
      id,
      description: "The live website updates in about 1–2 minutes.",
      duration: 7000,
    });
    return true;
  } catch (error) {
    toast.error("Nothing was published", { id, description: describeServerIssues(error), duration: 12000 });
    return false;
  }
}

/** The list of things still missing, with links to each field. */
export function ChecksPanel({
  problems,
  strict,
  busy,
  dirty,
  onPublish,
  publishLabel,
  children,
}: {
  problems: Array<{ field: string; label: string; message: string }>;
  /** Red once the person has tried to publish; a calm checklist before that. */
  strict: boolean;
  busy: boolean;
  dirty: boolean;
  onPublish: () => void;
  publishLabel: string;
  children?: ReactNode;
}) {
  return (
    <div className="panel p-5">
      <h2 className="text-[19px]">Before publishing</h2>
      {problems.length === 0 ? (
        <p className="mt-2 flex items-start gap-2 text-[14px] text-ok">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          Everything needed is filled in.
        </p>
      ) : (
        <ul className="mt-2 space-y-1.5 text-[14px]">
          {problems.map((problem) => (
            <li key={problem.field + problem.message} className={cn("flex items-start gap-2", strict ? "text-bad" : "text-soft")}>
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <a
                href={`#field-${problem.field}`}
                onClick={(event) => {
                  event.preventDefault();
                  document.getElementById(`field-${problem.field}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
                }}
                className="underline decoration-current/40 underline-offset-2 hover:decoration-current"
              >
                <span className="font-semibold">{problem.label}:</span> {problem.message}
              </a>
            </li>
          ))}
        </ul>
      )}
      {children}
      <Button variant="primary" className="mt-4 w-full" onClick={onPublish} disabled={busy || !dirty}>
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        {busy ? "Publishing…" : dirty ? publishLabel : "No changes to publish"}
      </Button>
      <p className="mt-2 text-[12px] leading-snug text-soft">
        Publishing saves a new version of the website. It goes live in about 1–2 minutes.
      </p>
    </div>
  );
}

/** A slim bar fixed to the bottom of the screen on phones, so Publish is always in reach. */
export function MobilePublishBar({
  busy,
  dirty,
  problemCount,
  onPublish,
}: {
  busy: boolean;
  dirty: boolean;
  problemCount: number;
  onPublish: () => void;
}) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-card/95 px-4 py-3 backdrop-blur lg:hidden">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
        <p className="text-[13px] text-soft">
          {!dirty ? "No unpublished changes" : problemCount ? `${problemCount} thing${problemCount === 1 ? "" : "s"} to fix` : "Ready to publish"}
        </p>
        <Button variant="primary" onClick={onPublish} disabled={busy || !dirty}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Publish
        </Button>
      </div>
    </div>
  );
}

export function todayIso() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}
