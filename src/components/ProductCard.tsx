import { Link } from "react-router-dom";
import { responsiveImage } from "@/lib/images";
import { Heart, Plus } from "lucide-react";
import { useShopActions } from "@/context/ShopActionsContext";
import { formatPrice, getProductImageAlt, type Product } from "@/data/products";
import { PriceTag } from "@/components/craft";
import { cn } from "@/lib/utils";

interface ProductCardProps {
  product: Product;
  priority?: boolean;
  className?: string;
}

function makingNote(product: Product) {
  if (product.stockStatus === "ready-to-ship") return "ready to ship";
  if (product.stockStatus === "limited-ready") return `a few ready, or made in ${product.leadTime}`;
  return `made for you in ${product.leadTime}`;
}

const ProductCard = ({ product, priority = false, className }: ProductCardProps) => {
  const hasHoverImage = product.images.length > 1;
  const { addToInquiryBag, isFavorite, toggleFavorite } = useShopActions();
  const saved = isFavorite(product.id);

  return (
    <article className={cn("group relative", className)}>
      <div className="relative">
        <div className="relative aspect-[4/5] overflow-hidden rounded-[18px] bg-paper-deep">
          <Link
            to={`/product/${product.id}`}
            aria-label={`${product.name}, ${formatPrice(product.priceInr)}`}
            className="absolute inset-0 block"
          >
            <img
              {...responsiveImage(product.images[0], "(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw")}
              alt={getProductImageAlt(product, 0)}
              loading={priority ? "eager" : "lazy"}
              decoding="async"
              className={cn(
                "absolute inset-0 h-full w-full object-cover transition duration-700 ease-out group-hover:scale-[1.04]",
                hasHoverImage && "md:group-hover:opacity-0",
              )}
            />
            {hasHoverImage && (
              <img
                {...responsiveImage(product.images[1], "(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw")}
                alt=""
                loading="lazy"
                decoding="async"
                className="absolute inset-0 hidden h-full w-full object-cover opacity-0 transition duration-700 ease-out group-hover:scale-[1.04] group-hover:opacity-100 md:block"
              />
            )}
          </Link>

          <div className="pointer-events-none absolute left-2.5 top-3 flex flex-col items-start gap-1.5">
            {product.bestSeller && (
              <span className="sticker -rotate-6 bg-rose">bestseller!</span>
            )}
            {product.stockStatus === "ready-to-ship" && (
              <span className="sticker rotate-3 bg-turmeric">ready to ship</span>
            )}
          </div>

          <button
            type="button"
            onClick={() => toggleFavorite(product.id)}
            aria-pressed={saved}
            aria-label={saved ? `Remove ${product.name} from saved` : `Save ${product.name}`}
            className="absolute right-1.5 top-1.5 grid h-11 w-11 place-items-center text-ink"
          >
            <span className="grid h-9 w-9 place-items-center rounded-full bg-paper-light/95 transition-transform group-hover:scale-105 active:scale-90">
              <Heart className={cn("h-[18px] w-[18px]", saved && "fill-madder text-madder")} strokeWidth={1.8} />
            </span>
          </button>

          <button
            type="button"
            onClick={() => addToInquiryBag({ productId: product.id, quantity: 1 })}
            aria-label={`Add ${product.name} to bag`}
            className="absolute bottom-2 right-2 flex h-11 min-w-[2.75rem] items-center justify-center gap-1.5 rounded-full bg-indigo px-3 text-[15px] font-semibold text-[hsl(var(--paper-light))] outline-dashed outline-[1.5px] -outline-offset-[5px] outline-white/40 transition-[transform,background-color] hover:bg-[hsl(225_40%_22%)] active:scale-95"
          >
            <Plus className="h-4 w-4" strokeWidth={2.4} />
            <span className="hidden pr-1 md:group-hover:inline">add</span>
          </button>
        </div>

        <PriceTag rotate={-5} className="absolute -bottom-3 left-3 text-[22px] transition-transform duration-300 group-hover:-rotate-2">
          {formatPrice(product.priceInr)}
        </PriceTag>
      </div>

      <div className="px-1 pt-6">
        <h3 className="text-[20px] leading-[1.15]">
          <Link to={`/product/${product.id}`} className="decoration-madder decoration-wavy decoration-1 underline-offset-4 hover:underline">
            {product.name}
          </Link>
        </h3>
        <p className="hand mt-1 text-[20px] text-madder">{makingNote(product)}</p>
      </div>
    </article>
  );
};

export default ProductCard;
