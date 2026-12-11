import rss from "@astrojs/rss";
import type { APIContext } from "astro";
import { getCollection } from "astro:content";

/** The blog as a feed, newest first, without drafts */
export async function GET(context: APIContext) {
  const posts = (await getCollection("articles"))
    .filter((a) => !a.data.draft)
    .sort((a, b) => b.data.date.getTime() - a.data.date.getTime());

  return rss({
    title: "Matthew MacRae-Bovell | Writing",
    description:
      "Writing on software development, careers, and studying computer science.",
    site: context.site!,
    items: posts.map((p) => ({
      title: p.data.title,
      description: p.data.description,
      pubDate: p.data.date,
      link: `/blog/${p.slug}/`,
      categories: p.data.tags,
    })),
    customData: "<language>en-ca</language>",
  });
}
