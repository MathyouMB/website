// What search engines are told about the site. Shared by the page head and
// astro.config.mjs (for the sitemap), so it is plain JavaScript.
import { readdirSync, readFileSync } from "node:fs";

export const SITE = "https://matthewmacraebovell.com";
export const NAME = "Matthew MacRae-Bovell";

// Pages that stay published at their URLs, for trying things out, but are
// kept out of search results and the sitemap
const hiddenPaths = ["/test/", "/blogv1/"];

/** The path with the trailing slash GitHub Pages redirects to */
export const withSlash = (path) =>
  path.endsWith("/") || /\.[a-z0-9]+$/i.test(path) ? path : `${path}/`;

export const isHidden = (path) =>
  hiddenPaths.some((h) => withSlash(path).startsWith(h));

/** Slugs of draft posts, which stay published at unlisted URLs */
export const draftSlugs = () => {
  const dir = new URL("../content/articles/", import.meta.url);
  return readdirSync(dir, { recursive: true })
    .filter((f) => f.endsWith(".md") || f.endsWith(".mdx"))
    .map((f) => readFileSync(new URL(f, dir), "utf8"))
    .filter((md) => /^draft:\s*true\s*$/m.test(md))
    .map((md) => md.match(/^slug:\s*["']?([^"'\n]+)["']?\s*$/m)?.[1])
    .filter(Boolean);
};

export const person = {
  "@type": "Person",
  "@id": `${SITE}/#person`,
  name: NAME,
  url: `${SITE}/`,
  image: `${SITE}/images/me2.jpeg`,
  jobTitle: "Member of Technical Staff",
  worksFor: {
    "@type": "Organization",
    name: "Cohere",
    url: "https://cohere.com",
  },
  affiliation: {
    "@type": "CollegeOrUniversity",
    name: "Carleton University",
    url: "https://carleton.ca",
  },
  homeLocation: { "@type": "Place", name: "Ottawa, Canada" },
  sameAs: [
    "https://github.com/MathyouMB",
    "https://www.linkedin.com/in/matthewmacraebovell/",
    "https://orcid.org/0009-0003-2109-5635",
  ],
};
