import { getCollection, type CollectionEntry } from "astro:content";

/**
 * The Writing page's series, from src/content/series: a series is a file
 * there naming its posts, its style of art, and the words on its page. The
 * Blog has every post.
 */
export type Series = CollectionEntry<"series">;
export type Style = Series["data"]["style"];

/** A post in a series, with its own art if the series drew it one */
export type Part = {
  post: CollectionEntry<"articles">;
  art?: Series["data"]["art"];
  /** Its place in the series, from 1 */
  n: number;
};

/** The Blog, which holds every post */
export const blog = {
  name: "Blog",
  href: "/blog",
  line: "Thoughts on software development, careers, and more.",
  style: "scene" as const,
  art: { scene: "review" as const, seed: 5.3 },
};

/** Published posts, newest first */
export async function posts() {
  return (await getCollection("articles"))
    .filter((a) => !a.data.draft)
    .sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

/** Every series, in the order Writing shows them */
export async function allSeries() {
  return (await getCollection("series")).sort(
    (a, b) => a.data.order - b.data.order || a.id.localeCompare(b.id),
  );
}

export const hrefOf = (s: Series) => `/writing/${s.id}`;

/** A series' published posts, in its order */
export async function partsOf(s: Series): Promise<Part[]> {
  const known = new Set<string>(
    (await getCollection("articles")).map((p) => p.slug),
  );
  const missing = s.data.posts.find((e) => !known.has(e.slug));
  if (missing)
    throw new Error(`Series "${s.id}" lists "${missing.slug}", no such post`);
  // Drafts stay out until they're published
  const bySlug = new Map<string, Part["post"]>(
    (await posts()).map((p) => [p.slug, p]),
  );
  return s.data.posts
    .flatMap((e) => {
      const post = bySlug.get(e.slug);
      return post ? [{ post, art: e.art }] : [];
    })
    .map((p, i) => ({ ...p, n: i + 1 }));
}

/** Where a post lives: its first series, else the Blog */
export async function homeOf(slug: string) {
  const s = (await allSeries()).find((s) =>
    s.data.posts.some((p) => p.slug === slug),
  );
  return s
    ? {
        name: s.data.name,
        href: hrefOf(s),
        slugs: s.data.posts.map((p) => p.slug),
      }
    : { name: blog.name, href: blog.href, slugs: [] as string[] };
}

export const year = (d: Date) => d.getUTCFullYear();

/** Minutes to read a post's markdown, leaving out code and markup */
export const readMinutes = (body: string) => {
  const words = body
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/<[^>]+>|!\[[^\]]*\]\([^)]*\)/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.round(words / 230));
};

/** "January 1, 2026" */
export const longDate = (d: Date) =>
  d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
