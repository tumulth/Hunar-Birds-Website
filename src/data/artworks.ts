import artworksData from "@/content/artworks.json";
import { formatPrice } from "@/data/products";

export type ArtType = "landscape" | "portrait";

export interface Artwork {
  id: string;
  title: string;
  type: ArtType;
  image: string;
  originalPrice: number;
  printPrice: number;
  description: string;
  longDescription: string;
  medium: string;
  printSize: string;
  imageAlt?: string;
}

export const artTypeLabels: Record<ArtType, string> = {
  landscape: "Landscape",
  portrait: "Portrait",
};

export const artworks: Artwork[] = artworksData as Artwork[];

export function getArtworkById(id?: string) {
  return artworks.find((artwork) => artwork.id === id);
}

export function getRelatedArtworks(artwork: Artwork, limit = 3) {
  return artworks
    .filter((candidate) => candidate.id !== artwork.id)
    .sort((left, right) => {
      if (left.type !== right.type) {
        return Number(right.type === artwork.type) - Number(left.type === artwork.type);
      }

      return right.originalPrice - left.originalPrice;
    })
    .slice(0, limit);
}

export { formatPrice };
