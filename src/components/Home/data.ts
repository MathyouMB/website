import { getCollection } from "astro:content";

export type Item = {
  type:
    | "Research"
    | "Writing"
    | "Talk"
    | "Project"
    | "Work"
    | "Travel"
    | "Event";
  title: string;
  desc: string;
  date: Date;
  href: string;
  external: boolean;
  venue?: string;
  authors?: string[];
  /** An article's cover */
  image?: string;
  /** A talk's event poster */
  poster?: string;
  /** A talk's event logo, where it has no poster */
  logo?: string;
  /** The event a talk was given at, by its slug in src/content/events */
  event?: string;
  /** Who hosted it, such as "CCSS" */
  host?: string;
  /** A picture of an engineering project's product, or for a paper's card */
  photo?: string;
  /** A trip's own photos, best first */
  photos?: string[];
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

// Trips from 2026 on always show. Earlier ones are behind a flag: set
// HOME_TRIPS=true to show them on the home page and build their pages.
// Astro reads "true" as a boolean, hence String()
const allTrips =
  String(import.meta.env.HOME_TRIPS ?? process.env.HOME_TRIPS) === "true";
export const showTrip = (t: { data: { date: Date } }) =>
  allTrips || t.data.date.getUTCFullYear() >= 2026;

export async function load() {
  const [articles, talks, projects, research, work, trips] = await Promise.all([
    getCollection("articles"),
    getCollection("presentations"),
    getCollection("projects"),
    getCollection("research"),
    getCollection("engineeringProjects"),
    getCollection("trips"),
  ]);

  const writing: Item[] = articles
    .filter((a) => !a.data.draft)
    .map((a) => ({
      type: "Writing" as const,
      title: a.data.title,
      desc: a.data.description,
      date: a.data.date,
      href: `/blog/${a.slug}/`,
      external: false,
      image: a.data.image,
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
      photo: r.data.photo,
      event: r.data.event,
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
      poster: t.data.poster,
      logo: t.data.logo,
      photo: t.data.photo,
      event: t.data.event,
      host: t.data.host,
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
      href: w.data.externalHref ?? "/engineering/",
      external: Boolean(w.data.externalHref),
      venue: w.data.company,
      photo: w.data.photo,
    }))
    .sort(byDate);

  // Trips with my own photos, each with its page. They stay out of `all`, so
  // the home page's recent work doesn't fill up with holidays.
  const travel: Item[] = trips
    .filter((t) => showTrip(t) && t.data.photos.length)
    .map((t) => ({
      type: "Travel" as const,
      title: `${t.data.title} trip`,
      desc: t.data.description,
      date: t.data.date,
      href: `/trips/${t.slug}/`,
      external: false,
      venue: t.data.locations.map((l) => l.name).join(", "),
      photos: t.data.photos,
    }))
    .sort(byDate);

  return {
    travel,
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

/**
 * Newest first, keeping one of each title: a talk about a paper has the
 * paper's title, so only the newer one is kept, and the paper wins when both
 * are from the same month
 */
export const newest = (all: Item[]) => {
  const seen = new Map<string, Item>();
  for (const i of all) {
    const had = seen.get(i.title);
    if (!had) seen.set(i.title, i);
    else if (i.type === "Research" && month(i.date) === month(had.date))
      seen.set(i.title, i);
  }
  return [...seen.values()].sort((a, b) => b.date.getTime() - a.date.getTime());
};
