/* Hand-drawn pieces of the maker's worktable: doodles, stitches, scallops, tape and tags. */
import type { CSSProperties, ReactNode, SVGProps } from "react";
import { cn } from "@/lib/utils";

type DoodleProps = SVGProps<SVGSVGElement> & { className?: string };

const line = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export const PaperGrain = () => <div aria-hidden="true" className="paper-grain" />;

/* ---------------- doodles ---------------- */

export const YarnBall = ({ className, ...rest }: DoodleProps) => (
  <svg viewBox="0 0 64 64" aria-hidden="true" className={className} {...rest}>
    <g {...line}>
      <circle cx="29" cy="36" r="19" />
      <path d="M13 27c8 4 22 4 31-2" />
      <path d="M10.5 37c10 5 27 5 37-3" />
      <path d="M14 47c9 4 21 3 30-4" />
      <path d="M22 19c-4 10-3 26 4 35" />
      <path d="M33 18c5 9 6 24 1 35" />
      <path d="M46 45c6 3 9 9 5 14" />
      <path d="M41 6l15 32" />
      <path d="M56 38c1.4 3-1.6 4.6-3 2.4" />
    </g>
  </svg>
);

export const CrochetFlower = ({ className, ...rest }: DoodleProps) => (
  <svg viewBox="0 0 64 64" aria-hidden="true" className={className} {...rest}>
    <g {...line}>
      {[0, 72, 144, 216, 288].map((angle) => (
        <ellipse key={angle} cx="32" cy="17" rx="8" ry="12" transform={`rotate(${angle} 32 32)`} />
      ))}
      <circle cx="32" cy="32" r="5" />
    </g>
  </svg>
);

export const FlyingBirds = ({ className, ...rest }: DoodleProps) => (
  <svg viewBox="0 0 64 32" aria-hidden="true" className={className} {...rest}>
    <g {...line}>
      <path d="M4 18q5-7 10 0q5-7 10 0" />
      <path d="M30 8q4-6 8 0q4-6 8 0" />
      <path d="M42 24q3-4.5 6 0q3-4.5 6 0" />
    </g>
  </svg>
);

export const TapeMeasure = ({ className, ...rest }: DoodleProps) => (
  <svg viewBox="0 0 64 64" aria-hidden="true" className={className} {...rest}>
    <g {...line}>
      <circle cx="22" cy="32" r="15" />
      <circle cx="22" cy="32" r="4.5" />
      <path d="M37 27h21v9H35" />
      <path d="M42 27v3.5M46.5 27v5M51 27v3.5M55.5 27v5" />
    </g>
  </svg>
);

export const Parcel = ({ className, ...rest }: DoodleProps) => (
  <svg viewBox="0 0 64 64" aria-hidden="true" className={className} {...rest}>
    <g {...line}>
      <path d="M10 24l22-10 22 10v22L32 56 10 46z" />
      <path d="M10 24l22 10 22-10M32 34v22" />
      <path d="M21 19l22 10" />
      <path d="M32 14c-6-8-13-3-6 0M32 14c6-8 13-3 6 0" />
    </g>
  </svg>
);

export const ChatHeart = ({ className, ...rest }: DoodleProps) => (
  <svg viewBox="0 0 64 64" aria-hidden="true" className={className} {...rest}>
    <g {...line}>
      <path d="M11 13h42a5 5 0 0 1 5 5v21a5 5 0 0 1-5 5H29l-11 9v-9h-7a5 5 0 0 1-5-5V18a5 5 0 0 1 5-5z" />
      <path d="M32 36c-8-5-10-9-7-12 2-2 5-1 7 2 2-3 5-4 7-2 3 3 1 7-7 12z" />
    </g>
  </svg>
);

export const Sprig = ({ className, ...rest }: DoodleProps) => (
  <svg viewBox="0 0 64 64" aria-hidden="true" className={className} {...rest}>
    <g {...line}>
      <path d="M10 58C22 42 32 26 54 8" />
      <path d="M21 44c-9-1-13-7-12-12 7 1 11 6 12 12z" />
      <path d="M21 44c2-9 8-12 13-11-1 7-6 11-13 11z" />
      <path d="M33 29c-8-2-11-8-9-13 7 2 10 7 9 13z" />
      <path d="M33 29c3-8 9-10 14-8-2 7-8 10-14 8z" />
      <path d="M45 17c-5-4-5-9-2-12 5 3 5 8 2 12z" />
    </g>
  </svg>
);

/* ---------------- hand marks ---------------- */

/** Wavy underline drawn under a word. Place inside a relatively positioned inline element. */
export const Squiggle = ({ className }: { className?: string }) => (
  <svg
    viewBox="0 0 200 14"
    preserveAspectRatio="none"
    aria-hidden="true"
    className={cn("pointer-events-none absolute -bottom-2 left-0 h-[0.28em] w-full text-madder", className)}
  >
    <path
      d="M3 9C28 3 46 12 70 7s46-5 68 1 40-2 59-3"
      pathLength={1}
      className="draw-on"
      fill="none"
      stroke="currentColor"
      strokeWidth="3.2"
      strokeLinecap="round"
    />
  </svg>
);

export const HandArrow = ({ className, ...rest }: DoodleProps) => (
  <svg viewBox="0 0 90 60" aria-hidden="true" className={className} {...rest}>
    <g {...line} strokeWidth={2.2}>
      <path d="M4 6c10 26 34 40 72 40" vectorEffect="non-scaling-stroke" />
      <path d="M66 36l11 10-12 8" vectorEffect="non-scaling-stroke" />
    </g>
  </svg>
);

export const HandTick = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 28 28" aria-hidden="true" className={className}>
    <g {...line} strokeWidth={2.2}>
      <path d="M4 4.5h19.5V24H4.5z" strokeDasharray="0" opacity="0.55" />
      <path d="M8 14.5l4.5 5L25 2" />
    </g>
  </svg>
);

/* ---------------- edges and bands ---------------- */

/** Crochet scallop edge. `color` is the section the scallops belong to; `side` says which way they hang. */
export const Scallop = ({
  color,
  side = "down",
  className,
}: {
  color: string;
  side?: "down" | "up";
  className?: string;
}) => (
  <div
    aria-hidden="true"
    className={cn("h-[14px] w-full", className)}
    style={{
      backgroundImage: `radial-gradient(circle 14px at 50% ${side === "down" ? "0" : "100%"}, ${color} 13.5px, transparent 14px)`,
      backgroundSize: "28px 14px",
      backgroundRepeat: "repeat-x",
      backgroundPosition: "center",
    }}
  />
);

export const MadhubaniBand = ({ className }: { className?: string }) => (
  <div aria-hidden="true" className={cn("madhubani-band w-full", className)} />
);

export const StitchLine = ({ className }: { className?: string }) => (
  <div aria-hidden="true" className={cn("stitch-x w-full text-madder/60", className)} />
);

/* ---------------- tape, tags, polaroids ---------------- */

export const Tape = ({
  className,
  tone = "rose",
  style,
}: {
  className?: string;
  tone?: "rose" | "turmeric" | "leaf";
  style?: CSSProperties;
}) => (
  <span
    aria-hidden="true"
    className={cn("tape", tone === "turmeric" && "tape-turmeric", tone === "leaf" && "tape-leaf", className)}
    style={style}
  />
);

export const PriceTag = ({
  children,
  className,
  rotate = -6,
  sway = false,
}: {
  children: ReactNode;
  className?: string;
  rotate?: number;
  sway?: boolean;
}) => (
  <span
    className={cn("price-tag rotate-[var(--r)]", sway && "sway", className)}
    style={{ ["--r" as string]: `${rotate}deg` } as CSSProperties}
  >
    {children}
  </span>
);

export const Polaroid = ({
  src,
  alt,
  caption,
  rotate = 0,
  className,
  imgClassName,
  tape = "rose",
  loading = "lazy",
}: {
  src: string;
  alt: string;
  caption?: ReactNode;
  rotate?: number;
  className?: string;
  imgClassName?: string;
  tape?: "rose" | "turmeric" | "leaf" | null;
  loading?: "lazy" | "eager";
}) => (
  <figure
    className={cn("polaroid relative rotate-[var(--r)] transition-transform duration-500 hover:rotate-0", className)}
    style={{ ["--r" as string]: `${rotate}deg` } as CSSProperties}
  >
    {tape && <Tape tone={tape} className="-top-3 left-1/2 -translate-x-1/2 -rotate-3" />}
    <img src={src} alt={alt} loading={loading} decoding="async" className={cn("aspect-square w-full object-cover", imgClassName)} />
    {caption && <figcaption className="hand px-1 pt-2 text-center text-[21px] text-ink">{caption}</figcaption>}
  </figure>
);
