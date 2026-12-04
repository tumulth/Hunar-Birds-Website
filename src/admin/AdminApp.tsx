import { BookOpen, Camera, ExternalLink, Frame, Home, LogOut, Settings, Shirt } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, NavLink, Navigate, Outlet, RouterProvider, createBrowserRouter } from "react-router-dom";
import { Toaster } from "sonner";
import { cn } from "@/lib/utils";
import { api, ApiError, type SessionResponse, type StorageInfo } from "./api";
import { ContentProvider, useContent } from "./content";
import { JournalEditorRoute, JournalList } from "./pages/Journal";
import { PaintingEditorRoute, PaintingsList } from "./pages/Paintings";
import { PhotoGuidePage } from "./pages/PhotoGuide";
import { PieceEditorRoute, PiecesList } from "./pages/Pieces";
import { SiteDetailsPage } from "./pages/SiteDetails";
import { Button, Field, Notice, PageHeader, TextInput } from "./ui";

/* ------------------------------------------------------------------ */
/* Log in                                                              */
/* ------------------------------------------------------------------ */

function LoginPage({ onDone, setupProblem }: { onDone: () => void; setupProblem: string | null }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api("login", { method: "POST", body: { username, password } });
      setPassword("");
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <div className="w-full max-w-sm">
        <p className="text-center font-serif text-[15px] text-soft">Hunar Birds</p>
        <h1 className="mt-1 text-center text-[34px] leading-tight">Admin</h1>
        {setupProblem ? (
          <Notice tone="warn" title="The admin is not set up yet" className="mt-6">
            {setupProblem}
          </Notice>
        ) : (
          <form onSubmit={submit} className="panel mt-6 space-y-4 p-6">
            <Field label="Username" htmlFor="username">
              <TextInput id="username" autoComplete="username" autoCapitalize="none" spellCheck={false} required value={username} onChange={(e) => setUsername(e.target.value)} />
            </Field>
            <Field label="Password" htmlFor="password">
              <TextInput id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
            </Field>
            {error ? (
              <p role="alert" className="text-[14px] font-medium text-bad">
                {error}
              </p>
            ) : null}
            <Button type="submit" variant="primary" className="w-full" disabled={busy}>
              {busy ? "Checking…" : "Log in"}
            </Button>
          </form>
        )}
        <p className="mt-4 text-center text-[13px] text-soft">
          <a href="/" className="underline-offset-2 hover:underline">
            Back to the website
          </a>
        </p>
      </div>
    </main>
  );
}

/* ------------------------------------------------------------------ */
/* Layout                                                              */
/* ------------------------------------------------------------------ */

const NAV = [
  { to: "/", label: "Overview", icon: Home, end: true },
  { to: "/pieces", label: "Crochet pieces", icon: Shirt },
  { to: "/paintings", label: "Paintings", icon: Frame },
  { to: "/journal", label: "Journal", icon: BookOpen },
  { to: "/site", label: "Site details", icon: Settings },
  { to: "/photo-guide", label: "Photo guide", icon: Camera },
];

function WhereBadge({ storage }: { storage: StorageInfo }) {
  if (storage.mode === "local") {
    return <span className="rounded-full bg-warn-soft px-2.5 py-1 text-[12px] font-medium text-warn">Test mode: saves to this computer</span>;
  }
  const live = storage.branch === "main";
  return (
    <span
      className={cn("rounded-full px-2.5 py-1 text-[12px] font-medium", live ? "bg-ok-soft text-ok" : "bg-warn-soft text-warn")}
      title={`${storage.repo} › ${storage.branch}`}
    >
      {live ? "Editing the live website" : `Editing the preview copy (${storage.branch})`}
    </span>
  );
}

function Shell({ user, onLogout }: { user: string; onLogout: () => void }) {
  const { storage } = useContent();
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[232px_minmax(0,1fr)]">
      <aside className="border-b border-line bg-card lg:sticky lg:top-0 lg:h-screen lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between gap-3 px-4 py-3 lg:block lg:px-5 lg:py-6">
          <Link to="/" className="block">
            <span className="font-serif text-[20px] leading-none">Hunar Birds</span>
            <span className="ml-2 text-[13px] text-soft lg:ml-0 lg:mt-1 lg:block">Admin</span>
          </Link>
          <div className="flex items-center gap-1 lg:hidden">
            <a href="/" target="_blank" rel="noreferrer" className="rounded-lg px-2.5 py-2 text-[13px] text-soft hover:bg-ink/5">
              View site
            </a>
            <button type="button" onClick={onLogout} className="rounded-lg px-2.5 py-2 text-[13px] text-soft hover:bg-ink/5">
              Log out
            </button>
          </div>
        </div>
        <nav aria-label="Admin" className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:px-3 lg:pb-0">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  "flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2.5 text-[14px] font-medium",
                  isActive ? "bg-ink text-white" : "text-ink hover:bg-ink/5",
                )
              }
            >
              <Icon className="h-4 w-4" aria-hidden />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="hidden space-y-1 px-3 pt-6 lg:block">
          <a href="/" target="_blank" rel="noreferrer" className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-[14px] text-soft hover:bg-ink/5">
            <ExternalLink className="h-4 w-4" aria-hidden /> View website
          </a>
          <button type="button" onClick={onLogout} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-[14px] text-soft hover:bg-ink/5">
            <LogOut className="h-4 w-4" aria-hidden /> Log out ({user})
          </button>
        </div>
      </aside>
      <div className="min-w-0">
        <div className="flex justify-end px-4 pt-4 md:px-8">
          <WhereBadge storage={storage} />
        </div>
        <main className="mx-auto max-w-[1180px] px-4 pb-16 pt-2 md:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Overview                                                            */
/* ------------------------------------------------------------------ */

function Overview() {
  const { data } = useContent();
  const cards = [
    { to: "/pieces/new", title: "Add a crochet piece", text: `${data.products.length} pieces in the shop now.` },
    { to: "/paintings/new", title: "Add a painting", text: `${data.artworks.length} paintings in the gallery.` },
    { to: "/journal/new", title: "Write a journal post", text: `${data.journal.length} posts so far.` },
    { to: "/site", title: "Update contact or policies", text: "WhatsApp number, payments, shipping and returns." },
  ];
  return (
    <div>
      <PageHeader title="What would you like to do?" intro="Every change is checked before it goes live, and appears on the website about 1–2 minutes after you publish." />
      <div className="grid gap-4 sm:grid-cols-2">
        {cards.map((card) => (
          <Link key={card.to} to={card.to} className="panel block p-5 transition-colors hover:border-accent">
            <p className="font-serif text-[21px] leading-tight">{card.title}</p>
            <p className="mt-1 text-[14px] text-soft">{card.text}</p>
          </Link>
        ))}
      </div>
      <div className="panel mt-6 p-5 md:p-6">
        <h2 className="text-[21px]">How it works</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-[15px] leading-relaxed">
          <li>Open a piece, painting or post, or add a new one.</li>
          <li>
            Fill in the details. The <strong>Where this piece will appear</strong> panel shows exactly which shop tabs and
            homepage rows a piece lands in, based only on its category, availability and the ticks you choose.
          </li>
          <li>Press <strong>Publish</strong>. If something is missing, the admin tells you what and where, and nothing is published.</li>
          <li>The website updates in about 1–2 minutes. Every version is kept, so a mistake can always be undone by a developer.</li>
        </ol>
        <p className="mt-4 text-[14px] text-soft">
          New to adding photos? Read the <Link to="/photo-guide" className="text-accent underline">photo guide</Link> first: sizes,
          file types, and how photos are named for Google.
        </p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* App                                                                 */
/* ------------------------------------------------------------------ */

type Status = { state: "checking" } | { state: "out"; setupProblem: string | null } | { state: "in"; user: string };

function AuthedApp({ user, onLogout, onExpired }: { user: string; onLogout: () => void; onExpired: () => void }) {
  const [router] = useState(() =>
    createBrowserRouter(
      [
        {
          path: "/",
          element: <Shell user={user} onLogout={onLogout} />,
          children: [
            { index: true, element: <Overview /> },
            { path: "pieces", element: <PiecesList /> },
            { path: "pieces/:id", element: <PieceEditorRoute /> },
            { path: "paintings", element: <PaintingsList /> },
            { path: "paintings/:id", element: <PaintingEditorRoute /> },
            { path: "journal", element: <JournalList /> },
            { path: "journal/:slug", element: <JournalEditorRoute /> },
            { path: "site", element: <SiteDetailsPage /> },
            { path: "photo-guide", element: <PhotoGuidePage /> },
            { path: "*", element: <Navigate to="/" replace /> },
          ],
        },
      ],
      { basename: "/admin" },
    ),
  );
  return (
    <ContentProvider onExpired={onExpired}>
      <RouterProvider router={router} />
    </ContentProvider>
  );
}

export default function AdminApp() {
  const [status, setStatus] = useState<Status>({ state: "checking" });

  const check = useCallback(async () => {
    try {
      const session = await api<SessionResponse>("session");
      setStatus({ state: "in", user: session.user });
    } catch (err) {
      const setupProblem = err instanceof ApiError && err.status === 503 ? err.message : null;
      setStatus({ state: "out", setupProblem });
    }
  }, []);

  useEffect(() => {
    void check();
  }, [check]);

  const logout = useCallback(async () => {
    try {
      await api("logout", { method: "POST" });
    } finally {
      setStatus({ state: "out", setupProblem: null });
    }
  }, []);

  const expired = useCallback(() => setStatus({ state: "out", setupProblem: null }), []);

  return (
    <>
      {status.state === "checking" ? <p className="p-8 text-soft">Opening the admin…</p> : null}
      {status.state === "out" ? <LoginPage onDone={() => void check()} setupProblem={status.setupProblem} /> : null}
      {status.state === "in" ? <AuthedApp user={status.user} onLogout={() => void logout()} onExpired={expired} /> : null}
      <Toaster position="top-center" richColors closeButton />
    </>
  );
}
