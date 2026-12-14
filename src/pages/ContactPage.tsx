import { useState, type FormEvent } from "react";
import { Mail, MapPin, MessageCircle } from "lucide-react";
import { buildWhatsAppUrl, siteConfig } from "@/data/site";
import { useSeo } from "@/hooks/useSeo";
import { STATIC_PAGES } from "@/seo/meta";

const ContactPage = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // honeypot: people never see or fill this
  const [errors, setErrors] = useState<Partial<Record<"name" | "email" | "message", string>>>({});

  const validate = () => {
    const next: typeof errors = {};
    const trimmedEmail = email.trim();
    const trimmedMessage = message.trim();
    if (name.trim().length < 2) next.name = "Please tell us your name.";
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedEmail)) {
      next.email = "That email address does not look right. Check it, or leave it empty.";
    }
    if (trimmedMessage.length < 10) {
      next.message = "Please write a few words about what you would like (at least 10 characters).";
    } else if ((trimmedMessage.match(/https?:\/\//gi) ?? []).length > 2) {
      next.message = "Please send fewer links in one message.";
    }
    return next;
  };

  const fieldError = (field: keyof typeof errors) =>
    errors[field] ? (
      <p id={`contact-${field}-error`} className="mt-2 text-[14px] font-medium text-madder">
        {errors[field]}
      </p>
    ) : null;

  useSeo(STATIC_PAGES["/contact"]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (website) return; // filled in by a bot

    const found = validate();
    setErrors(found);
    const firstProblem = Object.keys(found)[0];
    if (firstProblem) {
      document.getElementById(`contact-${firstProblem}`)?.focus();
      return;
    }

    const composedMessage = [
      "Hi Hunar Birds!",
      `My name is ${name.trim()}.`,
      email.trim() && `You can reach me at ${email.trim()}.`,
      message.trim(),
    ]
      .filter(Boolean)
      .join(" ");

    window.open(
      buildWhatsAppUrl(composedMessage),
      "_blank",
      "noopener,noreferrer",
    );
  };

  return (
    <div className="min-h-screen bg-background px-6 py-16 md:px-10">
      <div className="mx-auto max-w-6xl space-y-10">
        <div className="text-center">
          <p className="hand text-[26px] text-madder">
            contact the maker
          </p>
          <h1 className="mt-4 font-serif text-5xl text-foreground md:text-7xl">
            Let&apos;s plan your <em>order</em>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-[15px] leading-7 text-muted-foreground md:text-base">
            Reach out for custom sizing, gifting, color changes, or art
            commissions. The fastest response is usually on WhatsApp.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-[0.85fr_1.15fr]">
          <div className="space-y-5">
            <section className="rounded-[20px] bg-paper-light p-6">
              <div className="flex items-start gap-4">
                <div className="rounded-full bg-rose p-3 text-madder">
                  <MessageCircle className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-serif text-2xl text-foreground">WhatsApp</h2>
                  <p className="mt-2 text-[15px] leading-7 text-muted-foreground">
                    Best for custom orders, fit guidance, and quick questions.
                  </p>
                  <a
                    href={buildWhatsAppUrl("Hi Hunar Birds! I would love help with an order.")}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex text-[15px] font-medium text-primary transition hover:underline"
                  >
                    Start a conversation
                  </a>
                </div>
              </div>
            </section>

            <section className="rounded-[20px] bg-paper-light p-6">
              <div className="flex items-start gap-4">
                <div className="rounded-full bg-rose p-3 text-madder">
                  <Mail className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-serif text-2xl text-foreground">Email</h2>
                  <p className="mt-2 text-[15px] leading-7 text-muted-foreground">
                    Better for commission briefs, gifting lists, or long-form notes.
                  </p>
                  <a
                    href={`mailto:${siteConfig.email}`}
                    className="mt-3 inline-flex text-[15px] font-medium text-primary transition hover:underline"
                  >
                    {siteConfig.email}
                  </a>
                </div>
              </div>
            </section>

            <section className="rounded-[20px] bg-paper-light p-6">
              <div className="flex items-start gap-4">
                <div className="rounded-full bg-rose p-3 text-madder">
                  <MapPin className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-serif text-2xl text-foreground">From India</h2>
                  <p className="mt-2 text-[15px] leading-7 text-muted-foreground">
                    Handmade in India with tracked shipping and direct support for each order.
                  </p>
                </div>
              </div>
            </section>
          </div>

          <form
            noValidate
            onSubmit={handleSubmit}
            className="relative rounded-[20px] bg-paper-light p-6 md:p-8"
          >
            <h2 className="font-serif text-3xl text-foreground">Send your details</h2>
            <p className="mt-3 text-[15px] leading-7 text-muted-foreground">
              This form opens a prefilled WhatsApp message so the conversation can continue directly.
            </p>

            <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
              <label htmlFor="contact-website">Leave this empty</label>
              <input
                id="contact-website"
                tabIndex={-1}
                autoComplete="off"
                value={website}
                onChange={(event) => setWebsite(event.target.value)}
              />
            </div>

            <div className="mt-8 space-y-5">
              <div>
                <label
                  htmlFor="contact-name"
                  className="mb-2 block text-[15px] font-medium text-foreground"
                >
                  Name <span aria-hidden="true" className="text-madder">*</span>
                </label>
                <input
                  id="contact-name"
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                  maxLength={80}
                  autoComplete="name"
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? "contact-name-error" : undefined}
                  className="h-12 w-full rounded-full border-[1.5px] border-dashed border-ink/40 bg-paper-light px-5 text-[16px] text-foreground outline-none transition-colors focus:border-solid focus:border-ink"
                  placeholder="Your name"
                />
                {fieldError("name")}
              </div>

              <div>
                <label
                  htmlFor="contact-email"
                  className="mb-2 block text-[15px] font-medium text-foreground"
                >
                  Email <span className="font-normal text-ink/70">(optional)</span>
                </label>
                <input
                  id="contact-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  maxLength={120}
                  autoComplete="email"
                  inputMode="email"
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? "contact-email-error" : undefined}
                  className="h-12 w-full rounded-full border-[1.5px] border-dashed border-ink/40 bg-paper-light px-5 text-[16px] text-foreground outline-none transition-colors focus:border-solid focus:border-ink"
                  placeholder="you@example.com"
                />
                {fieldError("email")}
              </div>

              <div>
                <label
                  htmlFor="contact-message"
                  className="mb-2 block text-[15px] font-medium text-foreground"
                >
                  Message <span aria-hidden="true" className="text-madder">*</span>
                </label>
                <textarea
                  id="contact-message"
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  required
                  maxLength={1500}
                  aria-invalid={Boolean(errors.message)}
                  aria-describedby={errors.message ? "contact-message-error" : undefined}
                  rows={6}
                  className="w-full rounded-[20px] border-[1.5px] border-dashed border-ink/40 bg-paper-light px-5 text-[16px] text-foreground outline-none transition-colors focus:border-solid focus:border-ink py-4"
                  placeholder="Tell us about the piece you want, your size, or your gifting timeline."
                />
                {fieldError("message")}
              </div>
            </div>

            <button
              type="submit"
              className="btn-stitch mt-8"
            >
              Continue on WhatsApp
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ContactPage;
