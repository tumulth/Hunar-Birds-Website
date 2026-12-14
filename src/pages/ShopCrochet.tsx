import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, X } from "lucide-react";
import ProductCard from "@/components/ProductCard";
import {
  categoryLabels,
  products,
  type ProductCategory,
  type ProductStockStatus,
} from "@/data/products";
import { buildWhatsAppUrl } from "@/data/site";
import { FlyingBirds, Scallop, StitchLine, YarnBall } from "@/components/craft";
import { useSeo } from "@/hooks/useSeo";
import { CATEGORY_SEO, STATIC_PAGES } from "@/seo/meta";
import { cn } from "@/lib/utils";

const sortOptions = [
  { value: "featured", label: "Featured" },
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price, low to high" },
  { value: "price-desc", label: "Price, high to low" },
] as const;
type SortValue = (typeof sortOptions)[number]["value"];

const availabilityOptions: Array<{ value: "all" | ProductStockStatus; label: string }> = [
  { value: "all", label: "Any availability" },
  { value: "ready-to-ship", label: "Ready to ship" },
  { value: "limited-ready", label: "Limited ready stock" },
  { value: "made-to-order", label: "Made to order" },
];

const categoryTabs: Array<{ value: "all" | ProductCategory; label: string }> = [
  { value: "all", label: "All" },
  { value: "wearables", label: categoryLabels.wearables },
  { value: "accessories", label: categoryLabels.accessories },
  { value: "home", label: categoryLabels.home },
];

const quickFilters = [
  { value: "custom-fit", label: "Made to measure" },
  { value: "giftable", label: "Giftable" },
  { value: "bestseller", label: "Best sellers" },
] as const;

const categoryIntro: Record<"all" | ProductCategory, string> = {
  all: "Every piece is crocheted by hand in India. Most can be made in your size and colours.",
  wearables: "Tops, skirts and baby sets, made to your measurements before they are made at all.",
  accessories: "Bandanas, headbands and mitts. Small, quick to make, and easy to gift.",
  home: "Blankets, cushion covers, runners and coasters for slower, softer rooms.",
};

const ShopCrochet = () => {
  const [params, setParams] = useSearchParams();

  const category = (params.get("category") ?? "all") as "all" | ProductCategory;
  const availability = (params.get("availability") ?? "all") as "all" | ProductStockStatus;
  const tag = params.get("tag") ?? "";
  const sortBy = (params.get("sort") ?? "featured") as SortValue;
  const query = params.get("q") ?? "";

  const update = (key: string, value: string, fallback = "") => {
    const next = new URLSearchParams(params);
    if (!value || value === fallback) next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true });
  };

  useSeo(
    category === "all"
      ? STATIC_PAGES["/shop-crochet"]
      : {
          ...STATIC_PAGES["/shop-crochet"],
          ...CATEGORY_SEO[category],
        },
  );

  const filteredProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const list = products.filter((product) => {
      if (category !== "all" && product.category !== category) return false;
      if (availability !== "all" && product.stockStatus !== availability) return false;
      if (tag && !product.tags.includes(tag)) return false;
      if (normalizedQuery) {
        const text = [
          product.name,
          product.shortDescription,
          product.description,
          ...product.materials,
          ...product.tags,
          ...product.colorOptions,
        ]
          .join(" ")
          .toLowerCase();
        if (!text.includes(normalizedQuery)) return false;
      }
      return true;
    });

    return [...list].sort((left, right) => {
      if (sortBy === "price-asc") return left.priceInr - right.priceInr;
      if (sortBy === "price-desc") return right.priceInr - left.priceInr;
      if (sortBy === "newest") return right.sortOrder - left.sortOrder;
      if (left.featured !== right.featured) return Number(right.featured) - Number(left.featured);
      if (left.bestSeller !== right.bestSeller) return Number(right.bestSeller) - Number(left.bestSeller);
      return right.sortOrder - left.sortOrder;
    });
  }, [availability, category, query, sortBy, tag]);

  const countFor = (value: "all" | ProductCategory) =>
    value === "all" ? products.length : products.filter((product) => product.category === value).length;

  const hasFilters = category !== "all" || availability !== "all" || tag || query;

  const headings: Record<"all" | ProductCategory, { title: string; em: string; note: string }> = {
    all: { title: "The crochet", em: "shop", note: `${products.length} pieces, every one made by hand` },
    wearables: { title: "Things to", em: "wear", note: "tops, skirts & baby sets" },
    accessories: { title: "Little", em: "accessories", note: "bandanas, headbands & mitts" },
    home: { title: "For your", em: "home", note: "blankets, cushions, runners & coasters" },
  };
  const heading = headings[category] ?? headings.all;
  const fieldClass =
    "h-11 w-full rounded-full border-[1.5px] border-dashed border-ink/40 bg-paper-light px-4 text-[15px] outline-none transition-colors focus:border-solid focus:border-ink";

  const filterControls = (className: string) => (
    <div className={cn("grid-cols-2 gap-2 sm:items-center", className)}>
      <label className="relative col-span-2 sm:w-64">
        <span className="sr-only">Search the shop</span>
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/60" />
        <input
          type="search"
          value={query}
          onChange={(event) => update("q", event.target.value)}
          placeholder="Search colour, yarn, piece"
          className={cn(fieldClass, "pl-10")}
        />
      </label>
      <label>
        <span className="sr-only">Availability</span>
        <select
          value={availability}
          onChange={(event) => update("availability", event.target.value, "all")}
          className={fieldClass}
        >
          {availabilityOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span className="sr-only">Sort by</span>
        <select
          value={sortBy}
          onChange={(event) => update("sort", event.target.value, "featured")}
          className={fieldClass}
        >
          {sortOptions.map((option) => (
            <option key={option.value} value={option.value}>
              Sort: {option.label}
            </option>
          ))}
        </select>
      </label>
    </div>
  );

  return (
    <div>
      <section className="relative bg-rose">
        <div className="page-max page-x relative pb-12 pt-12 md:pb-14 md:pt-16">
          <p className="hand text-[26px] text-madder">{heading.note}</p>
          <h1 className="mt-1 text-[52px] md:text-[84px]">
            {heading.title} <em>{heading.em}</em>
          </h1>
          <p className="mt-4 max-w-xl text-[18px] leading-relaxed">{categoryIntro[category] ?? categoryIntro.all}</p>
          <YarnBall className="absolute bottom-8 right-6 hidden h-24 w-24 rotate-12 text-ink/60 md:block lg:right-16" />
          <FlyingBirds className="absolute right-40 top-12 hidden h-10 w-20 text-madder/70 md:block" />
        </div>
      </section>
      <Scallop color="hsl(var(--rose))" side="down" />

      <div className="sticky top-[68px] z-30 bg-paper/95 md:top-[84px]">
        <div className="page-max page-x flex flex-col gap-3 py-3 lg:flex-row lg:items-center lg:justify-between">
          <div role="tablist" aria-label="Categories" className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 py-1">
            {categoryTabs.map((item) => (
              <button
                key={item.value}
                role="tab"
                type="button"
                aria-selected={category === item.value}
                onClick={() => update("category", item.value, "all")}
                className="pill shrink-0"
              >
                {item.label} <span className="hand text-[18px] text-madder">{countFor(item.value)}</span>
              </button>
            ))}
          </div>

          {filterControls("hidden lg:flex")}
        </div>
        <StitchLine className="text-madder/40" />
      </div>

      <div className="page-max page-x pb-24 pt-6 md:pb-32 lg:pt-8">
        {filterControls("mb-5 grid sm:flex lg:hidden")}
        <div className="flex flex-wrap items-center gap-2">
          <span className="hand mr-1 text-[22px] text-madder">only show:</span>
          {quickFilters.map((filter) => (
            <button
              key={filter.value}
              type="button"
              aria-pressed={tag === filter.value}
              onClick={() => update("tag", tag === filter.value ? "" : filter.value)}
              className="pill min-h-[2.5rem] text-[14px]"
            >
              {filter.label}
            </button>
          ))}
          <p className="ml-auto text-[15px] text-ink/75">
            {filteredProducts.length} {filteredProducts.length === 1 ? "piece" : "pieces"}
            {hasFilters && (
              <button
                type="button"
                onClick={() => setParams(new URLSearchParams(), { replace: true })}
                className="ml-3 inline-flex items-center gap-1 font-semibold text-madder underline decoration-wavy underline-offset-4"
              >
                <X className="h-3.5 w-3.5" /> clear all
              </button>
            )}
          </p>
        </div>

        {filteredProducts.length > 0 ? (
          <>
            <h2 className="sr-only">
              {filteredProducts.length} handmade {filteredProducts.length === 1 ? "piece" : "pieces"}
            </h2>
            <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-3 md:gap-x-6 xl:grid-cols-4">
              {filteredProducts.map((product, index) => (
                <ProductCard key={product.id} product={product} priority={index < 4} />
              ))}
            </div>
          </>
        ) : (
          <div className="notebook mx-auto mt-10 max-w-xl rounded-[6px] py-[36px] pl-[64px] pr-8">
            <p className="hand text-[30px] text-madder" style={{ lineHeight: "36px" }}>
              hmm, nothing matches that yet
            </p>
            <p className="text-[16px]" style={{ lineHeight: "36px" }}>
              Try fewer filters, or ask the maker. Most pieces can be made in the
              colour or size you are looking for.
            </p>
            <div className="mt-[36px] flex flex-wrap gap-3">
              <button type="button" onClick={() => setParams(new URLSearchParams(), { replace: true })} className="btn-stitch">
                Show everything
              </button>
              <a
                href={buildWhatsAppUrl(`Hi Hunar Birds! I am looking for ${query || "a custom crochet piece"}.`)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-outline-stitch"
              >
                Ask on WhatsApp
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ShopCrochet;
