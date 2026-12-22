import { getCollection } from "astro:content";
import { load, newest, type Item } from "./data";
import { featured } from "../../data/featured";

/**
 * What the top of the home page shows: the featured items, the latest
 * article and the current job. The home page's activity feed leaves all of
 * them out (`exclude`), so nothing shows twice.
 */
export async function highlights() {
  const { all, writing, travel } = await load();
  const events: Item[] = (await getCollection("events")).map((e) => ({
    type: "Event",
    title: e.data.name,
    desc: e.data.location ?? "",
    date: e.data.date,
    href: `/events/${e.slug}/`,
    external: false,
    venue: e.data.location,
    photos: e.data.photos,
  }));
  const jobs: Item[] = (await getCollection("jobs"))
    .map((j) => ({
      type: "Work" as const,
      title: j.data.title ?? `Joined ${j.data.company}`,
      desc: j.data.desc,
      date: j.data.date,
      href: `/jobs/${j.slug}/`,
      external: false,
      venue: j.data.company,
    }))
    .sort((a, b) => b.date.getTime() - a.date.getTime());

  const pool = [...newest(all), ...travel, ...events, ...jobs];
  const items = featured.flatMap((key) => {
    const i = pool.find((x) => x.href === key || x.title === key);
    return i ? [i] : [];
  });
  const article = writing[0];
  // The newest job is the one the Now tile shows
  const now = jobs[0];
  return {
    items,
    article,
    exclude: [...items.map((i) => i.href), article.href, now?.href].filter(
      (h): h is string => Boolean(h),
    ),
  };
}
