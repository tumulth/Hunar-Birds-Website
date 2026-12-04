import { ExternalLink, MapPin, Plus, Search, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  CATEGORY_INFO,
  PRODUCT_CATEGORIES,
  SEARCH_KEYWORDS,
  SECTION_TAG_INFO,
  STOCK_INFO,
  STOCK_STATUSES,
  deriveSectionTags,
  productImagePath,
  productPlacements,
  productSchema,
  productsFileSchema,
  slugify,
  type ProductCategory,
  type ProductRecord,
  type ProductStockStatus,
} from "@/content/schema";
import { cn } from "@/lib/utils";
import { PATHS, useContent } from "../content";
import { ChecksPanel, MobilePublishBar, issuesByField, runPublish, useUnsavedGuard } from "../editing";
import { ProductPhotos, SiteImage, existingPhoto, type PhotoItem } from "../photos";
import {
  Badge,
  Button,
  ChipList,
  ChoiceCards,
  ConfirmButton,
  Counter,
  Field,
  Notice,
  PageHeader,
  Section,
  Select,
  TextArea,
  TextInput,
  ToggleCard,
} from "../ui";

/* ------------------------------------------------------------------ */
/* Presets                                                             */
/* ------------------------------------------------------------------ */

const SIZE_PRESETS: Record<ProductCategory, string[]> = {
  wearables: ["XS", "S", "M", "L", "XL", "XXL", "Custom fit", "0-6 months", "6-12 months", "1-2 years", "2-3 years"],
  accessories: ["One size", "Adjustable", "Kids", "Adult"],
  home: ["Small", "Medium", "Large", "Custom size"],
};
const MATERIAL_PRESETS = [
  "Mercerized cotton yarn",
  "Milk cotton yarn",
  "Bamboo cotton yarn",
  "Acrylic yarn",
  "Wool blend yarn",
  "Wooden beads",
  "Soft cotton lining",
];
const CARE_PRESETS = [
  "Hand wash cold",
  "Dry flat in shade",
  "Do not wring",
  "Do not tumble dry",
  "Store folded",
  "Spot clean only",
  "Keep away from direct sunlight",
];
const COLOUR_PRESETS = ["Ivory", "Sage", "Blush pink", "Lavender", "Mustard", "Terracotta", "Ocean blue", "Custom palette"];

const formatInr = (value: number) => `₹${value.toLocaleString("en-IN")}`;

/* ------------------------------------------------------------------ */
/* The list                                                            */
/* ------------------------------------------------------------------ */

export function PiecesList() {
  const { data } = useContent();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"all" | ProductCategory>("all");

  const visible = data.products.filter((product) => {
    if (category !== "all" && product.category !== category) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return [product.name, product.collection, ...product.colorOptions, ...product.keywords].join(" ").toLowerCase().includes(q);
  });

  return (
    <div>
      <PageHeader
        title="Crochet pieces"
        intro="Everything in the crochet shop. The ticks on each piece decide exactly which shop tabs and homepage rows it appears in."
        actions={
          <Link to="/pieces/new">
            <Button variant="primary">
              <Plus className="h-4 w-4" /> Add a piece
            </Button>
          </Link>
        }
      />

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <label className="relative min-w-[220px] flex-1">
          <span className="sr-only">Search pieces</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-soft" />
          <TextInput value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by name, colour or collection" className="pl-9" />
        </label>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by category">
          {(["all", ...PRODUCT_CATEGORIES] as const).map((value) => {
            const count = value === "all" ? data.products.length : data.products.filter((p) => p.category === value).length;
            return (
              <button
                key={value}
                type="button"
                onClick={() => setCategory(value)}
                aria-pressed={category === value}
                className={cn(
                  "min-h-[40px] rounded-full border px-3.5 text-[14px]",
                  category === value ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink/30",
                )}
              >
                {value === "all" ? "All" : CATEGORY_INFO[value].label} <span className="opacity-70">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {visible.length === 0 ? (
        <Notice>No pieces match that search.</Notice>
      ) : (
        <ul className="panel divide-y divide-line overflow-hidden">
          {visible.map((product) => (
            <li key={product.id}>
              <Link to={`/pieces/${product.id}`} className="flex items-center gap-4 p-3 hover:bg-paper/70 md:p-4">
                <div className="h-[75px] w-[60px] shrink-0 overflow-hidden rounded-md bg-paper">
                  <SiteImage path={product.images[0]} alt="" className="h-full w-full object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[16px] font-semibold">{product.name}</p>
                  <p className="text-[13px] text-soft">
                    {CATEGORY_INFO[product.category].label} · {formatInr(product.priceInr)} · {STOCK_INFO[product.stockStatus].label}
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {product.featured ? <Badge tone="accent">Pinned</Badge> : null}
                    {product.tags.map((tag) => (
                      <Badge key={tag} tone={tag === "bestseller" ? "accent" : tag === "ready-to-ship" ? "ok" : "plain"}>
                        {SECTION_TAG_INFO[tag].label}
                      </Badge>
                    ))}
                  </div>
                </div>
                <span className="hidden text-[14px] font-medium text-accent sm:inline">Edit</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* The editor                                                          */
/* ------------------------------------------------------------------ */

interface Draft {
  id: string;
  slugTouched: boolean;
  name: string;
  price: string;
  category: ProductCategory;
  stockStatus: ProductStockStatus;
  leadFrom: string;
  leadTo: string;
  leadUnit: "days" | "weeks";
  bestSeller: boolean;
  featured: boolean;
  customFit: boolean;
  giftable: boolean;
  littleOnes: boolean;
  keywords: string[];
  shortDescription: string;
  description: string;
  materials: string[];
  sizes: string[];
  dimensions: string[];
  care: string[];
  colorOptions: string[];
  customizationNote: string;
  suitableFor: string;
  collection: string;
  seoDescription: string;
}

function parseLeadTime(value: string) {
  const match = value.match(/^(\d{1,2})(?: to (\d{1,2}))? (days?|weeks?)$/);
  if (!match) return { leadFrom: "5", leadTo: "7", leadUnit: "days" as const };
  return { leadFrom: match[1], leadTo: match[2] ?? "", leadUnit: (match[3].startsWith("week") ? "weeks" : "days") as "days" | "weeks" };
}

export function buildLeadTime(from: string, to: string, unit: "days" | "weeks") {
  const a = from.trim();
  const b = to.trim();
  if (!a) return "";
  const single = !b && a === "1";
  const word = single ? unit.slice(0, -1) : unit;
  return b ? `${a} to ${b} ${word}` : `${a} ${word}`;
}

function draftFrom(product?: ProductRecord): Draft {
  if (!product) {
    return {
      id: "",
      slugTouched: false,
      name: "",
      price: "",
      category: "wearables",
      stockStatus: "made-to-order",
      leadFrom: "5",
      leadTo: "7",
      leadUnit: "days",
      bestSeller: false,
      featured: false,
      customFit: false,
      giftable: false,
      littleOnes: false,
      keywords: [],
      shortDescription: "",
      description: "",
      materials: [],
      sizes: [],
      dimensions: [],
      care: ["Hand wash cold", "Dry flat in shade"],
      colorOptions: [],
      customizationNote: "",
      suitableFor: "",
      collection: "",
      seoDescription: "",
    };
  }
  return {
    id: product.id,
    slugTouched: true,
    name: product.name,
    price: String(product.priceInr),
    category: product.category,
    stockStatus: product.stockStatus,
    ...parseLeadTime(product.leadTime),
    bestSeller: product.bestSeller,
    featured: product.featured,
    customFit: product.tags.includes("custom-fit"),
    giftable: product.tags.includes("giftable"),
    littleOnes: product.tags.includes("little-ones"),
    keywords: [...product.keywords],
    shortDescription: product.shortDescription,
    description: product.description,
    materials: [...product.materials],
    sizes: [...product.sizes],
    dimensions: [...product.dimensions],
    care: [...product.care],
    colorOptions: [...product.colorOptions],
    customizationNote: product.customizationNote,
    suitableFor: product.suitableFor,
    collection: product.collection,
    seoDescription: product.seoDescription,
  };
}

function photosFrom(product?: ProductRecord): PhotoItem[] {
  if (!product) return [];
  // Older pieces have no description for their extra photos; start from the words the site shows today.
  return product.images.map((path, index) =>
    existingPhoto(
      path,
      index === 0 ? product.imageDescription : product.imageAlts?.[index] || `${product.name} detail view ${index + 1}`,
    ),
  );
}

const snapshot = (draft: Draft, photos: PhotoItem[]) =>
  JSON.stringify({
    ...draft,
    slugTouched: undefined,
    photos: photos.map((p) => [p.path ?? p.key, p.alt, p.colour, p.view, p.focus, p.prepared?.kb ?? 0]),
  });

function suggestSeo(draft: Draft) {
  const kind = { wearables: "crochet wear", accessories: "crochet accessory", home: "crochet home decor" }[draft.category];
  const lead = buildLeadTime(draft.leadFrom, draft.leadTo, draft.leadUnit);
  const stock =
    draft.stockStatus === "ready-to-ship"
      ? "Ready to ship."
      : draft.stockStatus === "limited-ready"
        ? "Limited ready stock."
        : lead
          ? `Made to order in ${lead}.`
          : "Made to order.";
  const parts = [`${draft.name.trim()}: handmade ${kind} by Hunar Birds, made in India.`, draft.shortDescription.trim(), stock];
  let out = "";
  for (const part of parts) {
    if (!part) continue;
    const next = out ? `${out} ${part}` : part;
    if (next.length <= 160) out = next;
  }
  return out;
}

const FIELD_LABELS: Record<string, string> = {
  name: "Name",
  id: "Web address",
  priceInr: "Price",
  images: "Photos",
  imageDescription: "Main photo description",
  imageAlts: "Photo descriptions",
  shortDescription: "One-line description",
  description: "Full description",
  materials: "Materials",
  sizes: "Sizes",
  dimensions: "Measurements",
  care: "Care",
  leadTime: "Making time",
  colorOptions: "Colours",
  customizationNote: "Customisation",
  stockStatus: "Availability",
  tags: "Sections",
  collection: "Collection",
  suitableFor: "Good for",
  seoDescription: "Google description",
};

/** Maps a schema field to the form block it lives in, for the "jump to" links. */
const FIELD_ANCHOR: Record<string, string> = { imageDescription: "images", imageAlts: "images", priceInr: "price", leadTime: "lead" };

export function PieceEditorRoute() {
  const { id } = useParams();
  const location = useLocation();
  const { data } = useContent();
  const product = id && id !== "new" ? data.products.find((p) => p.id === id) : undefined;
  if (id && id !== "new" && !product) {
    return (
      <Notice tone="warn" title="That piece was not found">
        It may have been removed. <Link to="/pieces" className="underline">Back to all pieces</Link>
      </Notice>
    );
  }
  return <PieceEditor key={`${id}-${location.key}`} product={product} />;
}

function PieceEditor({ product }: { product?: ProductRecord }) {
  const { data, publish } = useContent();
  const navigate = useNavigate();
  const isNew = !product;

  const [draft, setDraft] = useState<Draft>(() => draftFrom(product));
  const [photos, setPhotos] = useState<PhotoItem[]>(() => photosFrom(product));
  const [initial] = useState(() => snapshot(draftFrom(product), photosFrom(product)));
  const [showErrors, setShowErrors] = useState(false);
  const [busy, setBusy] = useState(false);

  const dirty = snapshot(draft, photos) !== initial;
  const release = useUnsavedGuard(dirty && !busy);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const setName = (name: string) =>
    setDraft((d) => ({ ...d, name, id: isNew && !d.slugTouched ? slugify(name) : d.id }));

  const others = data.products.filter((p) => p.id !== product?.id);
  const collections = useMemo(
    () => [...new Set(data.products.map((p) => p.collection).filter(Boolean))].sort(),
    [data.products],
  );
  const sortOrder = product?.sortOrder ?? Math.max(0, ...data.products.map((p) => p.sortOrder)) + 1;

  /** File names for photos added here, worked out from the final name, category, colour and angle. */
  const plannedPaths = useMemo(() => {
    const taken = data.products.flatMap((p) => p.images);
    const planned: Record<string, string> = {};
    for (const item of photos) {
      if (item.path || !item.prepared) continue;
      const full = productImagePath({
        category: draft.category,
        slug: draft.id || "new-piece",
        colour: item.colour,
        view: item.view,
        taken: [...taken, ...Object.values(planned)],
        ext: item.prepared.ext,
      });
      planned[item.key] = full;
    }
    return planned;
  }, [photos, draft.category, draft.id, data.products]);

  const tags = deriveSectionTags({
    bestSeller: draft.bestSeller,
    stockStatus: draft.stockStatus,
    customFit: draft.customFit,
    giftable: draft.giftable,
    littleOnes: draft.littleOnes,
  });

  const record = {
    id: draft.id,
    name: draft.name.trim(),
    priceInr: draft.price.trim() === "" ? Number.NaN : Number(draft.price),
    category: draft.category,
    images: photos.map((item) => item.path ?? (plannedPaths[item.key] ?? "").replace(/^public/, "")),
    imageAlts: photos.map((item) => item.alt.trim()),
    imageDescription: photos[0]?.alt.trim() ?? "",
    shortDescription: draft.shortDescription.trim(),
    description: draft.description.trim(),
    materials: draft.materials,
    sizes: draft.sizes,
    dimensions: draft.dimensions,
    care: draft.care,
    leadTime: buildLeadTime(draft.leadFrom, draft.leadTo, draft.leadUnit),
    colorOptions: draft.colorOptions,
    customizationNote: draft.customizationNote.trim(),
    stockStatus: draft.stockStatus,
    tags,
    keywords: draft.keywords as ProductRecord["keywords"],
    collection: draft.collection.trim(),
    suitableFor: draft.suitableFor.trim(),
    featured: draft.featured,
    bestSeller: draft.bestSeller,
    sortOrder,
    ...(product?.review ? { review: product.review } : {}),
    seoDescription: draft.seoDescription.trim(),
  };

  const placements = productPlacements({
    category: draft.category,
    tags,
    stockStatus: draft.stockStatus,
    priceInr: record.priceInr, // no price yet (NaN) puts it in no price-based row
    featured: draft.featured,
  });

  // Every rule from the shared rulebook, plus a few that only make sense while editing.
  const errors: Record<string, string> = useMemo(() => {
    const parsed = productSchema.safeParse(record);
    const out = parsed.success ? {} : issuesByField(parsed.error.issues);
    if (Number.isNaN(record.priceInr)) out.priceInr = "Add the price in rupees";
    if (others.some((p) => p.id === draft.id)) out.id = "Another piece already uses this web address";
    if (photos.some((p) => p.busy)) out.images = "Wait for the photos to finish preparing";
    else if (photos.some((p, i) => p.alt.trim().length < (i === 0 ? 15 : 5))) out.images = "Every photo needs a short description";
    if (out.images) {
      // One message about photos is enough.
      delete out.imageDescription;
      delete out.imageAlts;
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(record), photos, others, draft.id]);

  const problems = Object.entries(errors).map(([field, message]) => ({
    field: FIELD_ANCHOR[field] ?? field,
    label: FIELD_LABELS[field] ?? field,
    message,
  }));
  const err = (field: string) => (showErrors ? errors[field] : undefined);

  const handlePublish = async () => {
    setShowErrors(true);
    if (problems.length) {
      document.getElementById(`field-${problems[0].field}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    const list = isNew ? [record, ...data.products] : data.products.map((p) => (p.id === product.id ? record : p));
    const checked = productsFileSchema.safeParse(list);
    if (!checked.success) return;

    const uploads = photos
      .filter((item) => item.prepared && plannedPaths[item.key])
      .map((item) => ({ path: plannedPaths[item.key], photo: item.prepared! }));
    const removed = (product?.images ?? [])
      .filter((path) => !record.images.includes(path) && path.startsWith("/images/"))
      .map((path) => `public${path}`);

    setBusy(true);
    const ok = await runPublish(
      (progress) =>
        publish({
          message: `${isNew ? "Add" : "Update"} piece "${record.name}"`,
          changes: { [PATHS.products]: list },
          uploads,
          deletes: removed,
          onProgress: progress,
        }),
      isNew ? `"${record.name}" was added` : `"${record.name}" was updated`,
    );
    setBusy(false);
    if (ok) {
      release();
      navigate(`/pieces/${record.id}`, { replace: true });
    }
  };

  const handleDelete = async () => {
    if (!product) return;
    setBusy(true);
    const ok = await runPublish(
      (progress) =>
        publish({
          message: `Remove piece "${product.name}"`,
          changes: { [PATHS.products]: data.products.filter((p) => p.id !== product.id) },
          deletes: product.images.filter((path) => path.startsWith("/images/")).map((path) => `public${path}`),
          onProgress: progress,
        }),
      `"${product.name}" was removed`,
    );
    setBusy(false);
    if (ok) {
      release();
      navigate("/pieces", { replace: true });
    }
  };

  const fileNameFor = (item: PhotoItem) =>
    item.path ? item.path.split("/").pop() ?? null : plannedPaths[item.key]?.split("/").pop() ?? null;

  return (
    <div className="pb-24 lg:pb-0">
      <PageHeader
        title={isNew ? "Add a crochet piece" : product.name}
        intro={
          <>
            <Link to="/pieces" className="text-accent underline-offset-2 hover:underline">
              All pieces
            </Link>
            {product ? (
              <>
                {" · "}
                <a href={`/product/${product.id}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-accent underline-offset-2 hover:underline">
                  View on the website <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </>
            ) : null}
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <div className="space-y-6">
          {/* 1. The basics */}
          <Section title="1. The basics">
            <Field label="Name of the piece" htmlFor="name" id="field-name" error={err("name")} aside={<Counter value={draft.name} min={3} max={60} />} hint="How shoppers will see it, e.g. 'Ocean Bloom Crochet Top'. Include what it is (top, bandana, blanket).">
              <TextInput id="name" value={draft.name} maxLength={60} invalid={!!err("name")} onChange={(event) => setName(event.target.value)} />
            </Field>

            <Field
              label="Web address"
              htmlFor="slug"
              id="field-id"
              error={err("id")}
              hint={
                isNew
                  ? "Made from the name. Lowercase words joined by hyphens. It cannot be changed after publishing, so links keep working."
                  : "Fixed after publishing so old links and Google results keep working."
              }
            >
              <div className="flex items-stretch overflow-hidden rounded-lg border border-line bg-paper">
                <span className="flex items-center px-3 font-mono text-[13px] text-soft">/product/</span>
                <input
                  id="slug"
                  value={draft.id}
                  disabled={!isNew}
                  aria-invalid={!!err("id") || undefined}
                  onChange={(event) => setDraft((d) => ({ ...d, id: slugify(event.target.value), slugTouched: true }))}
                  className="min-w-0 flex-1 bg-white px-3 py-2.5 font-mono text-[14px] focus:outline-none disabled:bg-paper disabled:text-soft"
                />
              </div>
            </Field>

            <Field label="Price" htmlFor="price" id="field-price" error={err("priceInr")} hint="Whole rupees. Under ₹1,000 also puts the piece in the homepage 'Gifts under ₹1,000' row.">
              <div className="relative max-w-[220px]">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-soft">₹</span>
                <TextInput
                  id="price"
                  inputMode="numeric"
                  value={draft.price}
                  invalid={!!err("priceInr")}
                  onChange={(event) => set("price", event.target.value.replace(/[^\d]/g, ""))}
                  className="pl-7"
                />
              </div>
            </Field>
          </Section>

          {/* 2. Where it goes */}
          <Section
            title="2. Where it goes"
            intro="These choices decide exactly where the piece shows up. Nothing else moves it: the panel on the right lists every place, and updates as you tick."
          >
            <Field label="Category" id="field-category" hint="Pick the one that fits. A piece belongs to exactly one category.">
              <ChoiceCards
                name="category"
                value={draft.category}
                onChange={(value) => set("category", value)}
                options={PRODUCT_CATEGORIES.map((value) => ({
                  value,
                  title: CATEGORY_INFO[value].label,
                  help: CATEGORY_INFO[value].examples,
                }))}
              />
            </Field>

            <Field label="Availability" id="field-stockStatus" error={err("stockStatus")}>
              <ChoiceCards
                name="stock"
                value={draft.stockStatus}
                onChange={(value) => set("stockStatus", value)}
                options={STOCK_STATUSES.map((value) => ({ value, title: STOCK_INFO[value].label, help: STOCK_INFO[value].help }))}
              />
            </Field>

            <Field
              label="Making time"
              id="field-lead"
              error={err("leadTime")}
              hint={`Shown as "${buildLeadTime(draft.leadFrom, draft.leadTo, draft.leadUnit) || "…"}". Leave the second box empty for a single number.`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <TextInput aria-label="From" inputMode="numeric" value={draft.leadFrom} onChange={(e) => set("leadFrom", e.target.value.replace(/\D/g, "").slice(0, 2))} className="w-20" />
                <span className="text-soft">to</span>
                <TextInput aria-label="To (optional)" inputMode="numeric" value={draft.leadTo} onChange={(e) => set("leadTo", e.target.value.replace(/\D/g, "").slice(0, 2))} className="w-20" placeholder="–" />
                <Select aria-label="Unit" value={draft.leadUnit} onChange={(e) => set("leadUnit", e.target.value as "days" | "weeks")} className="w-auto">
                  <option value="days">days</option>
                  <option value="weeks">weeks</option>
                </Select>
              </div>
            </Field>

            <Field label="Sections" id="field-tags" error={err("tags")} hint="Tick only what is true. Each tick adds the piece to the places listed under it.">
              <div className="grid gap-2.5 sm:grid-cols-2">
                <ToggleCard checked={draft.bestSeller} onChange={(v) => set("bestSeller", v)} title={SECTION_TAG_INFO.bestseller.label} help={SECTION_TAG_INFO.bestseller.help} />
                <ToggleCard checked={draft.customFit} onChange={(v) => set("customFit", v)} title={SECTION_TAG_INFO["custom-fit"].label} help={SECTION_TAG_INFO["custom-fit"].help} />
                <ToggleCard checked={draft.giftable} onChange={(v) => set("giftable", v)} title={SECTION_TAG_INFO.giftable.label} help={SECTION_TAG_INFO.giftable.help} />
                <ToggleCard checked={draft.littleOnes} onChange={(v) => set("littleOnes", v)} title={SECTION_TAG_INFO["little-ones"].label} help={SECTION_TAG_INFO["little-ones"].help} />
                <ToggleCard checked={draft.stockStatus === "ready-to-ship"} locked title={SECTION_TAG_INFO["ready-to-ship"].label} help={SECTION_TAG_INFO["ready-to-ship"].help} />
                <ToggleCard
                  checked={draft.featured}
                  onChange={(v) => set("featured", v)}
                  title="Pin near the top"
                  help={`Shown first when the shop is sorted by 'Featured'. ${data.products.filter((p) => p.featured && p.id !== product?.id).length} other pieces are pinned; keep it to about six.`}
                />
              </div>
            </Field>

            <Field label="Search words" id="field-keywords" hint="Help the shop's search box find the piece. They never move it to another section.">
              <div className="flex flex-wrap gap-1.5">
                {SEARCH_KEYWORDS.map((word) => {
                  const on = draft.keywords.includes(word);
                  return (
                    <button
                      key={word}
                      type="button"
                      aria-pressed={on}
                      onClick={() => set("keywords", on ? draft.keywords.filter((w) => w !== word) : [...draft.keywords, word])}
                      className={cn(
                        "min-h-[36px] rounded-full border px-3 text-[14px]",
                        on ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink/30",
                      )}
                    >
                      {word.replace("-", " ")}
                    </button>
                  );
                })}
              </div>
            </Field>
          </Section>

          {/* 3. Photos */}
          <Section
            title="3. Photos"
            id="field-images"
            intro={
              <>
                Order matters: the first is the main photo, the second shows on hover. Each new photo gets an SEO file name from
                the piece's name, colour and angle. See the <Link to="/photo-guide" className="text-accent underline">photo guide</Link> for sizes and tips.
              </>
            }
          >
            {err("images") ? <Notice tone="bad">{err("images")}</Notice> : null}
            <ProductPhotos items={photos} setItems={setPhotos} colours={draft.colorOptions} fileNameFor={fileNameFor} showErrors={showErrors} />
          </Section>

          {/* 4. Words */}
          <Section title="4. Describe it">
            <Field label="One-line description" htmlFor="short" id="field-shortDescription" error={err("shortDescription")} aside={<Counter value={draft.shortDescription} min={20} max={160} />} hint="Shown under the name in the shop. What it is and why someone would love it.">
              <TextArea id="short" rows={2} maxLength={160} value={draft.shortDescription} invalid={!!err("shortDescription")} onChange={(e) => set("shortDescription", e.target.value)} />
            </Field>
            <Field label="Full description" htmlFor="desc" id="field-description" error={err("description")} aside={<Counter value={draft.description} min={40} max={1200} />} hint="Shown on the piece's own page. The yarn, the feel, how it fits, what makes it special.">
              <TextArea id="desc" rows={5} maxLength={1200} value={draft.description} invalid={!!err("description")} onChange={(e) => set("description", e.target.value)} />
            </Field>
            <Field label="Colours" id="field-colorOptions" error={err("colorOptions")} hint="The colours a customer can ask for. Photos use these names in their file names.">
              <ChipList values={draft.colorOptions} onChange={(v) => set("colorOptions", v)} presets={COLOUR_PRESETS} placeholder="Type a colour and press Enter" max={10} />
            </Field>
            <Field label="Materials" id="field-materials" error={err("materials")}>
              <ChipList values={draft.materials} onChange={(v) => set("materials", v)} presets={MATERIAL_PRESETS} placeholder="e.g. Mercerized cotton yarn" invalid={!!err("materials")} />
            </Field>
            <Field label="Sizes" id="field-sizes" error={err("sizes")} hint="Leave empty if size does not apply.">
              <ChipList values={draft.sizes} onChange={(v) => set("sizes", v)} presets={SIZE_PRESETS[draft.category]} placeholder="e.g. M" />
            </Field>
            <Field label="Measurements" id="field-dimensions" error={err("dimensions")} hint="One line each, e.g. 'Length 42 cm' or 'Fits head 52 to 56 cm'.">
              <ChipList values={draft.dimensions} onChange={(v) => set("dimensions", v)} placeholder="e.g. 30 × 30 cm" />
            </Field>
            <Field label="Care" id="field-care" error={err("care")}>
              <ChipList values={draft.care} onChange={(v) => set("care", v)} presets={CARE_PRESETS} placeholder="e.g. Hand wash cold" invalid={!!err("care")} />
            </Field>
            <Field label="Customisation" htmlFor="custom" id="field-customizationNote" error={err("customizationNote")} aside={<Counter value={draft.customizationNote} max={300} />} hint="What a customer can change before you make it. Leave empty if nothing.">
              <TextArea id="custom" rows={2} maxLength={300} value={draft.customizationNote} onChange={(e) => set("customizationNote", e.target.value)} />
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Good for" htmlFor="suitable" id="field-suitableFor" error={err("suitableFor")} hint="e.g. Brunch outfits, holidays and gifting">
                <TextInput id="suitable" maxLength={160} value={draft.suitableFor} onChange={(e) => set("suitableFor", e.target.value)} />
              </Field>
              <Field label="Collection" htmlFor="collection" id="field-collection" error={err("collection")} hint="Optional. Pick an existing one to group pieces.">
                <TextInput id="collection" list="collections" maxLength={40} value={draft.collection} onChange={(e) => set("collection", e.target.value)} />
                <datalist id="collections">
                  {collections.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </Field>
            </div>
          </Section>

          {/* 5. Google */}
          <Section title="5. How it looks on Google" intro="Google shows this short description under the page title in search results.">
            <Field
              label="Google description"
              htmlFor="seo"
              id="field-seoDescription"
              error={err("seoDescription")}
              aside={<Counter value={draft.seoDescription} min={70} max={170} ideal={[120, 160]} />}
              hint="Aim for 120–160 characters. Say what it is, that it is handmade, and one detail a shopper cares about."
            >
              <TextArea id="seo" rows={3} maxLength={170} value={draft.seoDescription} invalid={!!err("seoDescription")} onChange={(e) => set("seoDescription", e.target.value)} />
            </Field>
            <Button size="sm" onClick={() => set("seoDescription", suggestSeo(draft))} disabled={!draft.name.trim()}>
              <Sparkles className="h-4 w-4" /> Write one for me from the details above
            </Button>
            <div className="rounded-xl border border-line bg-white p-4" aria-label="Google preview">
              <p className="text-[12px] text-soft">{data.site.url.replace(/^https?:\/\//, "")} › product › {draft.id || "…"}</p>
              <p className="mt-0.5 text-[19px] leading-snug text-[#1a0dab]">{draft.name || "Name of the piece"} | Hunar Birds</p>
              <p className="mt-1 text-[14px] leading-snug text-[#4d5156]">{draft.seoDescription || "Your Google description will appear here."}</p>
            </div>
          </Section>

          {product ? (
            <div className="panel flex flex-wrap items-center justify-between gap-3 p-5">
              <div>
                <h2 className="text-[19px]">Remove this piece</h2>
                <p className="text-[14px] text-soft">Takes it off the website. Its admin-uploaded photos are deleted too.</p>
              </div>
              <ConfirmButton
                trigger={<Button variant="danger" disabled={busy}>Remove piece</Button>}
                title={`Remove "${product.name}"?`}
                description="It disappears from the shop, the homepage and Google over the next few days. This cannot be undone from the admin; you would need to add it again."
                confirmLabel="Remove it"
                onConfirm={() => void handleDelete()}
              />
            </div>
          ) : null}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-6">
          <div className="panel p-5">
            <h2 className="flex items-center gap-2 text-[19px]">
              <MapPin className="h-4 w-4 text-accent" /> Where this piece will appear
            </h2>
            <ul className="mt-3 space-y-1.5 text-[14px]">
              {placements.map((place) => (
                <li key={place} className="flex gap-2">
                  <span aria-hidden className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                  {place}
                </li>
              ))}
              <li className="flex gap-2">
                <span aria-hidden className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                Its own page: /product/{draft.id || "…"}
              </li>
            </ul>
            <p className="mt-3 text-[12px] text-soft">Nowhere else. Search words only affect the search box.</p>
          </div>
          <ChecksPanel
            problems={problems}
            strict={showErrors}
            busy={busy}
            dirty={dirty}
            onPublish={() => void handlePublish()}
            publishLabel={isNew ? "Publish this piece" : "Publish changes"}
          />
        </aside>
      </div>

      <MobilePublishBar busy={busy} dirty={dirty} problemCount={showErrors ? problems.length : 0} onPublish={() => void handlePublish()} />
    </div>
  );
}
