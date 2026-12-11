import { z, defineCollection } from "astro:content";
import { scenes } from "../components/Home/cards";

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
    kind: z.enum(["Preprint", "Publication", "Project"]),
    authors: z.array(z.string()),
    venue: z.string(),
    bibtex: z.string().optional(),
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

// A series on the Writing page: posts read together, with its own page at
// /writing/<file name> and its own style of art. `art` is the series' key
// art, on its Writing card; each post may bring its own art in the same
// style, and one without falls back to a numbered card.
const sceneArt = z.object({
  // A drawn scene from the home page's cards, and where its field starts
  scene: z.enum(scenes),
  seed: z.number().default(1),
});
const illustrationArt = z.object({
  // A square picture, shown as a circle on a sky matched to its edges
  img: z.string(),
  sky: z.string(),
});
const numberedArt = z.object({
  // A word or number set large, for a series without pictures yet
  mark: z.string().optional(),
});
const seriesOf = <S extends string, A extends z.ZodTypeAny>(style: S, art: A) =>
  z.object({
    style: z.literal(style),
    name: z.string(),
    // One line on its Writing card
    line: z.string(),
    // The page's heading, then the part of it in blue
    heading: z.tuple([z.string(), z.string()]),
    intro: z.string(),
    // The heading over its posts
    postsHeading: z.string().default("Posts"),
    // Where it sits among the series on Writing
    order: z.number().default(0),
    // Words every post's title starts with, which the page already says
    titlePrefix: z.string().optional(),
    art,
    // The posts, in the order the series shows them
    posts: z.array(z.object({ slug: z.string(), art: art.optional() })),
  });

const seriesCollection = defineCollection({
  type: "data",
  schema: z.discriminatedUnion("style", [
    seriesOf("scene", sceneArt),
    seriesOf("illustration", illustrationArt),
    seriesOf("numbered", numberedArt),
  ]),
});

export const collections = {
  articles: articlesCollection,
  presentations: presentationCollection,
  projects: projectsCollection,
  research: researchCollection,
  engineeringProjects: engineeringProjectsCollection,
  trips: tripsCollection,
  series: seriesCollection,
};
