import { Link } from "react-router-dom";
import { responsiveImage } from "@/lib/images";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useShopActions, type InquiryBagLine } from "@/context/ShopActionsContext";
import { formatPrice } from "@/data/products";
import { buildAbsoluteUrl, buildWhatsAppUrl } from "@/data/site";
import PayNowButton from "@/components/PayNowButton";
import { SHIPPING_FEE_INR } from "@/lib/shipping";
import { getDeliveryEstimate } from "@/lib/delivery";
import { useSeo } from "@/hooks/useSeo";
import { STATIC_PAGES } from "@/seo/meta";
import { bagMessage } from "@/lib/whatsapp";

const isCustom = (choice?: string) => Boolean(choice && /^custom\b/i.test(choice));

/** Why a bag line cannot be paid online yet (the server checks the same rules), or undefined if it can. */
function linePayProblem(line: InquiryBagLine): string | undefined {
  const { product } = line;
  if (product.stockStatus === "made-to-order") {
    return `${product.name} is made to order, so its size and colours are agreed on WhatsApp first.`;
  }
  if (product.sizes.length > 0 && !line.size) return `Choose a size for ${product.name}.`;
  if (isCustom(line.size)) return `${product.name} has a custom size, which is confirmed on WhatsApp first.`;
  if (product.colorOptions.length > 1 && !line.color) return `Choose a colour for ${product.name}.`;
  if (isCustom(line.color)) return `${product.name} has a custom colour, which is confirmed on WhatsApp first.`;
  return undefined;
}

const selectClass =
  "h-10 rounded-full border-[1.5px] border-dashed border-ink/40 bg-paper-light px-4 text-[15px] text-foreground outline-none focus:border-solid focus:border-ink";

const InquiryBagPage = () => {
  const {
    inquiryLines,
    inquiryCount,
    inquiryTotalInr,
    removeFromInquiryBag,
    updateInquiryQuantity,
    updateInquiryChoice,
    clearInquiryBag,
  } = useShopActions();
  const whatsappUrl = buildWhatsAppUrl(bagMessage(inquiryLines));
  const payProblem = inquiryLines.map(linePayProblem).find(Boolean);
  const paymentLines = inquiryLines.map((line) => ({
    id: line.product.id,
    quantity: line.quantity,
    size: line.size || undefined,
    colour: line.color || (line.product.colorOptions.length === 1 ? line.product.colorOptions[0] : undefined),
  }));
  const paidDetails = inquiryLines.map((line) =>
    [
      `${line.quantity} x ${line.product.name}`,
      line.size && `size ${line.size}`,
      line.color && `colour ${line.color}`,
    ]
      .filter(Boolean)
      .join(", "),
  );

  useSeo(STATIC_PAGES["/inquiry-bag"]);

  return (
    <div className="min-h-screen bg-background px-6 py-16 md:px-10">
      <div className="mx-auto max-w-7xl space-y-10">
        <section className="rounded-[24px] bg-rose p-8 md:p-12">
          <p className="hand text-[26px] text-madder">
            the pieces you are thinking about
          </p>
          <h1 className="mt-3 font-serif text-5xl text-foreground md:text-7xl">
            Your inquiry <em>bag</em>
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-7 text-muted-foreground md:text-base">
            Pay for every piece at once with UPI, card or netbanking, or send
            the bag on WhatsApp if you would like to ask something first.
          </p>
        </section>

        {inquiryLines.length > 0 ? (
          <section className="grid gap-8 lg:grid-cols-[1fr_360px]">
            <div className="space-y-4">
              {inquiryLines.map((line) => {
                const delivery = getDeliveryEstimate(line.product);

                return (
                  <article
                    key={line.key}
                    className="grid gap-5 rounded-[20px] bg-paper-light p-4 sm:grid-cols-[140px_1fr]"
                  >
                    <Link
                      to={`/product/${line.product.id}`}
                      className="overflow-hidden rounded-[14px] bg-paper-deep"
                    >
                      <img
                        {...responsiveImage(line.product.images[0], "120px")}
                        alt={line.product.imageDescription}
                        className="h-40 w-full object-cover sm:h-full"
                        loading="lazy"
                        decoding="async"
                      />
                    </Link>

                    <div className="space-y-4">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <Link
                            to={`/product/${line.product.id}`}
                            className="font-serif text-2xl text-foreground transition hover:text-primary"
                          >
                            {line.product.name}
                          </Link>
                          <p className="mt-2 text-[15px] text-muted-foreground">
                            {formatPrice(line.product.priceInr)} each
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromInquiryBag(line.key)}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-full border-[1.5px] border-dashed border-ink/30 text-muted-foreground transition hover:border-destructive hover:text-destructive"
                          aria-label={`Remove ${line.product.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      {((line.product.sizes.length > 0 && !line.size) ||
                        (line.product.colorOptions.length > 1 && !line.color)) &&
                        line.product.stockStatus !== "made-to-order" && (
                          <div className="flex flex-wrap gap-3">
                            {line.product.sizes.length > 0 && !line.size && (
                              <label className="flex flex-col gap-1 text-[14px] font-medium text-ink/80">
                                Size
                                <select
                                  className={selectClass}
                                  value=""
                                  onChange={(event) => updateInquiryChoice(line.key, { size: event.target.value })}
                                >
                                  <option value="" disabled>
                                    Choose a size
                                  </option>
                                  {line.product.sizes.map((size) => (
                                    <option key={size} value={size}>
                                      {size}
                                    </option>
                                  ))}
                                </select>
                              </label>
                            )}
                            {line.product.colorOptions.length > 1 && !line.color && (
                              <label className="flex flex-col gap-1 text-[14px] font-medium text-ink/80">
                                Colour
                                <select
                                  className={selectClass}
                                  value=""
                                  onChange={(event) => updateInquiryChoice(line.key, { color: event.target.value })}
                                >
                                  <option value="" disabled>
                                    Choose a colour
                                  </option>
                                  {line.product.colorOptions.map((colour) => (
                                    <option key={colour} value={colour}>
                                      {colour}
                                    </option>
                                  ))}
                                </select>
                              </label>
                            )}
                          </div>
                        )}

                      <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                        {line.size && (
                          <span className="rounded-full bg-paper-deep px-3 py-1">
                            Size: {line.size}
                          </span>
                        )}
                        {line.color && (
                          <span className="rounded-full bg-paper-deep px-3 py-1">
                            Color: {line.color}
                          </span>
                        )}
                        <span className="rounded-full bg-paper-deep px-3 py-1">
                          {delivery.short}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border/70 pt-4">
                        <div className="inline-flex items-center border border-border">
                          <button
                            type="button"
                            onClick={() =>
                              updateInquiryQuantity(line.key, line.quantity - 1)
                            }
                            className="inline-flex h-10 w-10 items-center justify-center text-foreground"
                            aria-label={`Decrease quantity for ${line.product.name}`}
                          >
                            <Minus className="h-4 w-4" />
                          </button>
                          <span className="min-w-10 text-center text-[15px] font-medium">
                            {line.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateInquiryQuantity(line.key, line.quantity + 1)
                            }
                            className="inline-flex h-10 w-10 items-center justify-center text-foreground"
                            aria-label={`Increase quantity for ${line.product.name}`}
                          >
                            <Plus className="h-4 w-4" />
                          </button>
                        </div>
                        <p className="text-[15px] font-semibold text-foreground">
                          {formatPrice(line.product.priceInr * line.quantity)}
                        </p>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            <aside className="h-fit rounded-[20px] bg-paper-light p-6">
              <h2 className="font-serif text-2xl text-foreground">
                Inquiry summary
              </h2>
              <div className="mt-5 space-y-3 text-[15px] text-muted-foreground">
                <div className="flex justify-between gap-4">
                  <span>Pieces</span>
                  <span className="font-medium text-foreground">{inquiryCount}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span>Pieces total</span>
                  <span className="font-medium text-foreground">
                    {formatPrice(inquiryTotalInr)}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span>Shipping in India</span>
                  <span className="font-medium text-foreground">{formatPrice(SHIPPING_FEE_INR)}</span>
                </div>
                <div className="flex justify-between gap-4 border-t border-border/70 pt-3 text-[17px]">
                  <span className="font-semibold text-foreground">Total</span>
                  <span className="font-semibold text-foreground">
                    {formatPrice(inquiryTotalInr + SHIPPING_FEE_INR)}
                  </span>
                </div>
              </div>
              <div className="mt-6 grid gap-3">
                <PayNowButton
                  key={paymentLines.map((line) => `${line.id}:${line.quantity}:${line.size}:${line.colour}`).join("|")}
                  request={{ kind: "bag", lines: paymentLines }}
                  amountInr={inquiryTotalInr}
                  blockedReason={payProblem}
                  link={buildAbsoluteUrl("/inquiry-bag")}
                  details={paidDetails}
                  againLabel="Empty the bag and start again"
                  onStartAgain={clearInquiryBag}
                />
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-outline-stitch w-full"
                >
                  Ask a question on WhatsApp first
                </a>
                <button
                  type="button"
                  onClick={clearInquiryBag}
                  className="text-[15px] font-medium text-muted-foreground transition hover:text-destructive"
                >
                  Clear inquiry bag
                </button>
              </div>
            </aside>
          </section>
        ) : (
          <section className="rounded-[20px] border-[1.5px] border-dashed border-ink/30 bg-paper-light p-10 text-center">
            <h2 className="font-serif text-3xl text-foreground">
              Your inquiry bag is empty
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-[15px] leading-7 text-muted-foreground">
              Add products from the crochet collection and send one combined
              WhatsApp inquiry when you are ready.
            </p>
            <Link
              to="/shop-crochet"
              className="btn-stitch mt-6"
            >
              Browse crochet
            </Link>
          </section>
        )}
      </div>
    </div>
  );
};

export default InquiryBagPage;
