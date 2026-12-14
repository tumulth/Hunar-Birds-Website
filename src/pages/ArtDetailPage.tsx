import { useEffect, useState } from "react";
import { responsiveImage } from "@/lib/images";
import { Link, useParams } from "react-router-dom";
import { MessageCircle } from "lucide-react";
import PayNowButton from "@/components/PayNowButton";
import { CrochetFlower, HandTick, MadhubaniBand, Tape } from "@/components/craft";
import {
  artTypeLabels,
  formatPrice,
  getArtworkById,
  getRelatedArtworks,
} from "@/data/artworks";
import { buildWhatsAppUrl } from "@/data/site";
import { useSeo } from "@/hooks/useSeo";
import { artworkSeo, NOT_FOUND_SEO } from "@/seo/meta";
import { artLink, artOrderMessage } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";

const ArtDetailPage = () => {
  const { id } = useParams();
  const artwork = getArtworkById(id);
  const [selectedType, setSelectedType] = useState<"original" | "print">("print");

  useEffect(() => {
    setSelectedType("print");
  }, [id]);

  useSeo(artwork ? artworkSeo(artwork) : { ...NOT_FOUND_SEO, path: "/art-gallery" });

  if (!artwork) {
    return (
      <div className="page-max page-x py-32 text-center">
        <p className="hand text-[28px] text-madder">hmm…</p>
        <h1 className="mt-1 text-[48px] md:text-[64px]">
          This painting is <em>not here</em>
        </h1>
        <Link to="/art-gallery" className="btn-stitch mt-8">
          Back to the gallery
        </Link>
      </div>
    );
  }

  const related = getRelatedArtworks(artwork);
  const price = selectedType === "original" ? artwork.originalPrice : artwork.printPrice;
  const whatsappUrl = buildWhatsAppUrl(artOrderMessage(artwork, selectedType));

  const options = [
    {
      value: "print" as const,
      title: "Fine art print",
      price: artwork.printPrice,
      note: "Printed after you order, usually ready in 5 to 7 days",
    },
    {
      value: "original" as const,
      title: "Original painting",
      price: artwork.originalPrice,
      note: "One of one. Once it is gone, it is gone",
    },
  ];

  const notes = [
    "Packed carefully for safe delivery anywhere in India.",
    "Not sure which to choose? Ask the artist about size, framing and how it will look in your room.",
  ];

  return (
    <div className="pb-24 md:pb-32">
      <nav aria-label="Breadcrumb" className="page-max page-x py-5 text-[14px] text-ink/70">
        <Link to="/art-gallery" className="hover:text-madder">Original art</Link>
        <CrochetFlower className="mx-2 inline-block h-3.5 w-3.5 -translate-y-px text-madder/70" />
        <span className="text-ink">{artwork.title}</span>
      </nav>

      <section className="page-max page-x grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:gap-16">
        <div className="relative overflow-hidden rounded-[24px] bg-paper-deep">
          <MadhubaniBand />
          <div className="grid place-items-center px-5 py-10 sm:px-10 sm:py-14 lg:px-14 lg:py-16">
            <div className="frame inline-block -rotate-1">
              <img {...responsiveImage(artwork.image, "(min-width: 1024px) 55vw, 100vw")} alt={artwork.title} className="mx-auto max-h-[68vh] w-auto" />
            </div>
          </div>
        </div>

        <div className="lg:sticky lg:top-[108px] lg:self-start">
          <p className="hand text-[24px] text-madder">
            {artTypeLabels[artwork.type].toLowerCase()} · {artwork.medium.toLowerCase()}
          </p>
          <h1 className="mt-1 text-[44px] md:text-[60px]">{artwork.title}</h1>
          <p className="mt-5 max-w-[60ch] text-[17px] leading-relaxed">{artwork.longDescription}</p>

          <fieldset className="mt-8">
            <legend className="text-[16px] font-semibold">Choose a version</legend>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {options.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={selectedType === option.value}
                  onClick={() => setSelectedType(option.value)}
                  className={cn(
                    "rounded-[18px] border-[1.5px] p-4 text-left transition-colors",
                    selectedType === option.value
                      ? "border-solid border-ink bg-rose"
                      : "border-dashed border-ink/40 bg-paper-light hover:border-ink",
                  )}
                >
                  <span className="block text-[16px] font-semibold">{option.title}</span>
                  <span className="hand mt-0.5 block text-[30px] leading-tight text-madder">{formatPrice(option.price)}</span>
                  <span className="mt-1 block text-[14px] text-ink/75">{option.note}</span>
                </button>
              ))}
            </div>
          </fieldset>

          <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="btn-stitch mt-6 w-full">
            <MessageCircle className="h-5 w-5" /> Order on WhatsApp, {formatPrice(price)}
          </a>

          <PayNowButton
            key={`${artwork.id}-${selectedType}`}
            className="mt-4"
            request={{ kind: "art", id: artwork.id, version: selectedType }}
            amountInr={price}
            link={artLink(artwork)}
          />

          <div className="notebook relative mt-10 rounded-[6px] pb-[18px] pl-[64px] pr-6 pt-[36px]">
            <Tape className="-top-3 right-8 rotate-3" tone="leaf" />
            <p className="hand text-[28px] text-madder" style={{ lineHeight: "36px" }}>
              a note from the artist
            </p>
            <ul>
              {notes.map((note) => (
                <li key={note} className="relative mt-[36px] text-[16px]" style={{ lineHeight: "36px" }}>
                  <HandTick className="absolute -left-[46px] top-[4px] h-7 w-7 text-madder" />
                  {note}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="page-max page-x pt-24 md:pt-32">
          <p className="hand text-[26px] text-madder">still on the wall</p>
          <h2 className="mt-1 text-[40px] md:text-[56px]">
            More from the <em>studio</em>
          </h2>
          <div className="mt-10 grid grid-cols-2 items-start gap-6 md:grid-cols-3 md:gap-10">
            {related.map((item, index) => (
              <Link key={item.id} to={`/art/${item.id}`} className={cn("group block", index === 2 && "hidden md:block")}>
                <div
                  className={cn(
                    "frame transition-transform duration-500 group-hover:-translate-y-1 group-hover:rotate-0",
                    index === 1 ? "rotate-1" : "-rotate-1",
                  )}
                >
                  <img {...responsiveImage(item.image, "(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw")} alt={item.title} loading="lazy" className="aspect-[3/4] w-full object-cover" />
                </div>
                <p className="mt-4 font-serif text-[19px] leading-tight soft-serif">{item.title}</p>
                <p className="hand text-[20px] text-madder">from {formatPrice(item.printPrice)}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default ArtDetailPage;
