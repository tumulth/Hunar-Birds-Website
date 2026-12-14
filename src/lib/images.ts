/**
 * Phones get a 640px photo, larger screens the 1600px one.
 * Only the shop's own photos under /products and /paintings have a "-640.webp" copy
 * (made when the photos were converted); any other image is used as it is.
 */
const HAS_SMALL_COPY = /^\/(products|paintings)\/.+(?<!-640)\.webp$/;

export function responsiveImage(src: string, sizes: string) {
  if (!src || !HAS_SMALL_COPY.test(src)) return { src };
  const small = src.replace(/\.webp$/, "-640.webp");
  return {
    src,
    // srcset is split on spaces, so file names with spaces must be encoded.
    srcSet: `${encodeURI(small)} 640w, ${encodeURI(src)} 1600w`,
    sizes,
  };
}
