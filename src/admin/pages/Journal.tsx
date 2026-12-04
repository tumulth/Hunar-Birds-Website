import { ArrowDown, ArrowUp, ExternalLink, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  JOURNAL_CATEGORIES,
  journalFileSchema,
  journalImagePath,
  journalPostSchema,
  readTimeFor,
  slugify,
  type JournalRecord,
} from "@/content/schema";
import { PATHS, useContent } from "../content";
import { ChecksPanel, MobilePublishBar, issuesByField, runPublish, todayIso, useUnsavedGuard } from "../editing";
import { SinglePhoto, SiteImage, existingPhoto, type PhotoItem } from "../photos";
import { Button, ConfirmButton, Counter, Field, Notice, PageHeader, Section, Select, TextArea, TextInput } from "../ui";

export function JournalList() {
  const { data } = useContent();
  return (
    <div>
      <PageHeader
        title="Journal"
        intro="Stories, care guides and studio news. Posts are listed newest first on the website."
        actions={
          <Link to="/journal/new">
            <Button variant="primary">
              <Plus className="h-4 w-4" /> Write a post
            </Button>
          </Link>
        }
      />
      <ul className="panel divide-y divide-line overflow-hidden">
        {data.journal.map((post) => (
          <li key={post.slug}>
            <Link to={`/journal/${post.slug}`} className="flex items-center gap-4 p-3 hover:bg-paper/70 md:p-4">
              <div className="aspect-video w-[112px] shrink-0 overflow-hidden rounded-md bg-paper">
                <SiteImage path={post.image} alt="" className="h-full w-full object-cover" />
              </div>
              <div className="min-w-0">
                <p className="truncate font-semibold">{post.title}</p>
                <p className="text-[13px] text-soft">
                  {post.category} · {post.date} · {post.readTime}
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

interface Draft {
  slug: string;
  slugTouched: boolean;
  title: string;
  excerpt: string;
  date: string;
  category: (typeof JOURNAL_CATEGORIES)[number];
  sections: Array<{ key: string; heading: string; body: string }>;
}

let sectionCounter = 0;
const newSection = (heading = "", body = "") => ({ key: `s${(sectionCounter += 1)}`, heading, body });

const draftFrom = (post?: JournalRecord): Draft =>
  post
    ? {
        slug: post.slug,
        slugTouched: true,
        title: post.title,
        excerpt: post.excerpt,
        date: post.date,
        category: post.category,
        sections: post.sections.map((s) => newSection(s.heading, s.body)),
      }
    : { slug: "", slugTouched: false, title: "", excerpt: "", date: todayIso(), category: JOURNAL_CATEGORIES[0], sections: [newSection()] };

const photosFrom = (post?: JournalRecord) => (post ? [existingPhoto(post.image, post.imageAlt ?? post.title)] : []);
const snapshot = (d: Draft, photos: PhotoItem[]) =>
  JSON.stringify({
    ...d,
    slugTouched: undefined,
    sections: d.sections.map((s) => [s.heading, s.body]),
    p: photos.map((p) => [p.path ?? p.key, p.alt, p.focus]),
  });

const LABELS: Record<string, string> = {
  slug: "Web address",
  title: "Title",
  excerpt: "Summary",
  date: "Date",
  image: "Cover photo",
  sections: "Sections",
};

export function JournalEditorRoute() {
  const { slug } = useParams();
  const location = useLocation();
  const { data } = useContent();
  const post = slug && slug !== "new" ? data.journal.find((p) => p.slug === slug) : undefined;
  if (slug && slug !== "new" && !post) {
    return (
      <Notice tone="warn" title="That post was not found">
        <Link to="/journal" className="underline">Back to the journal</Link>
      </Notice>
    );
  }
  return <JournalEditor key={`${slug}-${location.key}`} post={post} />;
}

function JournalEditor({ post }: { post?: JournalRecord }) {
  const { data, publish } = useContent();
  const navigate = useNavigate();
  const isNew = !post;
  const [draft, setDraft] = useState(() => draftFrom(post));
  const [photos, setPhotos] = useState<PhotoItem[]>(() => photosFrom(post));
  const [initial] = useState(() => snapshot(draftFrom(post), photosFrom(post)));
  const [showErrors, setShowErrors] = useState(false);
  const [busy, setBusy] = useState(false);
  const dirty = snapshot(draft, photos) !== initial;
  const release = useUnsavedGuard(dirty && !busy);
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const setSection = (key: string, patch: Partial<{ heading: string; body: string }>) =>
    setDraft((d) => ({ ...d, sections: d.sections.map((s) => (s.key === key ? { ...s, ...patch } : s)) }));

  const photo = photos[photos.length - 1];
  const plannedPath = useMemo(() => {
    if (!photo?.prepared) return null;
    const taken = data.journal.map((j) => j.image);
    return journalImagePath({ slug: draft.slug || "new-post", taken, ext: photo.prepared.ext });
  }, [photo, draft.slug, data.journal]);

  const sections = draft.sections.map((s) => ({ heading: s.heading.trim(), body: s.body.trim() }));
  const record = {
    slug: draft.slug,
    title: draft.title.trim(),
    excerpt: draft.excerpt.trim(),
    date: draft.date,
    readTime: readTimeFor(sections),
    category: draft.category,
    image: photo?.path ?? (plannedPath ?? "").replace(/^public/, ""),
    imageAlt: photo?.alt.trim() ?? "",
    sections,
  };

  const errors = useMemo(() => {
    const parsed = journalPostSchema.safeParse(record);
    const out: Record<string, string> = parsed.success ? {} : issuesByField(parsed.error.issues);
    if (!photo) out.image = "Add a cover photo";
    else if (photo.busy) out.image = "Wait for the photo to finish preparing";
    else if (photo.alt.trim().length < 15) out.image = "Describe the cover photo in a short sentence";
    if (data.journal.some((p) => p.slug === draft.slug && p.slug !== post?.slug)) out.slug = "Another post already uses this web address";
    if (sections.some((s) => s.heading.length < 3 || s.body.length < 20)) {
      out.sections = "Every section needs a heading (3+ characters) and some text (20+ characters)";
    }
    delete out.imageAlt;
    delete out.readTime;
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(record), photo, data.journal, post?.slug]);
  const problems = Object.entries(errors).map(([field, message]) => ({ field, label: LABELS[field] ?? field, message }));
  const err = (field: string) => (showErrors ? errors[field] : undefined);

  const handlePublish = async () => {
    setShowErrors(true);
    if (problems.length) {
      document.getElementById(`field-${problems[0].field}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    const list = isNew ? [record, ...data.journal] : data.journal.map((p) => (p.slug === post.slug ? record : p));
    if (!journalFileSchema.safeParse(list).success) return;
    const uploads = photo?.prepared && plannedPath ? [{ path: plannedPath, photo: photo.prepared }] : [];
    const deletes = post && post.image !== record.image && post.image.startsWith("/images/") ? [`public${post.image}`] : [];
    setBusy(true);
    const ok = await runPublish(
      (progress) =>
        publish({
          message: `${isNew ? "Add" : "Update"} journal post "${record.title}"`,
          changes: { [PATHS.journal]: list },
          uploads,
          deletes,
          onProgress: progress,
        }),
      isNew ? "The post was published" : "The post was updated",
    );
    setBusy(false);
    if (ok) {
      release();
      navigate(`/journal/${record.slug}`, { replace: true });
    }
  };

  const handleDelete = async () => {
    if (!post) return;
    setBusy(true);
    const ok = await runPublish(
      (progress) =>
        publish({
          message: `Remove journal post "${post.title}"`,
          changes: { [PATHS.journal]: data.journal.filter((p) => p.slug !== post.slug) },
          deletes: post.image.startsWith("/images/") ? [`public${post.image}`] : [],
          onProgress: progress,
        }),
      "The post was removed",
    );
    setBusy(false);
    if (ok) {
      release();
      navigate("/journal", { replace: true });
    }
  };

  return (
    <div className="pb-24 lg:pb-0">
      <PageHeader
        title={isNew ? "Write a journal post" : post.title}
        intro={
          <>
            <Link to="/journal" className="text-accent hover:underline">All posts</Link>
            {post ? (
              <>
                {" · "}
                <a href={`/journal/${post.slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-accent hover:underline">
                  View on the website <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </>
            ) : null}
          </>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <div className="space-y-6">
          <Section title="1. The post">
            <Field label="Title" htmlFor="title" id="field-title" error={err("title")} aside={<Counter value={draft.title} min={5} max={80} />} hint="Clear beats clever: say what the reader will learn, e.g. 'How to wash a crochet top'.">
              <TextInput
                id="title"
                maxLength={80}
                value={draft.title}
                onChange={(e) => {
                  const title = e.target.value;
                  setDraft((d) => ({ ...d, title, slug: isNew && !d.slugTouched ? slugify(title) : d.slug }));
                }}
              />
            </Field>
            <Field label="Web address" htmlFor="slug" id="field-slug" error={err("slug")} hint={isNew ? "Made from the title. Fixed after publishing." : "Fixed after publishing so links keep working."}>
              <div className="flex overflow-hidden rounded-lg border border-line bg-paper">
                <span className="flex items-center px-3 font-mono text-[13px] text-soft">/journal/</span>
                <input
                  id="slug"
                  value={draft.slug}
                  disabled={!isNew}
                  onChange={(e) => setDraft((d) => ({ ...d, slug: slugify(e.target.value), slugTouched: true }))}
                  className="min-w-0 flex-1 bg-white px-3 py-2.5 font-mono text-[14px] focus:outline-none disabled:bg-paper disabled:text-soft"
                />
              </div>
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Category" htmlFor="cat" id="field-category">
                <Select id="cat" value={draft.category} onChange={(e) => set("category", e.target.value as Draft["category"])}>
                  {JOURNAL_CATEGORIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Date" htmlFor="date" id="field-date" error={err("date")}>
                <TextInput id="date" type="date" value={draft.date} onChange={(e) => set("date", e.target.value)} />
              </Field>
            </div>
            <Field label="Summary" htmlFor="excerpt" id="field-excerpt" error={err("excerpt")} aside={<Counter value={draft.excerpt} min={30} max={200} ideal={[120, 160]} />} hint="Shown on the journal page and used as the Google description.">
              <TextArea id="excerpt" rows={3} maxLength={200} value={draft.excerpt} onChange={(e) => set("excerpt", e.target.value)} />
            </Field>
          </Section>

          <Section
            title="2. Cover photo"
            id="field-image"
            intro={
              <>
                A wide photo, cropped to 16:9 and saved as <code className="font-mono text-[13px]">/images/journal/{draft.slug || "title"}-cover.webp</code>.
              </>
            }
          >
            {err("image") ? <Notice tone="bad">{err("image")}</Notice> : null}
            <SinglePhoto
              kind="journal"
              item={photo}
              setItems={setPhotos}
              showErrors={showErrors}
              fileName={photo?.path ? photo.path.split("/").pop() ?? null : plannedPath?.split("/").pop() ?? null}
              altPlaceholder="e.g. Hands crocheting a sage cotton top beside a basket of yarn"
            />
          </Section>

          <Section title="3. Write it" id="field-sections" intro={`Break the post into short sections, each with a heading. Reading time is worked out for you: ${record.readTime}.`}>
            {err("sections") ? <Notice tone="bad">{err("sections")}</Notice> : null}
            {draft.sections.map((section, index) => (
              <div key={section.key} className="rounded-xl border border-line bg-white p-4">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <p className="text-[14px] font-semibold">Section {index + 1}</p>
                  <div className="flex gap-1">
                    <button type="button" aria-label="Move up" disabled={index === 0} onClick={() => setDraft((d) => { const s = [...d.sections]; [s[index - 1], s[index]] = [s[index], s[index - 1]]; return { ...d, sections: s }; })} className="grid h-9 w-9 place-items-center rounded-lg border border-line hover:bg-paper disabled:opacity-30">
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button type="button" aria-label="Move down" disabled={index === draft.sections.length - 1} onClick={() => setDraft((d) => { const s = [...d.sections]; [s[index + 1], s[index]] = [s[index], s[index + 1]]; return { ...d, sections: s }; })} className="grid h-9 w-9 place-items-center rounded-lg border border-line hover:bg-paper disabled:opacity-30">
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button type="button" aria-label="Remove section" disabled={draft.sections.length === 1} onClick={() => setDraft((d) => ({ ...d, sections: d.sections.filter((s) => s.key !== section.key) }))} className="grid h-9 w-9 place-items-center rounded-lg border border-line text-bad hover:bg-bad-soft disabled:opacity-30">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <TextInput aria-label={`Section ${index + 1} heading`} placeholder="Heading" maxLength={100} value={section.heading} onChange={(e) => setSection(section.key, { heading: e.target.value })} className="font-semibold" />
                <TextArea aria-label={`Section ${index + 1} text`} placeholder="Text. Leave an empty line between paragraphs." rows={6} maxLength={3000} value={section.body} onChange={(e) => setSection(section.key, { body: e.target.value })} className="mt-2" />
              </div>
            ))}
            {draft.sections.length < 20 ? (
              <Button onClick={() => set("sections", [...draft.sections, newSection()])}>
                <Plus className="h-4 w-4" /> Add a section
              </Button>
            ) : null}
          </Section>

          {post ? (
            <div className="panel flex flex-wrap items-center justify-between gap-3 p-5">
              <div>
                <h2 className="text-[19px]">Remove this post</h2>
                <p className="text-[14px] text-soft">Takes it off the journal.</p>
              </div>
              <ConfirmButton
                trigger={<Button variant="danger" disabled={busy}>Remove post</Button>}
                title={`Remove "${post.title}"?`}
                description="It disappears from the journal. This cannot be undone from the admin."
                confirmLabel="Remove it"
                onConfirm={() => void handleDelete()}
              />
            </div>
          ) : null}
        </div>
        <aside className="lg:sticky lg:top-6">
          <ChecksPanel problems={problems} strict={showErrors} busy={busy} dirty={dirty} onPublish={() => void handlePublish()} publishLabel={isNew ? "Publish this post" : "Publish changes"} />
        </aside>
      </div>
      <MobilePublishBar busy={busy} dirty={dirty} problemCount={showErrors ? problems.length : 0} onPublish={() => void handlePublish()} />
    </div>
  );
}
