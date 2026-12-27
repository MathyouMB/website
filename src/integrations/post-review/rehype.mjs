// Marks where each piece of a rendered post came from in its markdown file,
// so the review overlay can find the words a suggestion changes. Dev only.
//
// Elements get data-rv-s / data-rv-e, the start and end of their markdown as
// offsets into the whole file (frontmatter included). Each run of text is
// wrapped in <span data-rv-t> with the same two attributes. The first element
// also carries data-rv-base (where the body starts) and data-rv-hash (a
// fingerprint of the file as rendered), so the overlay can tell when the page
// is older than the file.

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { fingerprint } from "./suggestions.mjs";

/** Only blog posts are reviewed */
const ARTICLES = /[\\/]src[\\/]content[\\/]articles[\\/][^]*\.mdx?$/;

// Text in these is left alone: it isn't prose, or wrapping it would break it
const SKIP = new Set(["pre", "script", "style", "svg", "math"]);

/**
 * @typedef {{type: string, tagName?: string, value?: string,
 *   properties?: Record<string, unknown>, children?: Node[],
 *   position?: {start: {offset?: number}, end: {offset?: number}}}} Node
 */

export function rehypeSourcePositions() {
  return (/** @type {Node} */ tree, /** @type {any} */ file) => {
    const path =
      file.path instanceof URL ? fileURLToPath(file.path) : file.path;
    if (typeof path !== "string" || !ARTICLES.test(path)) return;

    let full;
    try {
      full = readFileSync(path, "utf8");
    } catch {
      return;
    }
    // The renderer is handed the body without its frontmatter
    const body = String(file.value ?? "");
    let base = full.endsWith(body)
      ? full.length - body.length
      : full.indexOf(body);
    // The file changed under us; the overlay will ask for a reload
    const stale = base < 0;
    if (stale) base = 0;

    const span = (/** @type {Node} */ node) => ({
      s: base + /** @type {number} */ (node.position?.start.offset),
      e: base + /** @type {number} */ (node.position?.end.offset),
    });
    const placed = (/** @type {Node} */ node) =>
      typeof node.position?.start.offset === "number" &&
      typeof node.position?.end.offset === "number";

    const walk = (/** @type {Node} */ parent) => {
      const kids = parent.children ?? [];
      for (let i = 0; i < kids.length; i++) {
        const node = kids[i];
        if (node.type === "element") {
          if (placed(node)) {
            const { s, e } = span(node);
            node.properties = { ...node.properties, dataRvS: s, dataRvE: e };
          }
          if (!SKIP.has(/** @type {string} */ (node.tagName))) walk(node);
        } else if (
          node.type === "text" &&
          placed(node) &&
          /\S/.test(node.value ?? "")
        ) {
          const { s, e } = span(node);
          kids[i] = {
            type: "element",
            tagName: "span",
            properties: { dataRvT: "", dataRvS: s, dataRvE: e },
            children: [node],
          };
        }
      }
    };
    walk(tree);

    // Highlighted code blocks lose their place; take it from their neighbours
    const top = (tree.children ?? []).filter((n) => n.type === "element");
    top.forEach((node, i) => {
      if (node.properties?.dataRvS !== undefined) return;
      const before = top
        .slice(0, i)
        .reverse()
        .find((n) => n.properties?.dataRvE !== undefined);
      const after = top
        .slice(i + 1)
        .find((n) => n.properties?.dataRvS !== undefined);
      // The whole gap, less the blank lines either side
      let s = before ? Number(before.properties?.dataRvE) : base;
      let e = after ? Number(after.properties?.dataRvS) : full.length;
      while (s < e && /\s/.test(full[s])) s++;
      while (e > s && /\s/.test(full[e - 1])) e--;
      node.properties = { ...node.properties, dataRvS: s, dataRvE: e };
    });

    if (top[0]) {
      top[0].properties = {
        ...top[0].properties,
        dataRvBase: base,
        dataRvHash: stale ? "stale" : fingerprint(full),
      };
    }
  };
}
