import { getCollection } from "astro:content";
import type { Scene } from "../Home/cards";
import { showBlog } from "../../lib/flags.mjs";

/**
 * The parts of the Writing page. A post joins a section by naming it in its
 * `sections` front matter; the Blog has every post, and shows only while
 * `showBlog` is on.
 */
const all = [
  {
    id: "blog",
    name: "Blog",
    href: "/blog/",
    line: "Thoughts on software development, careers, and more.",
    scene: "review" as Scene,
    seed: 5.3,
  },
  {
    id: "carleton",
    name: "Carleton University",
    href: "/writing/carleton/",
    line: "For students at Carleton: co-op, the honours project, and working while you study.",
    scene: "cap" as Scene,
    seed: 8.2,
  },
  {
    id: "winter-2025",
    name: "Winter 2025 Career Series",
    href: "/writing/winter-2025/",
    line: "A run of posts for students heading into the job hunt: resumes, internships, career fairs, and LeetCode.",
    scene: "code" as Scene,
    seed: 3.7,
  },
  {
    id: "first-dev-job",
    name: "Your First Dev Job",
    href: "/writing/first-dev-job/",
    line: "For new developers finding their feet: internships, code reviews, observability, and growing on a remote team.",
    scene: "review" as Scene,
    seed: 6.1,
  },
];
export const sections = showBlog ? all : all.filter((s) => s.id !== "blog");

/** Where a post with no group of its own belongs: the Blog, or while that's
    off, the whole Blog (/writing/) */
const home = showBlog
  ? all[0]
  : { ...all[0], name: "Blog", href: "/writing/" };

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

/** Where a post lives: its own section if it has one, else the Blog */
export const sectionOf = (ids: string[]) =>
  sections.find((s) => s.id !== "blog" && ids.includes(s.id)) ?? home;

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
