import { getCollection } from "astro:content";
import type { Scene } from "../Home/cards";

/**
 * The parts of the Writing page. A post joins a section by naming it in its
 * `sections` front matter; the Blog has every post.
 */
export const sections = [
  {
    id: "blog",
    name: "Blog",
    href: "/blog",
    line: "Thoughts on software development, careers, and more.",
    scene: "review" as Scene,
    seed: 5.3,
  },
  {
    id: "carleton",
    name: "Carleton University",
    href: "/writing/carleton",
    line: "Guides for Carleton Computer Science students, from co-op to the honours project.",
    scene: "cap" as Scene,
    seed: 8.2,
  },
];

/** Published posts, newest first */
export async function posts() {
  return (await getCollection("articles"))
    .filter((a) => !a.data.draft)
    .sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

export const inSection = (id: string, post: { data: { sections: string[] } }) =>
  id === "blog" || post.data.sections.includes(id);

export const year = (d: Date) => d.getUTCFullYear();

/** Card art for posts that have their own; others get the Writing picture */
export const pictures: Record<string, Scene> = {
  "making-the-most-of-honours-project": "cap",
  "carleton-cs-coop-explained": "code",
  "beginners-guide-to-observability": "telemetry",
  "how-to-make-code-reviews-less-painful": "review",
};
