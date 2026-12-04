import { MessageCircle } from "lucide-react";
import { buildWhatsAppUrl } from "@/data/site";

const FloatingWhatsAppButton = () => (
  <a
    href={buildWhatsAppUrl(
      "Hi Hunar Birds! I would like to know more about your handmade products.",
    )}
    target="_blank"
    rel="noopener noreferrer"
    className="fixed bottom-4 right-4 md:bottom-6 md:right-6 z-50 flex items-center gap-2 rounded-full bg-[#1B6E3C] px-4 py-3 font-sans text-sm font-medium text-[hsl(0,0%,100%)] shadow-lg transition-all duration-300 hover:bg-[#145530] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    aria-label="Talk to the Maker on WhatsApp"
  >
    <MessageCircle className="h-5 w-5" />
    <span className="hidden sm:inline">Talk to the Maker</span>
  </a>
);

export default FloatingWhatsAppButton;
