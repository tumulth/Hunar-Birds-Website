import { Link, useLocation } from "react-router-dom";
import { CrochetFlower } from "@/components/craft";
import { useSeo } from "@/hooks/useSeo";
import { NOT_FOUND_SEO } from "@/seo/meta";

const suggestions = [
  { to: "/shop-crochet", label: "Handmade crochet", note: "Tops, accessories and home decor" },
  { to: "/art-gallery", label: "Original art", note: "Paintings and fine art prints" },
  { to: "/contact", label: "Ask the maker", note: "Looking for something special?" },
];

/** Shown for any address the site does not have. The build also serves it with a real 404 status. */
const NotFound = () => {
  const { pathname } = useLocation();
  useSeo({ ...NOT_FOUND_SEO, path: pathname });

  return (
    <div className="page-max page-x py-24 text-center md:py-32">
      <p className="hand text-[28px] text-madder">oh dear, a dropped stitch…</p>
      <h1 className="mx-auto mt-2 max-w-[16ch] text-[48px] leading-[1.05] md:text-[72px]">
        This page has <em>unravelled</em>
      </h1>
      <p className="mx-auto mt-5 max-w-md text-[17px]">
        The link may be old, or the piece may have found its home. Here is where to look instead.
      </p>

      <ul className="mx-auto mt-12 grid max-w-3xl gap-4 text-left sm:grid-cols-3">
        {suggestions.map((item) => (
          <li key={item.to}>
            <Link
              to={item.to}
              className="block h-full rounded-[18px] border-[1.5px] border-dashed border-ink/40 bg-paper-light p-5 transition-colors hover:border-solid hover:border-ink"
            >
              <CrochetFlower className="h-5 w-5 text-madder" />
              <span className="mt-3 block text-[18px] font-semibold">{item.label}</span>
              <span className="mt-1 block text-[15px] text-ink/75">{item.note}</span>
            </Link>
          </li>
        ))}
      </ul>

      <Link to="/" className="btn-stitch mt-12">
        Back to the homepage
      </Link>
    </div>
  );
};

export default NotFound;
