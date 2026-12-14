import { useMemo, useRef, useState } from "react";
import { responsiveImage } from "@/lib/images";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import aboutImage from "@/assets/about-craft.jpg";
import ProductCard from "@/components/ProductCard";
import Reveal from "@/components/Reveal";
import {
  ChatHeart,
  CrochetFlower,
  FlyingBirds,
  HandArrow,
  HandTick,
  MadhubaniBand,
  Parcel,
  Polaroid,
  PriceTag,
  Scallop,
  Sprig,
  Squiggle,
  Tape,
  TapeMeasure,
  YarnBall,
} from "@/components/craft";
import { artworks, formatPrice } from "@/data/artworks";
import { products, type Product } from "@/data/products";
import { buildWhatsAppUrl, siteConfig } from "@/data/site";
import { useSeo } from "@/hooks/useSeo";
import { STATIC_PAGES } from "@/seo/meta";
import { cn } from "@/lib/utils";

const lowestPrice = Math.min(...products.map((product) => product.priceInr));
const lowestPrintPrice = Math.min(...artworks.map((artwork) => artwork.printPrice));
const heroProduct = products.find((product) => product.id === "ocean-bloom-crochet-top");

const promises = [
  { icon: YarnBall, title: "Crocheted by hand", copy: "One maker, one piece at a time" },
  { icon: TapeMeasure, title: "Made to your size", copy: "Measurements agreed before we start" },
  { icon: Parcel, title: "Tracked across India", copy: "Wrapped with care, tracked to your door" },
  { icon: ChatHeart, title: "Talk to the maker", copy: "Every order is a WhatsApp chat" },
];

const categories = [
  {
    title: "Wearables",
    note: "tops, skirts & baby sets",
    to: "/shop-crochet?category=wearables",
    image: "/products/heritage-floral-knit-skirt/2.webp",
    backing: "bg-rose",
    tilt: "md:-rotate-1",
  },
  {
    title: "Accessories",
    note: "bandanas, headbands & mitts",
    to: "/shop-crochet?category=accessories",
    image: "/products/lavender-edge-bandana/1.webp",
    backing: "bg-[hsl(39_70%_80%)]",
    tilt: "md:rotate-1",
  },
  {
    title: "Home decor",
    note: "blankets, cushions & coasters",
    to: "/shop-crochet?category=home",
    image: "/products/mauve-mosaic-blanket/1.webp",
    backing: "bg-[hsl(84_22%_78%)]",
    tilt: "md:-rotate-1",
  },
  {
    title: "Original art",
    note: `paintings, prints from ${formatPrice(lowestPrintPrice)}`,
    to: "/art-gallery",
    image: "/paintings/painting-1.webp",
    backing: "bg-[hsl(225_30%_82%)]",
    tilt: "md:rotate-1",
  },
];

type RailTab = { id: string; label: string; filter: (product: Product) => boolean };

const railTabs: RailTab[] = [
  { id: "best", label: "Best sellers", filter: (p) => p.bestSeller },
  { id: "ready", label: "Ready to ship", filter: (p) => p.stockStatus !== "made-to-order" },
  { id: "gifts", label: "Gifts under ₹1,000", filter: (p) => p.priceInr < 1000 },
  { id: "little", label: "For little ones", filter: (p) => p.tags.includes("little-ones") },
];

const customSteps = [
  {
    title: "Pick a piece, or send us a picture",
    copy: "Choose anything from the shop, or share a reference you love. We talk through yarn, colour and fit.",
  },
  {
    title: "We agree every little detail",
    copy: "Measurements, colours, price and making time are confirmed on WhatsApp before a stitch is made.",
  },
  {
    title: "It's made, wrapped and sent",
    copy: "Your piece is crocheted by hand, packed with care and shipped with tracking anywhere in India.",
  },
];

const faqs = [
  {
    q: "How long until my order arrives?",
    a: "Ready-to-ship pieces leave within 1 to 2 business days. Made-to-order pieces take their making time, shown on every product (usually 2 to 7 days), and then 3 to 6 business days to reach most Indian cities.",
  },
  {
    q: "Can I get a piece in my size or colours?",
    a: "Yes. Most wearables can be made to your bust, waist and length, and most pieces can be made in a different palette. Everything is agreed with you on WhatsApp before work begins.",
  },
  {
    q: "How do I pay?",
    a: siteConfig.securePaymentNote,
  },
  {
    q: "What if something arrives damaged or wrong?",
    a: "Message us within 48 hours with clear photos and your order details. Made-to-order pieces are made for your approved size and colours, so general returns are limited, but damaged or incorrect pieces are always put right.",
  },
  {
    q: "Do you ship outside India?",
    a: "Shipping is currently available across India. If you are abroad, send us a message and we will tell you what is possible.",
  },
];

const ease = [0.22, 1, 0.36, 1] as const;

/* ------------------------------------------------------------------ */

const Hero = () => {
  const reduce = useReducedMotion();
  const customUrl = buildWhatsAppUrl("Hi Hunar Birds! I would love to plan a custom crochet piece.");
  const rise = (delay: number) => ({
    initial: reduce ? false : { opacity: 0, y: 24 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.8, delay, ease },
  });
  // The headline is the first thing people (and Google) wait for, so it slides in without fading from invisible.
  const headline = {
    initial: reduce ? false : { y: 18 },
    animate: { y: 0 },
    transition: { duration: 0.8, delay: 0.05, ease },
  };

  return (
    <section className="relative overflow-hidden">
      <div className="page-max page-x grid items-center gap-12 pb-20 pt-10 md:pt-14 lg:grid-cols-[1fr_1.05fr] lg:gap-10 lg:pb-24">
        <div className="relative z-10 max-w-[620px]">
          <motion.p {...rise(0)} className="hand flex items-center gap-2 text-[26px] text-madder">
            hello from our little studio
            <CrochetFlower className="h-6 w-6 text-madder" />
          </motion.p>
          <motion.h1
            {...headline}
            className="mt-3 text-[50px] leading-[0.98] sm:text-[64px] xl:text-[84px]"
          >
            Crochet made slowly,{" "}
            <span className="relative inline-block whitespace-nowrap">
              <em>by hand</em>
              <Squiggle />
            </span>
            , just for you
          </motion.h1>
          <motion.p {...rise(0.15)} className="mt-6 max-w-[34rem] text-[18px] leading-relaxed md:text-[19px]">
            We crochet tops, baby frocks, bandanas, blankets and coasters one
            stitch at a time in India, and make most of them in your
            measurements and your favourite colours.
          </motion.p>
          <motion.div {...rise(0.25)} className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link to="/shop-crochet" className="btn-stitch">
              Browse the pieces <ArrowRight className="h-4 w-4" />
            </Link>
            <a href={customUrl} target="_blank" rel="noopener noreferrer" className="btn-outline-stitch">
              Plan something custom
            </a>
          </motion.div>
          <motion.p {...rise(0.35)} className="mt-6 text-[16px] text-ink/75">
            {products.length} pieces in the shop, from {formatPrice(lowestPrice)} · shipped across India
          </motion.p>
        </div>

        {/* the worktable collage */}
        <div className="relative mx-auto h-[460px] w-full max-w-[560px] sm:h-[600px] lg:h-[640px]">
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease }}
            className="arch absolute right-[4%] top-0 h-[84%] w-[66%] border-[6px] border-paper-light bg-paper-deep shadow-[0_24px_40px_-22px_hsl(22_40%_15%/0.55)]"
          >
            <img
              {...responsiveImage("/products/ocean-bloom-crochet-top/1.webp", "(min-width: 1024px) 30vw, 66vw")}
              alt="The Ocean Bloom crochet top, worn, with its white crochet flower at the neckline"
              className="h-full w-full object-cover"
              loading="eager"
              {...{ fetchpriority: "high" }}
            />
          </motion.div>

          {heroProduct && (
            <motion.div
              initial={reduce ? false : { opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.6, ease }}
              className="absolute right-[1%] top-[48%] z-20"
            >
              <PriceTag rotate={8} sway className="text-[24px]">
                {formatPrice(heroProduct.priceInr)}
              </PriceTag>
            </motion.div>
          )}

          <motion.div
            initial={reduce ? false : { opacity: 0, y: 40, rotate: -14 }}
            animate={{ opacity: 1, y: 0, rotate: 0 }}
            transition={{ duration: 0.9, delay: 0.3, ease }}
            className="absolute bottom-0 left-0 z-10 w-[44%]"
          >
            <Polaroid
              {...responsiveImage("/products/handmade-crochet-baby-frock-set/1.webp", "(min-width: 1024px) 20vw, 45vw")}
              alt="Cream crochet baby frock with plum stripes, laid flat beside a wooden crochet hook"
              caption="baby frock, 4–5 days"
              rotate={-6}
              tape="turmeric"
              loading="eager"
            />
          </motion.div>

          <motion.div
            initial={reduce ? false : { opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.45, ease }}
            className="absolute left-[2%] top-[4%] w-[30%]"
          >
            <Polaroid
              {...responsiveImage("/products/petal-knit-coaster-set/1.webp", "(min-width: 1024px) 20vw, 45vw")}
              alt="A stack of round crochet coasters in bright colours"
              rotate={5}
              tape="leaf"
              loading="eager"
            />
          </motion.div>

          <motion.div
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 1 }}
            className="pointer-events-none absolute left-0 top-[36%] z-20 hidden h-[20%] w-[64%] text-ink sm:block"
          >
            <p className="hand absolute bottom-0 left-0 w-[140px] -rotate-6 text-[22px] leading-tight">
              that little flower? crocheted too
            </p>
            <HandArrow className="absolute bottom-[52%] left-[33%] h-[72%] w-[72%] -scale-y-100 text-madder" preserveAspectRatio="none" />
          </motion.div>

          <YarnBall className="absolute -bottom-2 right-[6%] h-16 w-16 rotate-12 text-ink/70 sm:h-20 sm:w-20" />
          <FlyingBirds className="absolute -top-2 left-[36%] h-8 w-16 text-madder/80" />
        </div>
      </div>
    </section>
  );
};

const PromiseRibbon = () => (
  <section aria-label="Why shop with Hunar Birds" className="bg-paper-deep">
    <div className="stitch-x mx-auto w-[calc(100%-24px)] translate-y-2 text-madder/50" />
    <ul className="page-max page-x no-scrollbar flex snap-x gap-10 overflow-x-auto py-8 lg:grid lg:grid-cols-4 lg:overflow-visible">
      {promises.map(({ icon: Icon, title, copy }, index) => (
        <li key={title} className="flex min-w-[250px] snap-start items-center gap-4 lg:min-w-0">
          <Icon className={cn("h-14 w-14 shrink-0 text-ink", index % 2 ? "rotate-6" : "-rotate-6")} />
          <span>
            <span className="block font-serif text-[21px] leading-tight soft-serif">{title}</span>
            <span className="mt-0.5 block text-[15px] text-ink/75">{copy}</span>
          </span>
        </li>
      ))}
    </ul>
    <div className="stitch-x mx-auto w-[calc(100%-24px)] -translate-y-2 text-madder/50" />
  </section>
);

const CategoryTiles = () => (
  <section className="page-max page-x pt-24 md:pt-32">
    <Reveal className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="hand text-[26px] text-madder">what are you looking for?</p>
        <h2 className="mt-1 text-[44px] md:text-[64px]">
          Find your <em>piece</em>
        </h2>
      </div>
      <Link to="/shop-crochet" className="link-underline text-[16px]">
        See everything
      </Link>
    </Reveal>
    <div className="mt-12 grid grid-cols-2 gap-x-3 gap-y-6 md:gap-6 lg:grid-cols-4">
      {categories.map((category, index) => (
        <Reveal key={category.title} delay={index * 0.08}>
          <Link
            to={category.to}
            className={cn(
              "group block rounded-[22px] p-3 pb-5 transition-transform duration-500 hover:-translate-y-1.5 hover:rotate-0 md:p-4 md:pb-6",
              category.backing,
              category.tilt,
            )}
          >
            <div className="arch aspect-[4/5] bg-paper-light">
              <img
                {...responsiveImage(category.image, "(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw")}
                alt=""
                loading="lazy"
                className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-[1.05]"
              />
            </div>
            <div className="px-1 pt-4 text-center">
              <span className="block font-serif text-[26px] italic leading-none soft-serif md:text-[32px]">
                {category.title}
              </span>
              <span className="hand mt-1.5 block text-[19px] leading-tight text-ink/80 md:text-[21px]">{category.note}</span>
            </div>
          </Link>
        </Reveal>
      ))}
    </div>
  </section>
);

const ProductRail = () => {
  const [active, setActive] = useState(railTabs[0].id);
  const scroller = useRef<HTMLDivElement>(null);
  const tab = railTabs.find((item) => item.id === active) ?? railTabs[0];
  const items = useMemo(() => products.filter(tab.filter), [tab]);

  const scrollBy = (direction: number) => {
    const node = scroller.current;
    if (!node) return;
    node.scrollBy({ left: direction * node.clientWidth * 0.8, behavior: "smooth" });
  };

  return (
    <section className="pt-24 md:pt-32">
      <div className="page-max page-x">
        <Reveal>
          <p className="hand text-[26px] text-madder">fresh off the hook</p>
          <h2 className="mt-1 text-[44px] md:text-[64px]">
            Little <em>favourites</em>
          </h2>
        </Reveal>
        <div className="mt-6 flex items-center justify-between gap-4">
          <div role="tablist" aria-label="Product groups" className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 py-1">
            {railTabs.map((item) => (
              <button
                key={item.id}
                role="tab"
                type="button"
                aria-selected={item.id === active}
                onClick={() => {
                  setActive(item.id);
                  scroller.current?.scrollTo({ left: 0 });
                }}
                className="pill shrink-0"
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="hidden shrink-0 gap-2 md:flex">
            <button type="button" onClick={() => scrollBy(-1)} aria-label="Scroll back" className="grid h-12 w-12 place-items-center rounded-full border-[1.5px] border-dashed border-ink/50 transition-colors hover:border-solid hover:bg-rose">
              <ArrowLeft className="h-5 w-5" />
            </button>
            <button type="button" onClick={() => scrollBy(1)} aria-label="Scroll forward" className="grid h-12 w-12 place-items-center rounded-full border-[1.5px] border-dashed border-ink/50 transition-colors hover:border-solid hover:bg-rose">
              <ArrowRight className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>

      <div
        ref={scroller}
        role="tabpanel"
        className="no-scrollbar mt-8 flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth scroll-pl-4 px-4 pb-4 sm:scroll-pl-6 sm:px-6 lg:scroll-pl-10 lg:px-10 2xl:scroll-pl-[calc((100vw_-_1400px)/2_+_2.5rem)] 2xl:px-[calc((100vw_-_1400px)/2_+_2.5rem)]"
      >
        {items.map((product, index) => (
          <motion.div
            key={`${active}-${product.id}`}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: Math.min(index, 5) * 0.06 }}
            className="w-[72%] shrink-0 snap-start sm:w-[44%] md:w-[31%] xl:w-[23.5%]"
          >
            <ProductCard product={product} />
          </motion.div>
        ))}
        <Link
          to="/shop-crochet"
          className="group grid aspect-[4/5] w-[72%] shrink-0 snap-start place-items-center rounded-[18px] border-2 border-dashed border-madder/40 p-8 text-center transition-colors hover:bg-paper-deep sm:w-[44%] md:w-[31%] xl:w-[23.5%]"
        >
          <span>
            <Sprig className="mx-auto h-16 w-16 text-leaf" />
            <span className="mt-3 block font-serif text-[34px] italic leading-none soft-serif">
              see all {products.length}
            </span>
            <ArrowRight className="mx-auto mt-4 h-6 w-6 transition-transform group-hover:translate-x-1" />
          </span>
        </Link>
      </div>
    </section>
  );
};

const CustomOrder = () => (
  <section className="mt-24 md:mt-32">
    <Scallop color="hsl(var(--rose))" side="up" />
    <div className="bg-rose">
      <div className="page-max page-x grid items-center gap-14 py-20 md:py-24 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
        <Reveal className="relative mx-auto w-full max-w-[460px]">
          <div className="arch aspect-[4/5] border-[6px] border-paper-light shadow-[0_24px_40px_-22px_hsl(22_40%_15%/0.55)]">
            <img
              src={aboutImage}
              alt="Hands crocheting rust and cream yarn with a metal hook"
              loading="lazy"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="absolute -bottom-8 -right-2 w-[44%] sm:-right-8">
            <Polaroid
              {...responsiveImage("/products/sunbeam-baby-blanket/1.webp", "(min-width: 1024px) 50vw, 100vw")}
              alt="Sunbeam crochet baby blanket"
              caption="your colours here"
              rotate={6}
              tape="turmeric"
            />
          </div>
          <TapeMeasure className="absolute -left-4 top-6 h-16 w-16 -rotate-12 text-ink/70" />
        </Reveal>

        <Reveal delay={0.1}>
          <h2 className="text-[44px] md:text-[60px]">
            Made to <em>your</em> measurements
          </h2>
          <p className="mt-4 max-w-xl text-[18px] leading-relaxed">
            Shop sizes are only a starting point. Tell us your measurements and
            the colours you love, and your piece is made for you, not pulled
            from a shelf.
          </p>

          <div className="notebook relative mt-10 rounded-[6px] py-[36px] pl-[64px] pr-6 md:pr-10">
            <Tape className="-top-3 right-10 rotate-3" tone="leaf" />
            <p className="hand text-[28px] text-madder" style={{ lineHeight: "36px" }}>
              how a custom piece happens
            </p>
            <ol>
              {customSteps.map((step) => (
                <li key={step.title} className="relative mt-[36px]">
                  <HandTick className="absolute -left-[46px] top-[4px] h-7 w-7 text-madder" />
                  <span className="hand block text-[26px] text-ink" style={{ lineHeight: "36px" }}>
                    {step.title}
                  </span>
                  <span className="block text-[16px] text-ink/85" style={{ lineHeight: "36px" }}>
                    {step.copy}
                  </span>
                </li>
              ))}
            </ol>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href={buildWhatsAppUrl("Hi Hunar Birds! I would love to plan a custom piece in my size.")}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-stitch"
            >
              Start on WhatsApp
            </a>
            <Link to="/size-guide" className="btn-outline-stitch">
              Read the size guide
            </Link>
          </div>
        </Reveal>
      </div>
    </div>
    <Scallop color="hsl(var(--rose))" side="down" />
  </section>
);

const ArtTeaser = () => {
  const featured = artworks.slice(0, 3);

  return (
    <section className="pt-24 md:pt-32">
      <div className="bg-paper-deep">
        <MadhubaniBand />
        <div className="page-max page-x grid gap-12 py-20 md:py-24 lg:grid-cols-[0.8fr_2fr] lg:gap-14">
          <Reveal className="lg:pt-6">
            <p className="hand text-[26px] text-madder">from the painting corner</p>
            <h2 className="mt-1 text-[44px] md:text-[60px]">
              Art for your <em>walls</em>
            </h2>
            <p className="mt-5 max-w-sm text-[18px] leading-relaxed">
              Madhubani-inspired, devotional and landscape paintings. Take home
              the original, or a fine art print from {formatPrice(lowestPrintPrice)}.
            </p>
            <Link to="/art-gallery" className="btn-outline-stitch mt-8">
              Walk through the gallery
            </Link>
          </Reveal>
          <div className="grid grid-cols-2 items-start gap-6 md:grid-cols-3 md:gap-8">
            {featured.map((artwork, index) => (
              <Reveal
                key={artwork.id}
                delay={index * 0.08}
                className={cn(index === 2 && "hidden md:block", index === 1 && "md:mt-14", index === 2 && "md:mt-4")}
              >
                <Link to={`/art/${artwork.id}`} className="group block">
                  <div className={cn("frame transition-transform duration-500 group-hover:-translate-y-1", index === 1 ? "rotate-1" : "-rotate-1")}>
                    <img
                      {...responsiveImage(artwork.image, "(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw")}
                      alt={artwork.title}
                      loading="lazy"
                      className="aspect-[3/4] w-full object-cover"
                    />
                  </div>
                  <p className="mt-4 font-serif text-[19px] leading-tight soft-serif">{artwork.title}</p>
                  <p className="hand text-[20px] text-madder">
                    print {formatPrice(artwork.printPrice)} · original {formatPrice(artwork.originalPrice)}
                  </p>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
        <MadhubaniBand />
      </div>
    </section>
  );
};

const Story = () => (
  <section className="page-max page-x grid items-center gap-14 pt-24 md:pt-32 lg:grid-cols-[1.3fr_1fr] lg:gap-20">
    <Reveal>
      <img src="/hunar-birds-logo-160.webp" width="160" height="160" alt="" className="h-16 w-auto mix-blend-multiply" />
      <p className="mt-6 max-w-[30ch] font-serif text-[28px] italic leading-[1.22] soft-serif md:text-[34px]">
        Hunar means skill. Every piece here is crocheted by hand in a small
        studio in India, and every painting is an original.
      </p>
      <p className="hand mt-5 text-[28px] text-madder">with love, the Hunar Birds studio</p>
      <Link to="/about" className="link-underline mt-6 inline-block text-[16px]">
        Read our story
      </Link>
    </Reveal>
    <Reveal delay={0.1} className="relative mx-auto grid w-full max-w-[520px] grid-cols-2 gap-5 pb-6">
      <Polaroid
        {...responsiveImage("/products/sunloom-bloom-cushion-cover/1.webp", "(min-width: 1024px) 20vw, 45vw")}
        alt="Sunloom Bloom crochet cushion cover on a sofa"
        caption="sunloom cushion"
        rotate={-4}
      />
      <Polaroid
        {...responsiveImage("/products/terracotta-lace-headband/1.webp", "(min-width: 1024px) 20vw, 45vw")}
        alt="Terracotta lace crochet headband"
        caption="lace headband"
        rotate={5}
        tape="turmeric"
        className="mt-14"
      />
      <FlyingBirds className="absolute -top-8 right-6 h-10 w-20 text-madder/80" />
    </Reveal>
  </section>
);

const Questions = () => (
  <section className="page-max page-x grid gap-12 py-24 md:py-32 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
    <Reveal>
      <p className="hand text-[26px] text-madder">good to know</p>
      <h2 className="mt-1 text-[44px] md:text-[60px]">
        Before you <em>order</em>
      </h2>
      <p className="mt-5 max-w-sm text-[18px] leading-relaxed">
        Still unsure about something? Ask the maker directly. There is a real
        person on the other end of every chat.
      </p>
      <a
        href={buildWhatsAppUrl("Hi Hunar Birds! I have a question before ordering.")}
        target="_blank"
        rel="noopener noreferrer"
        className="link-underline mt-6 inline-block text-[16px]"
      >
        Ask on WhatsApp
      </a>
    </Reveal>
    <Reveal delay={0.08}>
      <Accordion type="single" collapsible defaultValue="item-0">
        {faqs.map((faq, index) => (
          <AccordionItem key={faq.q} value={`item-${index}`} className="border-b-0">
            <AccordionTrigger className="py-5 text-left font-serif text-[21px] font-normal soft-serif hover:text-madder hover:no-underline">
              {faq.q}
            </AccordionTrigger>
            <AccordionContent className="max-w-[62ch] text-[17px] leading-relaxed text-ink/85">
              {faq.a}
            </AccordionContent>
            <div className="stitch-x text-madder/40" aria-hidden="true" />
          </AccordionItem>
        ))}
      </Accordion>
    </Reveal>
  </section>
);

const HomePage = () => {
  useSeo(STATIC_PAGES["/"]);

  return (
    <>
      <Hero />
      <PromiseRibbon />
      <CategoryTiles />
      <ProductRail />
      <CustomOrder />
      <ArtTeaser />
      <Story />
      <Questions />
    </>
  );
};

export default HomePage;
