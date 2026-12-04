import { useState } from "react";
import { Link } from "react-router-dom";
import Reveal from "@/components/Reveal";
import { FlyingBirds, MadhubaniBand } from "@/components/craft";
import { artTypeLabels, artworks, formatPrice, type ArtType } from "@/data/artworks";
import { useSeo } from "@/hooks/useSeo";
import { cn } from "@/lib/utils";

const filters: Array<{ value: "all" | ArtType; label: string }> = [
  { value: "all", label: "All works" },
  { value: "portrait", label: artTypeLabels.portrait },
  { value: "landscape", label: artTypeLabels.landscape },
];

const lowestPrint = Math.min(...artworks.map((artwork) => artwork.printPrice));
const tilts = ["-rotate-1", "rotate-1", "-rotate-[0.6deg]", "rotate-[0.8deg]"];

const ArtGalleryPage = () => {
  const [filter, setFilter] = useState<"all" | ArtType>("all");

  useSeo({
    title: "Original art and prints | Hunar Birds",
    description:
      "Original Madhubani-inspired, devotional and landscape paintings by Hunar Birds, each also available as a fine art print.",
    pathname: "/art-gallery",
  });

  const visible = filter === "all" ? artworks : artworks.filter((artwork) => artwork.type === filter);

  return (
    <div className="pb-24 md:pb-32">
      <section className="bg-paper-deep">
        <MadhubaniBand />
        <div className="page-max page-x relative grid gap-8 pb-16 pt-14 md:pt-20 lg:grid-cols-[1.2fr_1fr] lg:items-end">
          <div>
            <p className="hand text-[26px] text-madder">from the painting corner</p>
            <h1 className="mt-1 text-[52px] md:text-[88px]">
              Art for your <em>walls</em>
            </h1>
          </div>
          <p className="max-w-md text-[18px] leading-relaxed">
            Every painting here is an original, made by hand. Each one is also
            available as a fine art print from {formatPrice(lowestPrint)}, so you can
            choose the piece or the price.
          </p>
          <FlyingBirds className="absolute right-10 top-10 hidden h-10 w-20 text-madder/70 md:block" />
        </div>
        <MadhubaniBand />
      </section>

      <div className="page-max page-x mt-10 flex flex-wrap items-center justify-between gap-4">
        <div role="tablist" aria-label="Filter paintings" className="flex flex-wrap gap-2">
          {filters.map((item) => (
            <button
              key={item.value}
              role="tab"
              type="button"
              aria-selected={filter === item.value}
              onClick={() => setFilter(item.value)}
              className="pill"
            >
              {item.label}
            </button>
          ))}
        </div>
        <p className="hand text-[22px] text-madder">
          {visible.length} {visible.length === 1 ? "painting" : "paintings"} on the wall
        </p>
      </div>

      <div className="page-max page-x mt-12 columns-1 gap-10 sm:columns-2 lg:columns-3">
        {visible.map((artwork, index) => (
          <Reveal key={artwork.id} delay={(index % 3) * 0.06} className="mb-14 break-inside-avoid">
            <Link to={`/art/${artwork.id}`} className="group block">
              <div
                className={cn(
                  "frame transition-transform duration-500 group-hover:-translate-y-1 group-hover:rotate-0",
                  tilts[index % tilts.length],
                )}
              >
                <img
                  src={artwork.image}
                  alt={artwork.title}
                  loading={index < 3 ? "eager" : "lazy"}
                  className="w-full"
                />
              </div>
              <div className="mt-5">
                <h2 className="text-[22px] leading-tight decoration-madder decoration-wavy decoration-1 underline-offset-4 group-hover:underline">
                  {artwork.title}
                </h2>
                <p className="mt-1 max-w-[46ch] text-[16px] text-ink/75">{artwork.description}</p>
                <p className="hand mt-1 text-[21px] text-madder">
                  print {formatPrice(artwork.printPrice)} · original {formatPrice(artwork.originalPrice)}
                </p>
              </div>
            </Link>
          </Reveal>
        ))}
      </div>
    </div>
  );
};

export default ArtGalleryPage;
