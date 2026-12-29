import { z, defineCollection } from "astro:content";

const articlesCollection = defineCollection({
  type: "content",
  schema: z.object({
    title: z.string(),
    description: z.string(),
    image: z.string(),
    date: z.date(),
    draft: z.boolean(),
    featured: z.boolean(),
    template: z.enum(["Article", "ArticleV2"]).default("Article"),
    titleFontSize: z.string().default("2.5rem"),
    previewFontSize: z.string().default("1.18rem"),
    tags: z.array(z.string()).default([]),
    // Parts of the Writing page the post also belongs to, such as "carleton"
    sections: z.array(z.string()).default([]),
    // The post's sources, cited in the text as [@id] and numbered in the
    // order they're first cited. See src/lib/remarkReferences.mjs.
    references: z
      .array(
        z
          .object({
            // Letters, digits and - _ . : /, cited in the text as [@id]
            id: z
              .string()
              .regex(/^[\w.:/-]+$/)
              .refine((id) => !/--|\.\.\./.test(id), {
                message: 'An id can\'t contain "--" or "..."',
              }),
            authors: z.string().optional(),
            // "2024", "2025, August 1" or a YAML date
            date: z.union([z.string(), z.number(), z.date()]).optional(),
            title: z.string().optional(),
            url: z.string().url().optional(),
            // What follows the title, in markdown: "_Journal, 12_, 257–285"
            source: z.string().optional(),
            // The whole reference in markdown, when the fields don't fit it
            text: z.string().optional(),
          })
          .refine((r) => r.title || r.text, {
            message: "A reference needs a title or text",
          }),
      )
      .default([]),
  }),
});

const presentationCollection = defineCollection({
  type: "content",
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.date(),
    link: z.string(),
    featured: z.boolean(),
    location: z.string().optional(),
    /** The event's poster, square */
    poster: z.string().optional(),
    /** The event's logo, for a talk without a poster */
    logo: z.string().optional(),
    /** A photo of me giving the talk; it shows in place of the logo, with
     * the logo in its corner */
    photo: z.string().optional(),
    /** The event it was given at, by its file name in src/content/events */
    event: z.string().optional(),
    /** Who hosted it, such as "CCSS", for its logo on the card */
    host: z.string().optional(),
  }),
});

const projectsCollection = defineCollection({
  type: "content",
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.date(),
    link: z.string(),
  }),
});

const researchCollection = defineCollection({
  type: "content",
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.date(),
    link: z.string(),
    /** The event it was presented at, by its file name in src/content/events */
    event: z.string().optional(),
    kind: z.enum(["Preprint", "Publication", "Course paper"]),
    authors: z.array(z.string()),
    venue: z.string(),
    bibtex: z.string().optional(),
    // The full venue line under the authors, when there's more to say
    venueFull: z.string().optional(),
    /** A picture for the paper's card, such as its project's logo */
    photo: z.string().optional(),
    abstract: z.string().optional(),
    // Slides from presenting the work
    slides: z.string().optional(),
    // The poster from presenting the work
    poster: z.string().optional(),
    // What the title link points at, when it isn't the paper or project page
    linkLabel: z.string().optional(),
    // Any other links, such as the code or a course's project page
    links: z
      .array(z.object({ label: z.string(), href: z.string() }))
      .optional(),
    // The slug of later work this grew into, e.g. a course project that
    // became a paper. Both entries then point at each other.
    ledTo: z.string().optional(),
  }),
});

const engineeringProjectsCollection = defineCollection({
  type: "content",
  schema: z.object({
    title: z.string(),
    company: z.enum(["GitLab", "Shopify", "Jobber"]),
    description: z.string(),
    date: z.date(),
    order: z.number().default(0),
    externalHref: z.string().optional(),
    /** A picture of the product, from the company's own pages */
    photo: z.string().optional(),
  }),
});

const tripsCollection = defineCollection({
  type: "content",
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.date(),
    country: z.string(),
    image: z.string(),
    /** The last day, for a trip longer than a day or two */
    endDate: z.date().optional(),
    /** My own photos from the trip, best first. A trip with some shows on
     * the Activity page and gets its own page. */
    photos: z.array(z.string()).default([]),
    tags: z.array(z.string()).default([]),
    locations: z.array(
      z.object({
        name: z.string(),
        lat: z.number(),
        lng: z.number(),
      }),
    ),
  }),
});

// A job I started, as an entry on the Activity page with its own short page
const jobsCollection = defineCollection({
  type: "content",
  schema: z.object({
    company: z.string(),
    date: z.date(),
    href: z.string(),
    /** The teams I was on there, in order, each its own entry on About */
    teams: z.array(z.string()).optional(),
    role: z.string().optional(),
    /** In place of "Joined <company>", such as for a return */
    title: z.string().optional(),
    /** One line for the Activity page's list and the About page */
    desc: z.string(),
    /** How long I was there, as the About page shows it */
    period: z.string(),
  }),
});

// An event I took part in, with its own page. Talks name it in `event`, and
// show on the Activity page together as one entry for it.
const eventsCollection = defineCollection({
  type: "content",
  schema: z.object({
    name: z.string(),
    date: z.date(),
    endDate: z.date().optional(),
    location: z.string().optional(),
    href: z.string().optional(),
    /** Who ran it, such as "CCSS", for its logo on the card */
    host: z.string().optional(),
    /** Photos from the event, best first */
    photos: z.array(z.string()).default([]),
  }),
});

export const collections = {
  events: eventsCollection,
  jobs: jobsCollection,
  articles: articlesCollection,
  presentations: presentationCollection,
  projects: projectsCollection,
  research: researchCollection,
  engineeringProjects: engineeringProjectsCollection,
  trips: tripsCollection,
};
