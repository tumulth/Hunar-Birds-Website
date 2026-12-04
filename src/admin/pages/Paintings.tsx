import { ExternalLink, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { ART_TYPES, artImagePath, artworkSchema, artworksFileSchema, slugify, type ArtworkRecord } from "@/content/schema";
import { PATHS, useContent } from "../content";
import { ChecksPanel, MobilePublishBar, issuesByField, runPublish, useUnsavedGuard } from "../editing";
import { SinglePhoto, SiteImage, existingPhoto, type PhotoItem } from "../photos";
import { Button, ChoiceCards, ConfirmButton, Counter, Field, Notice, PageHeader, Section, TextArea, TextInput } from "../ui";

const MEDIUM_PRESETS = ["Acrylic on canvas", "Watercolour on paper", "Gouache on paper", "Oil on canvas", "Ink and acrylic on paper", "Mixed media on canvas"];
const PRINT_PRESETS = ["A4 (21 × 29.7 cm)", "A3 (29.7 × 42 cm)", "30 × 40 cm", "45 × 60 cm"];
const TYPE_HELP: Record<(typeof ART_TYPES)[number], string> = {
  portrait: "Taller than wide, or a figure or deity study. Shows under the gallery's 'Portrait' filter.",
  landscape: "Wider than tall, or a scene or place. Shows under the gallery's 'Landscape' filter.",
};
const formatInr = (value: number) => `₹${value.toLocaleString("en-IN")}`;

export function PaintingsList() {
  const { data } = useContent();
  return (
    <div>
      <PageHeader
        title="Paintings"
        intro="Original paintings in the art gallery. Each one is also offered as a print."
        actions={
          <Link to="/paintings/new">
            <Button variant="primary">
              <Plus className="h-4 w-4" /> Add a painting
            </Button>
          </Link>
        }
      />
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data.artworks.map((art) => (
          <li key={art.id}>
            <Link to={`/paintings/${art.id}`} className="panel block overflow-hidden hover:border-ink/30">
              <div className="aspect-[4/3] bg-paper">
                <SiteImage path={art.image} alt="" className="h-full w-full object-contain" />
              </div>
              <div className="p-4">
                <p className="font-semibold">{art.title}</p>
                <p className="text-[13px] text-soft">
                  {art.type === "portrait" ? "Portrait" : "Landscape"} · original {formatInr(art.originalPrice)} · print {formatInr(art.printPrice)}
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
  id: string;
  slugTouched: boolean;
  title: string;
  type: (typeof ART_TYPES)[number];
  originalPrice: string;
  printPrice: string;
  description: string;
  longDescription: string;
  medium: string;
  printSize: string;
}

const draftFrom = (art?: ArtworkRecord): Draft =>
  art
    ? {
        id: art.id,
        slugTouched: true,
        title: art.title,
        type: art.type,
        originalPrice: String(art.originalPrice),
        printPrice: String(art.printPrice),
        description: art.description,
        longDescription: art.longDescription,
        medium: art.medium,
        printSize: art.printSize,
      }
    : { id: "", slugTouched: false, title: "", type: "portrait", originalPrice: "", printPrice: "", description: "", longDescription: "", medium: "", printSize: "" };

const photosFrom = (art?: ArtworkRecord) => (art ? [existingPhoto(art.image, art.imageAlt ?? `${art.title}, original painting by Hunar Birds`)] : []);
const snapshot = (d: Draft, photos: PhotoItem[]) => JSON.stringify({ ...d, slugTouched: undefined, p: photos.map((p) => [p.path ?? p.key, p.alt, p.focus]) });

const LABELS: Record<string, string> = {
  id: "Web address",
  title: "Title",
  image: "Photo",
  imageAlt: "Photo description",
  originalPrice: "Original price",
  printPrice: "Print price",
  description: "Short description",
  longDescription: "Full description",
  medium: "Medium",
  printSize: "Print size",
};

export function PaintingEditorRoute() {
  const { id } = useParams();
  const location = useLocation();
  const { data } = useContent();
  const art = id && id !== "new" ? data.artworks.find((a) => a.id === id) : undefined;
  if (id && id !== "new" && !art) {
    return (
      <Notice tone="warn" title="That painting was not found">
        <Link to="/paintings" className="underline">Back to all paintings</Link>
      </Notice>
    );
  }
  return <PaintingEditor key={`${id}-${location.key}`} art={art} />;
}

function PaintingEditor({ art }: { art?: ArtworkRecord }) {
  const { data, publish } = useContent();
  const navigate = useNavigate();
  const isNew = !art;
  const [draft, setDraft] = useState(() => draftFrom(art));
  const [photos, setPhotos] = useState<PhotoItem[]>(() => photosFrom(art));
  const [initial] = useState(() => snapshot(draftFrom(art), photosFrom(art)));
  const [showErrors, setShowErrors] = useState(false);
  const [busy, setBusy] = useState(false);
  const dirty = snapshot(draft, photos) !== initial;
  const release = useUnsavedGuard(dirty && !busy);
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));

  const photo = photos[photos.length - 1];
  const plannedPath = useMemo(() => {
    if (!photo?.prepared) return null;
    const taken = [...data.artworks.map((a) => a.image), ...data.journal.map((j) => j.image)];
    return artImagePath({ slug: draft.id || "new-painting", kind: "painting", taken, ext: photo.prepared.ext });
  }, [photo, draft.id, data.artworks, data.journal]);

  const record = {
    id: draft.id,
    title: draft.title.trim(),
    type: draft.type,
    image: photo?.path ?? (plannedPath ?? "").replace(/^public/, ""),
    imageAlt: photo?.alt.trim() ?? "",
    originalPrice: draft.originalPrice ? Number(draft.originalPrice) : Number.NaN,
    printPrice: draft.printPrice ? Number(draft.printPrice) : Number.NaN,
    description: draft.description.trim(),
    longDescription: draft.longDescription.trim(),
    medium: draft.medium.trim(),
    printSize: draft.printSize.trim(),
  };

  const errors = useMemo(() => {
    const parsed = artworkSchema.safeParse(record);
    const out: Record<string, string> = parsed.success ? {} : issuesByField(parsed.error.issues);
    if (!photo) out.image = "Add a photo of the painting";
    else if (photo.busy) out.image = "Wait for the photo to finish preparing";
    else if (photo.alt.trim().length < 15) out.image = "Describe the photo in a short sentence";
    if (data.artworks.some((a) => a.id === draft.id && a.id !== art?.id)) out.id = "Another painting already uses this web address";
    if (Number.isNaN(record.originalPrice)) out.originalPrice = "Add the price of the original";
    if (Number.isNaN(record.printPrice)) out.printPrice = "Add the price of a print";
    delete out.imageAlt;
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(record), photo, data.artworks, art?.id]);
  const problems = Object.entries(errors).map(([field, message]) => ({ field, label: LABELS[field] ?? field, message }));
  const err = (field: string) => (showErrors ? errors[field] : undefined);

  const handlePublish = async () => {
    setShowErrors(true);
    if (problems.length) {
      document.getElementById(`field-${problems[0].field}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    const list = isNew ? [record, ...data.artworks] : data.artworks.map((a) => (a.id === art.id ? record : a));
    if (!artworksFileSchema.safeParse(list).success) return;
    const uploads = photo?.prepared && plannedPath ? [{ path: plannedPath, photo: photo.prepared }] : [];
    const deletes = art && art.image !== record.image && art.image.startsWith("/images/") ? [`public${art.image}`] : [];
    setBusy(true);
    const ok = await runPublish(
      (progress) =>
        publish({
          message: `${isNew ? "Add" : "Update"} painting "${record.title}"`,
          changes: { [PATHS.artworks]: list },
          uploads,
          deletes,
          onProgress: progress,
        }),
      isNew ? `"${record.title}" was added` : `"${record.title}" was updated`,
    );
    setBusy(false);
    if (ok) {
      release();
      navigate(`/paintings/${record.id}`, { replace: true });
    }
  };

  const handleDelete = async () => {
    if (!art) return;
    setBusy(true);
    const ok = await runPublish(
      (progress) =>
        publish({
          message: `Remove painting "${art.title}"`,
          changes: { [PATHS.artworks]: data.artworks.filter((a) => a.id !== art.id) },
          deletes: art.image.startsWith("/images/") ? [`public${art.image}`] : [],
          onProgress: progress,
        }),
      `"${art.title}" was removed`,
    );
    setBusy(false);
    if (ok) {
      release();
      navigate("/paintings", { replace: true });
    }
  };

  return (
    <div className="pb-24 lg:pb-0">
      <PageHeader
        title={isNew ? "Add a painting" : art.title}
        intro={
          <>
            <Link to="/paintings" className="text-accent hover:underline">All paintings</Link>
            {art ? (
              <>
                {" · "}
                <a href={`/art/${art.id}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-accent hover:underline">
                  View on the website <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </>
            ) : null}
          </>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <div className="space-y-6">
          <Section title="1. The painting">
            <Field label="Title" htmlFor="title" id="field-title" error={err("title")} aside={<Counter value={draft.title} min={3} max={60} />}>
              <TextInput
                id="title"
                maxLength={60}
                value={draft.title}
                onChange={(e) => {
                  const title = e.target.value;
                  setDraft((d) => ({ ...d, title, id: isNew && !d.slugTouched ? slugify(title) : d.id }));
                }}
              />
            </Field>
            <Field label="Web address" htmlFor="slug" id="field-id" error={err("id")} hint={isNew ? "Made from the title. Fixed after publishing." : "Fixed after publishing so links keep working."}>
              <div className="flex overflow-hidden rounded-lg border border-line bg-paper">
                <span className="flex items-center px-3 font-mono text-[13px] text-soft">/art/</span>
                <input
                  id="slug"
                  value={draft.id}
                  disabled={!isNew}
                  onChange={(e) => setDraft((d) => ({ ...d, id: slugify(e.target.value), slugTouched: true }))}
                  className="min-w-0 flex-1 bg-white px-3 py-2.5 font-mono text-[14px] focus:outline-none disabled:bg-paper disabled:text-soft"
                />
              </div>
            </Field>
            <Field label="Gallery filter" id="field-type">
              <ChoiceCards
                name="type"
                columns={2}
                value={draft.type}
                onChange={(v) => set("type", v)}
                options={ART_TYPES.map((value) => ({ value, title: value === "portrait" ? "Portrait" : "Landscape", help: TYPE_HELP[value] }))}
              />
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Original price" htmlFor="op" id="field-originalPrice" error={err("originalPrice")}>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-soft">₹</span>
                  <TextInput id="op" inputMode="numeric" className="pl-7" value={draft.originalPrice} onChange={(e) => set("originalPrice", e.target.value.replace(/\D/g, ""))} />
                </div>
              </Field>
              <Field label="Print price" htmlFor="pp" id="field-printPrice" error={err("printPrice")}>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-soft">₹</span>
                  <TextInput id="pp" inputMode="numeric" className="pl-7" value={draft.printPrice} onChange={(e) => set("printPrice", e.target.value.replace(/\D/g, ""))} />
                </div>
              </Field>
              <Field label="Medium" htmlFor="medium" id="field-medium" error={err("medium")} hint="e.g. Acrylic on canvas">
                <TextInput id="medium" list="mediums" maxLength={80} value={draft.medium} onChange={(e) => set("medium", e.target.value)} />
                <datalist id="mediums">{MEDIUM_PRESETS.map((m) => <option key={m} value={m} />)}</datalist>
              </Field>
              <Field label="Print size" htmlFor="ps" id="field-printSize" error={err("printSize")} hint="e.g. A3 (29.7 × 42 cm)">
                <TextInput id="ps" list="printsizes" maxLength={80} value={draft.printSize} onChange={(e) => set("printSize", e.target.value)} />
                <datalist id="printsizes">{PRINT_PRESETS.map((m) => <option key={m} value={m} />)}</datalist>
              </Field>
            </div>
          </Section>

          <Section
            title="2. Photo"
            id="field-image"
            intro={
              <>
                Photograph it straight on, in daylight, without glare. The admin keeps the painting's shape and saves it as{" "}
                <code className="font-mono text-[13px]">/images/art/{draft.id || "title"}-painting.webp</code>.
              </>
            }
          >
            {err("image") ? <Notice tone="bad">{err("image")}</Notice> : null}
            <SinglePhoto
              kind="art"
              item={photo}
              setItems={setPhotos}
              showErrors={showErrors}
              fileName={photo?.path ? photo.path.split("/").pop() ?? null : plannedPath?.split("/").pop() ?? null}
              altPlaceholder="e.g. Madhubani-style peacock painting in red and ochre with fine line borders"
            />
          </Section>

          <Section title="3. Describe it">
            <Field label="Short description" htmlFor="d" id="field-description" error={err("description")} aside={<Counter value={draft.description} min={20} max={200} />} hint="Shown under the title in the gallery.">
              <TextArea id="d" rows={2} maxLength={200} value={draft.description} onChange={(e) => set("description", e.target.value)} />
            </Field>
            <Field label="Full description" htmlFor="ld" id="field-longDescription" error={err("longDescription")} aside={<Counter value={draft.longDescription} min={40} max={1500} />} hint="The story of the painting, shown on its own page.">
              <TextArea id="ld" rows={6} maxLength={1500} value={draft.longDescription} onChange={(e) => set("longDescription", e.target.value)} />
            </Field>
          </Section>

          {art ? (
            <div className="panel flex flex-wrap items-center justify-between gap-3 p-5">
              <div>
                <h2 className="text-[19px]">Remove this painting</h2>
                <p className="text-[14px] text-soft">Takes it out of the gallery.</p>
              </div>
              <ConfirmButton
                trigger={<Button variant="danger" disabled={busy}>Remove painting</Button>}
                title={`Remove "${art.title}"?`}
                description="It disappears from the gallery. This cannot be undone from the admin."
                confirmLabel="Remove it"
                onConfirm={() => void handleDelete()}
              />
            </div>
          ) : null}
        </div>
        <aside className="lg:sticky lg:top-6">
          <ChecksPanel problems={problems} strict={showErrors} busy={busy} dirty={dirty} onPublish={() => void handlePublish()} publishLabel={isNew ? "Publish this painting" : "Publish changes"} />
        </aside>
      </div>
      <MobilePublishBar busy={busy} dirty={dirty} problemCount={showErrors ? problems.length : 0} onPublish={() => void handlePublish()} />
    </div>
  );
}
