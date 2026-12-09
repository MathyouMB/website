import { getCollection } from "astro:content";

export type Item = {
  type: "Research" | "Writing" | "Talk" | "Project" | "Work";
  title: string;
  desc: string;
  date: Date;
  href: string;
  external: boolean;
  venue?: string;
  authors?: string[];
  /** Full text, for comparing articles */
  body?: string;
};

const byDate = (a: Item, b: Item) => b.date.getTime() - a.date.getTime();

export const month = (d: Date) =>
  d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    timeZone: "UTC",
  });

export async function load() {
  const [articles, talks, projects, research, work] = await Promise.all([
    getCollection("articles"),
    getCollection("presentations"),
    getCollection("projects"),
    getCollection("research"),
    getCollection("engineeringProjects"),
  ]);

  const writing: Item[] = articles
    .filter((a) => !a.data.draft)
    .map((a) => ({
      type: "Writing" as const,
      title: a.data.title,
      desc: a.data.description,
      date: a.data.date,
      href: `/blog/${a.slug}`,
      external: false,
      body: a.body,
    }))
    .sort(byDate);
  const papers: Item[] = research
    .map((r) => ({
      type: "Research" as const,
      title: r.data.title,
      desc: r.data.description,
      date: r.data.date,
      href: r.data.link,
      external: true,
      venue: r.data.kind === "Preprint" ? "Preprint" : r.data.venue,
      authors: r.data.authors,
    }))
    .sort(byDate);
  const talkItems: Item[] = talks
    .map((t) => ({
      type: "Talk" as const,
      title: t.data.title,
      desc: t.data.description,
      date: t.data.date,
      href: t.data.link,
      external: true,
      venue: t.data.location,
    }))
    .sort(byDate);
  const projectItems: Item[] = projects
    .map((p) => ({
      type: "Project" as const,
      title: p.data.title,
      desc: p.data.description,
      date: p.data.date,
      href: p.data.link,
      external: true,
    }))
    .sort(byDate);
  const workItems: Item[] = work
    .map((w) => ({
      type: "Work" as const,
      title: w.data.title,
      desc: w.data.description,
      date: w.data.date,
      href: w.data.externalHref ?? "/software-engineer",
      external: Boolean(w.data.externalHref),
      venue: w.data.company,
    }))
    .sort(byDate);

  return {
    writing,
    papers,
    talks: talkItems,
    projects: projectItems,
    work: workItems,
    all: [
      ...writing,
      ...papers,
      ...talkItems,
      ...projectItems,
      ...workItems,
    ].sort(byDate),
  };
}

export const ext = (i: Item) =>
  i.external ? { target: "_blank", rel: "noopener noreferrer" } : {};

export const roles = [
  "Software Engineer",
  "Writer",
  "Speaker",
  "Researcher",
  "Community Builder",
  "Game Designer",
  "Adventurer",
];
