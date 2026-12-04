import { describe, expect, it } from "vitest";
import { artworks } from "@/data/artworks";
import { getProductById, products } from "@/data/catalog";
import { buildWhatsAppUrl, siteConfig } from "@/data/site";
import {
  artOrderMessage,
  artQuestionMessage,
  bagMessage,
  productOrderMessage,
  productQuestionMessage,
} from "@/lib/whatsapp";

const top = getProductById("ocean-bloom-crochet-top")!;
const bandana = getProductById("ocean-breeze-bandana")!;
const coasters = getProductById("petal-knit-coaster-set")!;

describe("WhatsApp messages", () => {
  it("go to the shop's number on the main domain", () => {
    expect(siteConfig.url).toBe("https://www.hunarbirds.in");
    expect(buildWhatsAppUrl("hi")).toBe(`https://wa.me/${siteConfig.whatsappNumber}?text=hi`);
  });

  it("name every piece and link to its own page", () => {
    for (const product of products) {
      const link = `https://www.hunarbirds.in/product/${product.id}`;
      for (const message of [productOrderMessage({ product }), productQuestionMessage(product)]) {
        expect(message).toContain(`*${product.name}*`);
        expect(message).toContain(link);
      }
    }
    for (const artwork of artworks) {
      const link = `https://www.hunarbirds.in/art/${artwork.id}`;
      for (const message of [artOrderMessage(artwork, "original"), artOrderMessage(artwork, "print"), artQuestionMessage(artwork)]) {
        expect(message).toContain(`*${artwork.title}*`);
        expect(message).toContain(link);
      }
    }
  });

  it("repeat what the customer chose on the piece's page", () => {
    const message = productOrderMessage({ product: top, quantity: 2, size: "M", colour: "Ocean blue" });
    expect(message).toBe(
      [
        "Hi Hunar Birds! I would like to order this piece:",
        "",
        `*${top.name}*`,
        "Price: ₹2,800 each (₹5,600 for 2)",
        "Size: M",
        "Colour: Ocean blue",
        "Quantity: 2",
        "Availability: Made to order (4 to 6 days)",
        "https://www.hunarbirds.in/product/ocean-bloom-crochet-top",
        "",
        "Could you confirm when it can be ready and how I can pay?",
      ].join("\n"),
    );
  });

  it("ask for help with a size or colour the customer has not picked", () => {
    const message = productOrderMessage({ product: top });
    expect(message).toContain("Size: please help me choose");
    expect(message).toContain("Colour: please share the options");
    expect(productOrderMessage({ product: bandana })).not.toContain("Size:");
    expect(productOrderMessage({ product: bandana })).toContain("Could you confirm it is available and how I can pay?");
  });

  it("say what happens next when the customer picks a custom option", () => {
    const message = productOrderMessage({ product: top, size: "Custom fit", colour: "Custom palette" });
    expect(message).toContain("Size: Custom fit (I will share my measurements)");
    expect(message).toContain("Colour: Custom palette (I will share the colours I would like)");
    expect(bagMessage([{ product: top, quantity: 1, size: "Custom fit" }])).toContain("Size: Custom fit (I will share my measurements)");
    expect(productOrderMessage({ product: top, size: "M", colour: "Sage" })).not.toContain("I will share");
  });

  it("say which version of a painting is wanted, with its price", () => {
    const art = { ...artworks[0], medium: "Original painting", printSize: "Fine art print" };
    expect(artOrderMessage(art, "original")).toContain("the original painting");
    expect(artOrderMessage(art, "original")).toContain(`Original painting: ₹`);
    expect(artOrderMessage(art, "original")).not.toContain("Medium:");
    expect(artOrderMessage(art, "print")).toContain("a fine art print");
    expect(artOrderMessage(art, "print")).not.toContain("Print size:");

    const detailed = { ...art, medium: "Acrylic on canvas, 24 × 36 in", printSize: "A3 on 300 gsm matte paper" };
    expect(artOrderMessage(detailed, "original")).toContain("Medium: Acrylic on canvas, 24 × 36 in");
    expect(artOrderMessage(detailed, "print")).toContain("Print size: A3 on 300 gsm matte paper");
  });

  it("list every piece in the bag with its link, choices and the total", () => {
    const message = bagMessage([
      { product: top, quantity: 1, size: "S", color: "Sage" },
      { product: coasters, quantity: 3 },
    ]);
    expect(message).toContain("I would like to order these 2 pieces:");
    expect(message).toContain(`1. *${top.name}*\nQty 1 · Size: S · Colour: Sage · ₹2,800 each\nhttps://www.hunarbirds.in/product/${top.id}`);
    expect(message).toContain(`2. *${coasters.name}*\nQty 3 · ₹600 each\nhttps://www.hunarbirds.in/product/${coasters.id}`);
    expect(message).toContain("Total before shipping: ₹4,600");
    expect(bagMessage([{ product: coasters, quantity: 1 }], "pay")).toContain("Please send the payment link");
  });

  it("survive the trip through the link unchanged", () => {
    const message = productOrderMessage({ product: top, size: "L & XL?", colour: "Rose #2" });
    const url = new URL(buildWhatsAppUrl(message));
    expect(url.searchParams.get("text")).toBe(message);
  });
});
