import { ArrowLeft, ArrowRight, ImagePlus, Loader2, Trash2 } from "lucide-react";
import { useRef, useState, type Dispatch, type SetStateAction } from "react";
import { PHOTO_VIEWS } from "@/content/schema";
import { cn } from "@/lib/utils";
import { useContent } from "./content";
import { PHOTO_ACCEPT, PhotoError, preparePhoto, type CropFocus, type PhotoKind, type PreparedPhoto } from "./image";
import { Button, Counter, Notice, Select, TextArea } from "./ui";

export interface PhotoItem {
  key: string;
  /** Set when the photo is already on the website. */
  path?: string;
  /** Set when the photo was just added here and is waiting to be published. */
  prepared?: PreparedPhoto;
  file?: File;
  focus: CropFocus;
  busy?: boolean;
  alt: string;
  colour: string;
  view: string;
}

let counter = 0;
export const photoKey = () => `photo-${Date.now()}-${(counter += 1)}`;

export const existingPhoto = (path: string, alt = ""): PhotoItem => ({
  key: photoKey(),
  path,
  focus: "center",
  alt,
  colour: "",
  view: "front",
});

/** A site image that may have been published moments ago and not be live yet. */
export function SiteImage({ path, alt, className }: { path: string; alt: string; className?: string }) {
  const { imageUrl, fallbackImageUrl } = useContent();
  const [src, setSrc] = useState(imageUrl(path));
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      className={className}
      onError={() => {
        const fallback = fallbackImageUrl(path);
        if (fallback && src !== fallback) setSrc(fallback);
      }}
    />
  );
}

function Thumb({ item, kind, alt }: { item: PhotoItem; kind: PhotoKind; alt: string }) {
  const shape = kind === "product" ? "aspect-[4/5]" : kind === "journal" ? "aspect-video" : "aspect-square";
  return (
    <div className={cn("relative overflow-hidden rounded-lg bg-paper", shape)}>
      {item.prepared ? (
        <img src={item.prepared.url} alt={alt} className={cn("h-full w-full", kind === "art" ? "object-contain" : "object-cover")} />
      ) : item.path ? (
        <SiteImage path={item.path} alt={alt} className={cn("h-full w-full", kind === "art" ? "object-contain" : "object-cover")} />
      ) : null}
      {item.busy ? (
        <div className="absolute inset-0 grid place-items-center bg-white/70 text-[13px] font-medium">
          <span className="inline-flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin" /> Preparing…
          </span>
        </div>
      ) : null}
    </div>
  );
}

function focusLabels(axis: PreparedPhoto["cropAxis"]): Array<[CropFocus, string]> {
  return axis === "horizontal"
    ? [
        ["start", "Keep left"],
        ["center", "Keep middle"],
        ["end", "Keep right"],
      ]
    : [
        ["start", "Keep top"],
        ["center", "Keep middle"],
        ["end", "Keep bottom"],
      ];
}

function useAddPhotos(kind: PhotoKind, setItems: Dispatch<SetStateAction<PhotoItem[]>>, max: number, defaults: Partial<PhotoItem>) {
  const [problems, setProblems] = useState<Array<{ name: string; message: string }>>([]);

  const prepare = async (key: string, file: File, focus: CropFocus) => {
    setItems((items) => items.map((item) => (item.key === key ? { ...item, busy: true } : item)));
    try {
      const prepared = await preparePhoto(file, kind, focus);
      setItems((items) => {
        const next = items.map((item) => {
          if (item.key !== key) return item;
          if (item.prepared) URL.revokeObjectURL(item.prepared.url);
          return { ...item, prepared, focus, busy: false };
        });
        // Where only one photo is allowed, the new one replaces the old one once it is ready.
        return max === 1 ? next.filter((item) => item.key === key) : next;
      });
    } catch (error) {
      const message = error instanceof PhotoError ? error.message : "This photo could not be prepared.";
      setProblems((list) => [...list, { name: file.name, message }]);
      setItems((items) => {
        const item = items.find((entry) => entry.key === key);
        // A re-crop that failed keeps the earlier version; a new photo that failed is removed.
        if (item?.prepared) return items.map((entry) => (entry.key === key ? { ...entry, busy: false } : entry));
        return items.filter((entry) => entry.key !== key);
      });
    }
  };

  const add = (files: FileList | File[], currentCount: number) => {
    const list = Array.from(files);
    const room = max === 1 ? 1 : Math.max(0, max - currentCount);
    if (list.length > room) {
      setProblems((p) => [...p, { name: `${list.length - room} photo(s)`, message: `Only ${max} photo${max === 1 ? "" : "s"} allowed here.` }]);
    }
    const accepted = list.slice(0, room);
    const fresh = accepted.map((file) => ({
      key: photoKey(),
      file,
      focus: "center" as CropFocus,
      busy: true,
      alt: "",
      colour: "",
      view: "front",
      ...defaults,
    }));
    // Keep the alt text when a single photo is replaced.
    setItems((items) => [...items, ...fresh.map((item) => (max === 1 && items[0] ? { ...item, alt: items[0].alt } : item))]);
    fresh.forEach((item, index) => void prepare(item.key, accepted[index], "center"));
  };

  return { problems, setProblems, prepare, add };
}

function DropZone({ onFiles, label, hint }: { onFiles: (files: FileList) => void; label: string; hint: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setOver(false);
        if (event.dataTransfer.files.length) onFiles(event.dataTransfer.files);
      }}
      className={cn(
        "flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-6 text-center",
        over ? "border-accent bg-accent-soft/50" : "border-ink/20 bg-white",
      )}
    >
      <ImagePlus className="h-6 w-6 text-soft" aria-hidden />
      <Button variant="primary" size="sm" onClick={() => input.current?.click()}>
        {label}
      </Button>
      <p className="max-w-sm text-[13px] text-soft">{hint}</p>
      <input
        ref={input}
        type="file"
        accept={PHOTO_ACCEPT}
        multiple={label.toLowerCase().includes("photos")}
        className="sr-only"
        tabIndex={-1}
        onChange={(event) => {
          if (event.target.files?.length) onFiles(event.target.files);
          event.target.value = "";
        }}
      />
    </div>
  );
}

function Problems({ problems, onClear }: { problems: Array<{ name: string; message: string }>; onClear: () => void }) {
  if (problems.length === 0) return null;
  return (
    <Notice tone="bad" title="Some photos were not added">
      <ul className="list-disc space-y-1 pl-5">
        {problems.map((problem, index) => (
          <li key={index}>
            <span className="font-medium">{problem.name}:</span> {problem.message}
          </li>
        ))}
      </ul>
      <button type="button" onClick={onClear} className="mt-2 text-[13px] font-medium underline">
        Dismiss
      </button>
    </Notice>
  );
}

function PhotoFacts({ item, fileName }: { item: PhotoItem; fileName: string | null }) {
  return (
    <div className="space-y-1 text-[12px] leading-snug text-soft">
      {fileName ? (
        <p className="break-all font-mono text-[11.5px] text-ink/80" title="The file name Google will see">
          {fileName}
        </p>
      ) : null}
      {item.prepared ? (
        <p>
          {item.prepared.width} × {item.prepared.height} px · {item.prepared.kb} KB · {item.prepared.ext.toUpperCase()} · not
          published yet
        </p>
      ) : item.path ? (
        <p>On the website</p>
      ) : null}
      {item.prepared?.notes.map((note) => <p key={note}>{note}</p>)}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Several photos (crochet pieces)                                      */
/* ------------------------------------------------------------------ */

export function ProductPhotos({
  items,
  setItems,
  colours,
  fileNameFor,
  showErrors,
}: {
  items: PhotoItem[];
  setItems: Dispatch<SetStateAction<PhotoItem[]>>;
  colours: string[];
  fileNameFor: (item: PhotoItem, index: number) => string | null;
  showErrors: boolean;
}) {
  const MAX = 8;
  const { problems, setProblems, prepare, add } = useAddPhotos("product", setItems, MAX, { colour: colours[0] ?? "" });

  const update = (key: string, patch: Partial<PhotoItem>) =>
    setItems((list) => list.map((item) => (item.key === key ? { ...item, ...patch } : item)));
  const move = (index: number, by: number) =>
    setItems((list) => {
      const next = [...list];
      const [item] = next.splice(index, 1);
      next.splice(index + by, 0, item);
      return next;
    });

  return (
    <div className="space-y-4">
      {items.length > 0 ? (
        <ol className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item, index) => {
            const role = index === 0 ? "Main photo" : index === 1 ? "Hover photo" : `Photo ${index + 1}`;
            const roleHelp =
              index === 0
                ? "Shown in the shop grid, on Google and when shared."
                : index === 1
                  ? "Shown when a shopper's pointer rests on the piece."
                  : "Shown on the piece's own page.";
            const altMin = index === 0 ? 15 : 5;
            const altBad = showErrors && item.alt.trim().length < altMin;
            return (
              <li key={item.key} className="rounded-xl border border-line bg-white p-3">
                <div className="mb-2 flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[14px] font-semibold">{role}</p>
                    <p className="text-[12px] text-soft">{roleHelp}</p>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button
                      type="button"
                      aria-label="Move earlier"
                      disabled={index === 0}
                      onClick={() => move(index, -1)}
                      className="grid h-9 w-9 place-items-center rounded-lg border border-line hover:bg-paper disabled:opacity-30"
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Move later"
                      disabled={index === items.length - 1}
                      onClick={() => move(index, 1)}
                      className="grid h-9 w-9 place-items-center rounded-lg border border-line hover:bg-paper disabled:opacity-30"
                    >
                      <ArrowRight className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Remove photo"
                      onClick={() => {
                        if (item.prepared) URL.revokeObjectURL(item.prepared.url);
                        setItems((list) => list.filter((entry) => entry.key !== item.key));
                      }}
                      className="grid h-9 w-9 place-items-center rounded-lg border border-line text-bad hover:bg-bad-soft"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <Thumb item={item} kind="product" alt={item.alt} />

                {item.prepared && item.file && item.prepared.cropAxis !== "none" ? (
                  <div className="mt-2 flex flex-wrap gap-1" role="group" aria-label="Which part to keep">
                    {focusLabels(item.prepared.cropAxis).map(([focus, label]) => (
                      <button
                        key={focus}
                        type="button"
                        disabled={item.busy}
                        onClick={() => item.file && void prepare(item.key, item.file, focus)}
                        className={cn(
                          "rounded-full border px-2.5 py-1 text-[12px]",
                          item.focus === focus ? "border-accent bg-accent-soft text-accent" : "border-line hover:bg-paper",
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                ) : null}

                {item.prepared ? (
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <label className="text-[12px] font-semibold">
                      Colour shown
                      <Select
                        value={item.colour}
                        onChange={(event) => update(item.key, { colour: event.target.value })}
                        className="mt-1 py-2 text-[14px]"
                      >
                        <option value="">Not one colour</option>
                        {colours.map((colour) => (
                          <option key={colour} value={colour}>
                            {colour}
                          </option>
                        ))}
                      </Select>
                    </label>
                    <label className="text-[12px] font-semibold">
                      Angle
                      <Select
                        value={item.view}
                        onChange={(event) => update(item.key, { view: event.target.value })}
                        className="mt-1 py-2 text-[14px]"
                      >
                        {PHOTO_VIEWS.map((view) => (
                          <option key={view} value={view}>
                            {view.replace("-", " ")}
                          </option>
                        ))}
                      </Select>
                    </label>
                  </div>
                ) : null}

                <label className="mt-3 block text-[12px] font-semibold">
                  <span className="flex justify-between">
                    <span>Describe this photo (alt text)</span>
                    <Counter value={item.alt} min={altMin} max={150} ideal={[40, 125]} />
                  </span>
                  <TextArea
                    value={item.alt}
                    rows={2}
                    maxLength={150}
                    invalid={altBad}
                    onChange={(event) => update(item.key, { alt: event.target.value })}
                    placeholder={
                      index === 0
                        ? "e.g. Ocean blue crochet top with floral stitches, laid flat on linen"
                        : "e.g. Close-up of the shell stitch along the hem"
                    }
                    className="mt-1 min-h-[64px] text-[14px]"
                  />
                </label>
                {altBad ? (
                  <p className="mt-1 text-[12px] font-medium text-bad">
                    {index === 0 ? "Describe the main photo in a short sentence (15+ characters)." : "Add a short description."}
                  </p>
                ) : null}

                <div className="mt-2">
                  <PhotoFacts item={item} fileName={fileNameFor(item, index)} />
                </div>
              </li>
            );
          })}
        </ol>
      ) : null}

      <Problems problems={problems} onClear={() => setProblems([])} />

      {items.length < MAX ? (
        <DropZone
          onFiles={(files) => add(files, items.length)}
          label={items.length ? "Add more photos" : "Add photos"}
          hint={`JPEG, PNG, WebP or iPhone photos, at least 1000 px wide. They are cropped to 4:5 and resized to 1600 × 2000 for you. Up to ${MAX}.`}
        />
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* One photo (paintings, journal covers)                                */
/* ------------------------------------------------------------------ */

export function SinglePhoto({
  kind,
  item,
  setItems,
  fileName,
  showErrors,
  altPlaceholder,
}: {
  kind: "art" | "journal";
  item: PhotoItem | undefined;
  setItems: Dispatch<SetStateAction<PhotoItem[]>>;
  fileName: string | null;
  showErrors: boolean;
  altPlaceholder: string;
}) {
  const { problems, setProblems, prepare, add } = useAddPhotos(kind, setItems, 1, {});
  const altBad = showErrors && !!item && item.alt.trim().length < 15;
  return (
    <div className="space-y-4">
      {item ? (
        <div className="grid gap-4 rounded-xl border border-line bg-white p-3 md:grid-cols-[minmax(0,280px)_1fr]">
          <div>
            <Thumb item={item} kind={kind} alt={item.alt} />
            {item.prepared && item.file && item.prepared.cropAxis !== "none" ? (
              <div className="mt-2 flex flex-wrap gap-1" role="group" aria-label="Which part to keep">
                {focusLabels(item.prepared.cropAxis).map(([focus, label]) => (
                  <button
                    key={focus}
                    type="button"
                    disabled={item.busy}
                    onClick={() => item.file && void prepare(item.key, item.file, focus)}
                    className={cn(
                      "rounded-full border px-2.5 py-1 text-[12px]",
                      item.focus === focus ? "border-accent bg-accent-soft text-accent" : "border-line hover:bg-paper",
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
          <div className="space-y-3">
            <label className="block text-[13px] font-semibold">
              <span className="flex justify-between">
                <span>Describe this photo (alt text)</span>
                <Counter value={item.alt} min={15} max={150} ideal={[40, 125]} />
              </span>
              <TextArea
                value={item.alt}
                rows={3}
                maxLength={150}
                invalid={altBad}
                onChange={(event) =>
                  setItems((list) => list.map((entry) => (entry.key === item.key ? { ...entry, alt: event.target.value } : entry)))
                }
                placeholder={altPlaceholder}
                className="mt-1 text-[14px]"
              />
            </label>
            {altBad ? <p className="text-[12px] font-medium text-bad">Describe the photo in a short sentence (15+ characters).</p> : null}
            <PhotoFacts item={item} fileName={fileName} />
            <DropZone
              onFiles={(files) => add(files, 0)}
              label="Replace photo"
              hint={
                kind === "art"
                  ? "The painting keeps its own shape and is resized to 2000 px on the long side."
                  : "Cropped to 16:9 and resized to 1600 × 900."
              }
            />
          </div>
        </div>
      ) : (
        <DropZone
          onFiles={(files) => add(files, 0)}
          label="Add photo"
          hint={
            kind === "art"
              ? "A straight-on photo of the painting, at least 1000 px on its short side. It keeps its own shape."
              : "A landscape photo, at least 1422 × 800 px. It is cropped to 16:9 for you."
          }
        />
      )}
      <Problems problems={problems} onClear={() => setProblems([])} />
    </div>
  );
}
