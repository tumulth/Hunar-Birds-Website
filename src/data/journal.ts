import journalData from "@/content/journal.json";
export interface JournalPost {
  slug: string;
  title: string;
  excerpt: string;
  date: string;
  readTime: string;
  category: string;
  image: string;
  imageAlt?: string;
  sections: Array<{
    heading: string;
    body: string;
  }>;
}

/** Edited from /admin › Journal. */
export const journalPosts: JournalPost[] = journalData as JournalPost[];

export function getJournalPostBySlug(slug?: string) {
  return journalPosts.find((post) => post.slug === slug);
}
