import { Check, X } from "lucide-react";
import type { ReactNode } from "react";
import { PHOTO_RULES } from "@/content/schema";
import { PageHeader, Section } from "../ui";

function Do({ children }: { children: ReactNode }) {
  return (
    <li className="flex gap-2">
      <Check className="mt-0.5 h-4 w-4 shrink-0 text-ok" aria-label="Do" />
      <span>{children}</span>
    </li>
  );
}
function Dont({ children }: { children: ReactNode }) {
  return (
    <li className="flex gap-2">
      <X className="mt-0.5 h-4 w-4 shrink-0 text-bad" aria-label="Avoid" />
      <span>{children}</span>
    </li>
  );
}
const Code = ({ children }: { children: ReactNode }) => (
  <code className="break-all rounded bg-paper px-1.5 py-0.5 font-mono text-[13px]">{children}</code>
);

const SIZE_ROWS = [
  {
    what: "Crochet piece photos",
    shape: "4:5, taller than wide",
    upload: `At least ${PHOTO_RULES.product.minShortSide} px wide. Best: 1600 × 2000 px or bigger (any phone photo is).`,
    saved: `${PHOTO_RULES.product.width} × ${PHOTO_RULES.product.height} px, WebP`,
    weight: `${PHOTO_RULES.product.maxKb} KB or less`,
  },
  {
    what: "Paintings",
    shape: "The painting's own shape (not cropped)",
    upload: `At least ${PHOTO_RULES.art.minShortSide} px on the short side. Best: 3000 px or more on the long side.`,
    saved: `${PHOTO_RULES.art.longSide} px on the long side, WebP`,
    weight: `${PHOTO_RULES.art.maxKb} KB or less`,
  },
  {
    what: "Journal covers",
    shape: "16:9, wide",
    upload: "At least 1422 × 800 px. Best: 1920 × 1080 px or bigger.",
    saved: `${PHOTO_RULES.journal.width} × ${PHOTO_RULES.journal.height} px, WebP`,
    weight: `${PHOTO_RULES.journal.maxKb} KB or less`,
  },
];

const NAME_ROWS = [
  {
    where: "Wearables",
    pattern: "/images/products/wearables/{piece-name}-crochet-{colour}-{angle}.webp",
    example: "/images/products/wearables/ocean-bloom-crochet-top-ocean-blue-front.webp",
  },
  {
    where: "Accessories",
    pattern: "/images/products/accessories/{piece-name}-crochet-{colour}-{angle}.webp",
    example: "/images/products/accessories/lavender-edge-bandana-crochet-lavender-worn.webp",
  },
  {
    where: "Home Decor",
    pattern: "/images/products/home/{piece-name}-crochet-{colour}-{angle}.webp",
    example: "/images/products/home/mauve-mosaic-blanket-crochet-mauve-flat-lay.webp",
  },
  {
    where: "Paintings",
    pattern: "/images/art/{painting-title}-painting.webp",
    example: "/images/art/madhubani-peacock-painting.webp",
  },
  {
    where: "Journal covers",
    pattern: "/images/journal/{post-title}-cover.webp",
    example: "/images/journal/how-to-wash-a-crochet-top-cover.webp",
  },
];

export function PhotoGuidePage() {
  return (
    <div className="max-w-4xl">
      <PageHeader
        title="Photo guide"
        intro="What to upload, at what size, and how photos are named and described so they look sharp, load fast and get found on Google."
      />

      <div className="space-y-6">
        <Section title="The short version">
          <ol className="list-decimal space-y-2 pl-5 text-[15px] leading-relaxed">
            <li>Upload the <strong>original photo from your phone or camera</strong>: JPEG, PNG, WebP or iPhone HEIC.</li>
            <li>The admin <strong>crops, resizes and converts it to WebP</strong> for you. You do not need any other app.</li>
            <li>It also <strong>names the file for Google</strong> from the piece's name, colour and angle. You only pick the colour and angle.</li>
            <li>You <strong>describe each photo in one sentence</strong> (the alt text). This is required.</li>
          </ol>
        </Section>

        <Section title="Sizes" intro="Bigger is fine; the admin shrinks it. Smaller than the minimum is refused, because it would look blurry.">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-[14px]">
              <thead>
                <tr className="border-b border-line text-[13px] text-soft">
                  <th className="py-2 pr-3 font-semibold">Photo</th>
                  <th className="py-2 pr-3 font-semibold">Shape</th>
                  <th className="py-2 pr-3 font-semibold">Upload</th>
                  <th className="py-2 pr-3 font-semibold">Saved as</th>
                  <th className="py-2 font-semibold">File weight</th>
                </tr>
              </thead>
              <tbody>
                {SIZE_ROWS.map((row) => (
                  <tr key={row.what} className="border-b border-line align-top last:border-0">
                    <td className="py-3 pr-3 font-semibold">{row.what}</td>
                    <td className="py-3 pr-3">{row.shape}</td>
                    <td className="py-3 pr-3">{row.upload}</td>
                    <td className="py-3 pr-3">{row.saved}</td>
                    <td className="py-3">{row.weight}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-[14px] text-soft">
            Why 4:5 for pieces? Every photo in the shop grid has the same shape, so rows line up neatly, and a tall frame suits
            tops, dresses and hanging pieces. Shoot vertically and leave a little space around the piece, because the edges are
            trimmed to fit. If the crop cuts something off, use the <em>Keep top / middle / bottom</em> buttons under the photo.
          </p>
        </Section>

        <Section title="File types">
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <h3 className="text-[17px]">Upload</h3>
              <ul className="mt-2 space-y-2 text-[15px]">
                <Do><strong>JPEG</strong> (.jpg): what most phones and cameras make. Best choice.</Do>
                <Do><strong>PNG</strong>: fine, but heavy. Transparent backgrounds turn white.</Do>
                <Do><strong>WebP</strong>: fine.</Do>
                <Do>
                  <strong>HEIC</strong> (iPhone): works in Safari. Chrome and Edge on Windows cannot open it. To avoid it, on the
                  iPhone go to Settings › Camera › Formats › <em>Most Compatible</em>.
                </Do>
              </ul>
            </div>
            <div>
              <h3 className="text-[17px]">Avoid</h3>
              <ul className="mt-2 space-y-2 text-[15px]">
                <Dont>Photos saved from WhatsApp or Instagram: they are shrunk and blurry. Use the original.</Dont>
                <Dont>Screenshots of photos.</Dont>
                <Dont>Photos with text, prices, logos or watermarks on them. Google and shoppers prefer clean product photos.</Dont>
                <Dont>Heavy filters that change the yarn's real colour. Customers order by colour.</Dont>
              </ul>
            </div>
          </div>
          <p className="text-[14px] text-soft">
            Everything is saved as <strong>WebP</strong>: about a third lighter than JPEG at the same quality, so pages load faster
            on phones (Google ranks faster pages higher), and every current browser shows it. A few older Safari versions cannot
            make WebP; there the admin saves a JPEG instead, which works just as well.
          </p>
        </Section>

        <Section
          title="File names (for Google)"
          intro="Google reads a photo's file name to understand what it shows. The admin builds the name for you in this pattern."
        >
          <ul className="space-y-4">
            {NAME_ROWS.map((row) => (
              <li key={row.where} className="rounded-xl border border-line bg-white p-4">
                <p className="text-[15px] font-semibold">{row.where}</p>
                <p className="mt-1.5 text-[13px] text-soft">Pattern</p>
                <Code>{row.pattern}</Code>
                <p className="mt-2 text-[13px] text-soft">Example</p>
                <Code>{row.example}</Code>
              </li>
            ))}
          </ul>
          <div className="grid gap-5 md:grid-cols-2">
            <ul className="space-y-2 text-[15px]">
              <Do>Lowercase words joined with hyphens.</Do>
              <Do>What it is, then the word <em>crochet</em>, the colour, then the angle (front, back, detail, worn, flat-lay…).</Do>
              <Do>The category is the folder, so a piece's photos stay together.</Do>
              <Do>A second photo with the same name gets <Code>-2</Code> at the end.</Do>
            </ul>
            <ul className="space-y-2 text-[15px]">
              <Dont>Camera names like <Code>IMG_4032.jpg</Code> or <Code>final-final.png</Code>.</Dont>
              <Dont>Spaces, capitals or underscores.</Dont>
              <Dont>Stuffing words: <Code>crochet-top-best-crochet-top-cheap-crochet.webp</Code>.</Dont>
            </ul>
          </div>
          <p className="text-[14px] text-soft">
            Name the piece well, because its name feeds the web address and every photo name. Good: <em>Ocean Bloom Crochet Top</em>.
            Weak: <em>Top 3</em>. Photos added before the admin existed keep their old names; that is fine.
          </p>
        </Section>

        <Section
          title="Describing photos (alt text)"
          intro="One sentence that says what the photo shows. Screen readers read it aloud to blind shoppers, and Google uses it for image search."
        >
          <div className="grid gap-5 md:grid-cols-2">
            <ul className="space-y-2 text-[15px]">
              <Do>Say what is in the photo, as you would to a friend on the phone.</Do>
              <Do>Include the piece's name or type, the colour, and the stitch or detail you can see.</Do>
              <Do>About 8 to 20 words (40 to 125 characters). The counter turns green.</Do>
              <Do>Make each photo's description different: front, back, close-up, worn.</Do>
            </ul>
            <ul className="space-y-2 text-[15px]">
              <Dont>Starting with "Image of" or "Photo of": it is already known to be a photo.</Dont>
              <Dont>Lists of keywords.</Dont>
              <Dont>Prices or offers.</Dont>
              <Dont>Copying the same sentence onto every photo.</Dont>
            </ul>
          </div>
          <div className="space-y-3">
            {[
              {
                where: "Wearables",
                good: "Ocean blue crochet top with floral stitches, worn with white linen trousers",
                bad: "crochet top blue crochet top handmade top buy online",
              },
              {
                where: "Accessories",
                good: "Lavender crochet bandana tied over loose curls, seen from behind",
                bad: "Image of bandana",
              },
              {
                where: "Home Decor",
                good: "Mauve mosaic crochet blanket folded over the arm of a cane chair",
                bad: "IMG_4032",
              },
              {
                where: "Paintings",
                good: "Madhubani-style peacock painting in red and ochre with fine double-line borders",
                bad: "Painting",
              },
            ].map((example) => (
              <div key={example.where} className="rounded-xl border border-line bg-white p-4 text-[14px]">
                <p className="font-semibold">{example.where}</p>
                <p className="mt-1.5 flex gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-ok" aria-label="Good" /> {example.good}
                </p>
                <p className="mt-1 flex gap-2 text-soft">
                  <X className="mt-0.5 h-4 w-4 shrink-0 text-bad" aria-label="Weak" /> {example.bad}
                </p>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Which photo goes first" intro="Up to 8 photos per piece. Use the arrows to reorder.">
          <ol className="list-decimal space-y-2 pl-5 text-[15px] leading-relaxed">
            <li>
              <strong>Main photo:</strong> the whole piece from the front, on a plain light background. It is the photo in the shop
              grid, on Google and when the link is shared on WhatsApp.
            </li>
            <li>
              <strong>Hover photo:</strong> the piece worn or styled in a room. Shoppers see it when they rest the pointer on the
              piece.
            </li>
            <li><strong>Close-up</strong> of the stitches, so people can see the handwork.</li>
            <li><strong>Back or side.</strong></li>
            <li><strong>Size in use:</strong> on a person, a baby, a bed or a table, so people can judge the size.</li>
            <li><strong>Packaging,</strong> if it makes a nice gift.</li>
          </ol>
        </Section>

        <Section title="Taking the photos">
          <ul className="space-y-2 text-[15px]">
            <Do>Daylight from a window, with no direct sun. Turn the flash off.</Do>
            <Do>The same plain background for every piece (off-white sheet, linen, light wood), so the shop looks calm and consistent.</Do>
            <Do>Hold the phone vertically, at the piece's height, not from above at an angle (except flat-lays).</Do>
            <Do>Fill most of the frame, but leave some space at the edges for the 4:5 crop.</Do>
            <Do>Check the colour on screen matches the yarn. Wipe the lens.</Do>
            <Dont>Busy backgrounds, mixed lighting (yellow bulb plus daylight), or strong shadows across the stitches.</Dont>
          </ul>
        </Section>

        <Section title="After you press Publish">
          <ul className="list-disc space-y-2 pl-5 text-[15px] leading-relaxed">
            <li>The photo and the details are saved together as one new version of the website.</li>
            <li>The live site rebuilds and shows the change in about <strong>1 to 2 minutes</strong>. Refresh the page after that.</li>
            <li>Google notices new photos over the following days or weeks. Nothing else is needed.</li>
            <li>Removing a photo or a piece also deletes the photos the admin uploaded for it, unless something else still uses them.</li>
          </ul>
        </Section>
      </div>
    </div>
  );
}
