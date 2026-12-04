import { MessageCircle } from "lucide-react";
import { matchPath, useLocation } from "react-router-dom";
import { getArtworkById } from "@/data/artworks";
import { getProductById } from "@/data/catalog";
import { buildWhatsAppUrl } from "@/data/site";
import { artQuestionMessage, productQuestionMessage } from "@/lib/whatsapp";

const GENERAL_MESSAGE = "Hi Hunar Birds! I would like to know more about your handmade products.";

/** On a piece or painting page the message names it and links to it; elsewhere it stays general. */
function messageFor(pathname: string) {
  const productId = matchPath("/product/:id", pathname)?.params.id;
  const product = productId ? getProductById(productId) : undefined;
  if (product) return productQuestionMessage(product);

  const artId = matchPath("/art/:id", pathname)?.params.id;
  const artwork = artId ? getArtworkById(artId) : undefined;
  if (artwork) return artQuestionMessage(artwork);

  return GENERAL_MESSAGE;
}

const FloatingWhatsAppButton = () => {
  const { pathname } = useLocation();

  return (
    <a
      href={buildWhatsAppUrl(messageFor(pathname))}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-4 right-4 md:bottom-6 md:right-6 z-50 flex items-center gap-2 rounded-full bg-[#1B6E3C] px-4 py-3 font-sans text-sm font-medium text-[hsl(0,0%,100%)] shadow-lg transition-all duration-300 hover:bg-[#145530] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      aria-label="Talk to the Maker on WhatsApp"
    >
      <MessageCircle className="h-5 w-5" />
      <span className="hidden sm:inline">Talk to the Maker</span>
    </a>
  );
};

export default FloatingWhatsAppButton;
