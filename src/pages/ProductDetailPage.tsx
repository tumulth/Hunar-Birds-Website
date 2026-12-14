import { useEffect, useState } from "react";
import { responsiveImage } from "@/lib/images";
import { Link, useParams } from "react-router-dom";
import { Heart, MessageCircle, Minus, Plus } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import PayNowButton from "@/components/PayNowButton";
import ProductCard from "@/components/ProductCard";
import Reveal from "@/components/Reveal";
import { CrochetFlower, HandTick, PriceTag, Tape } from "@/components/craft";
import { useShopActions } from "@/context/ShopActionsContext";
import {
  categoryLabels,
  formatPrice,
  getProductById,
  getProductImageAlt,
  getRelatedProducts,
  stockStatusLabels,
} from "@/data/products";
import { buildAbsoluteUrl, buildWhatsAppUrl, siteConfig } from "@/data/site";
import { useSeo } from "@/hooks/useSeo";
import { NOT_FOUND_SEO, productSeo } from "@/seo/meta";
import { getDeliveryEstimate } from "@/lib/delivery";
import { productLink, productOrderMessage } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";

const ProductDetailPage = () => {
  const { id } = useParams();
  const product = getProductById(id);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState("");
  const [selectedColor, setSelectedColor] = useState("");
  const [quantity, setQuantity] = useState(1);
  const { addToInquiryBag, isFavorite, toggleFavorite } = useShopActions();

  useEffect(() => {
    setActiveImageIndex(0);
    setSelectedSize("");
    setSelectedColor("");
    setQuantity(1);
  }, [id]);


  useSeo(product ? productSeo(product) : { ...NOT_FOUND_SEO, path: "/shop-crochet" });

  if (!product) {
    return (
      <div className="page-max page-x py-32 text-center">
        <p className="hand text-[28px] text-madder">oh no…</p>
        <h1 className="mt-1 text-[48px] md:text-[64px]">
          This piece has <em>flown off</em>
        </h1>
        <p className="mx-auto mt-4 max-w-md text-[17px]">
          It is not in the current collection. Have a look at what is, or ask
          the maker to make it again.
        </p>
        <Link to="/shop-crochet" className="btn-stitch mt-8">
          Back to the shop
        </Link>
      </div>
    );
  }

  const relatedProducts = getRelatedProducts(product, 4);
  const hasSizeOptions = product.sizes.length > 0;
  const delivery = getDeliveryEstimate(product);
  const saved = isFavorite(product.id);
  const needsSize = hasSizeOptions && !selectedSize;

  const whatsappUrl = buildWhatsAppUrl(
    productOrderMessage({
      product,
      quantity,
      size: selectedSize || undefined,
      colour: selectedColor || undefined,
    }),
  );

  // Pieces that are already made can be paid for online; made-to-order pieces are agreed on WhatsApp first.
  const canPayOnline = product.stockStatus !== "made-to-order";
  const isCustomChoice = (choice: string) => /^custom\b/i.test(choice);
  const needsColour = product.colorOptions.length > 1 && !selectedColor;
  const payBlockedReason = needsSize
    ? "Choose a size to pay online."
    : isCustomChoice(selectedSize)
      ? "Custom sizes are confirmed on WhatsApp before you pay."
      : needsColour
        ? "Choose a colour to pay online."
        : isCustomChoice(selectedColor)
          ? "Custom colours are confirmed on WhatsApp before you pay."
          : undefined;

  const addToBag = () =>
    addToInquiryBag({
      productId: product.id,
      quantity,
      size: selectedSize || undefined,
      color: selectedColor || undefined,
    });

  const makerNotes = [
    {
      title: product.stockStatus === "ready-to-ship" ? "Ready now" : `Made for you in ${product.leadTime}`,
      copy: product.stockStatus === "made-to-order" ? "Started once your size and colours are agreed" : delivery.dispatch,
    },
    { title: "Tracked shipping across India", copy: delivery.delivery },
    { title: "Can be customised", copy: product.customizationNote },
  ];

  const accordionItem = "border-b-0";
  const accordionTrigger =
    "py-5 text-left font-serif text-[20px] font-normal soft-serif hover:text-madder hover:no-underline";
  const accordionContent = "space-y-1 text-[16px] leading-relaxed text-ink/85";

  return (
    <div className="pb-24 md:pb-32">
      <nav aria-label="Breadcrumb" className="page-max page-x py-5 text-[14px] text-ink/70">
        <Link to="/shop-crochet" className="hover:text-madder">Shop</Link>
        <CrochetFlower className="mx-2 inline-block h-3.5 w-3.5 -translate-y-px text-madder/70" />
        <Link to={`/shop-crochet?category=${product.category}`} className="hover:text-madder">
          {categoryLabels[product.category]}
        </Link>
        <CrochetFlower className="mx-2 inline-block h-3.5 w-3.5 -translate-y-px text-madder/70" />
        <span className="text-ink">{product.name}</span>
      </nav>

      <section className="page-max page-x grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:gap-16">
        {/* Gallery */}
        <div className="lg:sticky lg:top-[108px] lg:self-start">
          <div className="relative lg:hidden">
            <div
              onScroll={(event) => {
                const node = event.currentTarget;
                setActiveImageIndex(Math.round(node.scrollLeft / node.clientWidth));
              }}
              className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto rounded-[20px]"
            >
              {product.images.map((image, index) => (
                <img
                  key={image}
                  {...responsiveImage(image, "100vw")}
                  alt={getProductImageAlt(product, index)}
                  loading={index === 0 ? "eager" : "lazy"}
                  className="aspect-[4/5] w-full shrink-0 snap-center rounded-[20px] bg-paper-deep object-cover"
                />
              ))}
            </div>
            {product.bestSeller && (
              <span className="sticker pointer-events-none absolute left-3 top-3 -rotate-6 bg-rose">bestseller!</span>
            )}
          </div>
          {product.images.length > 1 && (
            <div aria-hidden="true" className="mt-4 flex justify-center gap-1.5 lg:hidden">
              {product.images.map((image, index) => (
                <span
                  key={image}
                  className={cn(
                    "h-2 rounded-full transition-all",
                    index === activeImageIndex ? "w-6 bg-madder" : "w-2 bg-ink/25",
                  )}
                />
              ))}
            </div>
          )}

          <div className="hidden gap-4 lg:grid lg:grid-cols-[84px_1fr]">
            <div className="flex flex-col gap-3">
              {product.images.map((image, index) => (
                <button
                  key={image}
                  type="button"
                  onClick={() => setActiveImageIndex(index)}
                  aria-label={`Show photo ${index + 1}`}
                  aria-pressed={activeImageIndex === index}
                  className={cn(
                    "overflow-hidden rounded-[14px] bg-paper-deep outline-dashed outline-[1.5px] outline-offset-[3px] transition-[outline-color]",
                    activeImageIndex === index ? "outline-madder" : "outline-transparent hover:outline-ink/40",
                  )}
                >
                  <img {...responsiveImage(image, "120px")} alt="" loading="lazy" className="aspect-square w-full object-cover" />
                </button>
              ))}
            </div>
            <div className="relative aspect-square overflow-hidden rounded-[24px] bg-paper-deep">
              <img
                key={activeImageIndex}
                {...responsiveImage(product.images[activeImageIndex] ?? product.images[0], "(min-width: 1024px) 50vw, 100vw")}
                alt={getProductImageAlt(product, activeImageIndex)}
                className="h-full w-full animate-in fade-in object-cover duration-500"
              />
              {product.bestSeller && (
                <span className="sticker pointer-events-none absolute left-4 top-4 -rotate-6 bg-rose text-[22px]">
                  bestseller!
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Buy box */}
        <div className="lg:sticky lg:top-[108px] lg:self-start">
          <p className="hand text-[24px] text-madder">
            handmade {categoryLabels[product.category].toLowerCase()}
          </p>
          <h1 className="mt-1 text-[42px] md:text-[56px]">{product.name}</h1>
          <div className="mt-5 flex flex-wrap items-center gap-4">
            <PriceTag rotate={-4} className="text-[28px]">
              {formatPrice(product.priceInr)}
            </PriceTag>
            <span
              className={cn(
                "sticker rotate-2",
                product.stockStatus === "ready-to-ship" ? "bg-turmeric" : "bg-paper-deep",
              )}
            >
              {stockStatusLabels[product.stockStatus].toLowerCase()}
            </span>
          </div>

          <p className="mt-6 max-w-[60ch] text-[17px] leading-relaxed">{product.description}</p>

          {hasSizeOptions && (
            <fieldset className="mt-8">
              <div className="flex items-baseline justify-between">
                <legend className="text-[16px] font-semibold">
                  Size
                  {selectedSize && <span className="hand ml-2 text-[22px] font-normal text-madder">{selectedSize}</span>}
                </legend>
                <Link to="/size-guide" className="link-underline text-[15px]">
                  Size guide
                </Link>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {product.sizes.map((size) => (
                  <button
                    key={size}
                    type="button"
                    aria-pressed={selectedSize === size}
                    onClick={() => setSelectedSize(size)}
                    className="pill min-w-[3.25rem]"
                  >
                    {size}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          {product.colorOptions.length > 0 && (
            <fieldset className="mt-6">
              <legend className="text-[16px] font-semibold">
                Colour
                {selectedColor && <span className="hand ml-2 text-[22px] font-normal text-madder">{selectedColor}</span>}
              </legend>
              <div className="mt-3 flex flex-wrap gap-2">
                {product.colorOptions.map((color) => (
                  <button
                    key={color}
                    type="button"
                    aria-pressed={selectedColor === color}
                    onClick={() => setSelectedColor(color)}
                    className="pill"
                  >
                    {color}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          <div className="mt-8 flex gap-2">
            <div className="flex h-12 items-center rounded-full border-[1.5px] border-dashed border-ink/40 bg-paper-light">
              <button
                type="button"
                aria-label="One fewer"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="grid h-full w-11 place-items-center rounded-l-full hover:text-madder"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span aria-live="polite" className="w-7 text-center text-[17px] font-semibold">
                {quantity}
              </span>
              <button
                type="button"
                aria-label="One more"
                onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                className="grid h-full w-11 place-items-center rounded-r-full hover:text-madder"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <button type="button" onClick={addToBag} className="btn-outline-stitch flex-1 px-4">
              Add to bag
            </button>
            <button
              type="button"
              onClick={() => toggleFavorite(product.id)}
              aria-pressed={saved}
              aria-label={saved ? "Remove from saved" : "Save for later"}
              className="grid h-12 w-12 shrink-0 place-items-center rounded-full border-[1.5px] border-dashed border-ink/40 bg-paper-light transition-colors hover:border-ink hover:text-madder"
            >
              <Heart className={cn("h-5 w-5", saved && "fill-madder text-madder")} strokeWidth={1.7} />
            </button>
          </div>

          <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="btn-stitch mt-3 w-full">
            <MessageCircle className="h-5 w-5" /> Order on WhatsApp
          </a>
          <p className="mt-3 text-[15px] text-ink/75">
            {needsSize
              ? "Not sure of your size? Choose Custom fit and we will take your measurements in the chat."
              : "Your order opens as a WhatsApp chat with these details filled in. Nothing is charged until you confirm."}
          </p>

          {canPayOnline && (
            <PayNowButton
              key={`${product.id}:${quantity}:${selectedSize}:${selectedColor}`}
              className="mt-5"
              request={{
                kind: "product",
                id: product.id,
                quantity,
                size: selectedSize || undefined,
                colour: selectedColor || undefined,
              }}
              amountInr={product.priceInr * quantity}
              blockedReason={payBlockedReason}
              link={productLink(product)}
              details={[
                selectedSize && `Size: ${selectedSize}`,
                selectedColor && `Colour: ${selectedColor}`,
                `Quantity: ${quantity}`,
              ]}
            />
          )}

          <div className="notebook relative mt-10 rounded-[6px] pb-[18px] pl-[64px] pr-6 pt-[36px]">
            <Tape className="-top-3 right-8 rotate-3" tone="turmeric" />
            <p className="hand text-[28px] text-madder" style={{ lineHeight: "36px" }}>
              maker&rsquo;s notes
            </p>
            <ul>
              {makerNotes.map((note) => (
                <li key={note.title} className="relative mt-[36px]">
                  <HandTick className="absolute -left-[46px] top-[4px] h-7 w-7 text-madder" />
                  <span className="block text-[16px] font-semibold" style={{ lineHeight: "36px" }}>
                    {note.title}
                  </span>
                  <span className="block text-[15px] text-ink/80" style={{ lineHeight: "36px" }}>
                    {note.copy}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <h2 className="sr-only">Details, care and delivery</h2>
          <Accordion type="multiple" className="mt-6">
            <AccordionItem value="materials" className={accordionItem}>
              <AccordionTrigger className={accordionTrigger}>Materials and care</AccordionTrigger>
              <AccordionContent className={accordionContent}>
                {product.materials.map((item) => (
                  <p key={item}>{item}</p>
                ))}
                <p className="hand pt-3 text-[22px] text-madder">care</p>
                {product.care.map((item) => (
                  <p key={item}>{item}</p>
                ))}
              </AccordionContent>
              <div className="stitch-x text-madder/40" aria-hidden="true" />
            </AccordionItem>
            <AccordionItem value="fit" className={accordionItem}>
              <AccordionTrigger className={accordionTrigger}>
                {hasSizeOptions ? "Size and fit" : "Dimensions"}
              </AccordionTrigger>
              <AccordionContent className={accordionContent}>
                {product.dimensions.map((entry) => (
                  <p key={entry}>{entry}</p>
                ))}
                <p className="pt-2">Good for: {product.suitableFor}</p>
              </AccordionContent>
              <div className="stitch-x text-madder/40" aria-hidden="true" />
            </AccordionItem>
            <AccordionItem value="policy" className={accordionItem}>
              <AccordionTrigger className={accordionTrigger}>Payment, delivery and returns</AccordionTrigger>
              <AccordionContent className={cn(accordionContent, "space-y-2")}>
                <p>{siteConfig.securePaymentNote}</p>
                <p>{siteConfig.shippingNote}</p>
                <p>{siteConfig.returnPolicyNote}</p>
                <Link to="/shipping-returns" className="link-underline inline-block font-semibold">
                  Full shipping and returns
                </Link>
              </AccordionContent>
              <div className="stitch-x text-madder/40" aria-hidden="true" />
            </AccordionItem>
          </Accordion>
        </div>
      </section>

      {relatedProducts.length > 0 && (
        <section className="page-max page-x pt-24 md:pt-32">
          <div className="flex items-end justify-between gap-6">
            <div>
              <p className="hand text-[26px] text-madder">made by the same hands</p>
              <h2 className="mt-1 text-[40px] md:text-[56px]">
                You may also <em>like</em>
              </h2>
            </div>
            <Link to="/shop-crochet" className="link-underline hidden shrink-0 text-[16px] md:inline">
              See everything
            </Link>
          </div>
          <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-12 md:gap-x-6 lg:grid-cols-4">
            {relatedProducts.map((item, index) => (
              <Reveal key={item.id} delay={index * 0.07}>
                <ProductCard product={item} />
              </Reveal>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default ProductDetailPage;
