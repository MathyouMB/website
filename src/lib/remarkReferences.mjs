// Numbered references for blog posts. A post lists its sources once, in its
// frontmatter, and cites them in the text by id:
//
//   references:
//     - id: sweller-1988
//       authors: Sweller, J.
//       date: 1988
//       title: "Cognitive Load During Problem Solving: Effects on Learning"
//       url: https://doi.org/10.1207/s15516709cog1202_4
//       source: "_Cognitive Science, 12_, 257–285"
//
//   ...describes how working memory has limited capacity [@sweller-1988].
//
// Each citation becomes a linked [1], [2]… numbered by where the source is
// first cited, and the list is written out under the post's "References" (or
// "Sources") heading, or under a new "References" heading at the end of the
// post if it has neither. Cite several sources at once with [@a; @b], and
// write \[@a] for the literal text.
//
// Ids are letters, digits and - _ . : / (no "--" or "...", which SmartyPants
// turns into dashes and ellipses before this runs). A reference can be written
// out whole as markdown, in `text`, when the fields above don't fit it. A
// citation of an id that isn't listed fails the build, so a typo can't slip
// through; a listed source that's never cited is still listed, after the
// cited ones, with a warning.

import { fileURLToPath } from "node:url";
import remarkSmartypants from "remark-smartypants";

/** Anything written as a citation, [@…], checked id by id below */
const CITE = /\[@([^\]\n]*)\]/g;
const ID = /^[\w.:/-]+$/;
const LIST_HEADING = /^(references|sources)\s*:?$/i;
/** Characters markdown lets you escape with a backslash */
const PUNCTUATION = /[!-/:-@[-`{-~]/;

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** Curly quotes in the list, as SmartyPants gives the rest of the post */
const smarten = remarkSmartypants();

/** For the anchor: a reference's id as it can sit in a URL */
const slug = (id) =>
  id
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** A YAML date such as 2024-05-01 arrives as a Date; write it as APA does */
const when = (date) =>
  date instanceof Date
    ? `${date.getUTCFullYear()}, ${MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}`
    : String(date);

/** Ends a piece of the reference with a full stop, unless it has one */
const stop = (text) =>
  /[.?!]["”’)_*]*$/.test(text.trim()) ? text : text + ".";

/** One line of inline markdown: a leading "1984." or "- " would otherwise
 * start a list, "# " a heading and "> " a quote */
const inline = (md) =>
  String(md)
    .replace(/\s*\n\s*/g, " ")
    .trim()
    .replace(/^(\d+)([.)])(?=\s|$)/, "$1\\$2")
    .replace(/^([-+*>]|#{1,6})(?=\s|$)/, "\\$1");

/** The reference as markdown, in the order APA puts it */
const toMarkdown = (ref) => {
  if (ref.text) return inline(ref.text);
  const name = String(ref.title);
  // The full stop goes after the link, unless the title ends in its own
  const linked = ref.url ? `[${name}](<${ref.url}>)` : name;
  const title = stop(name) === name ? linked : linked + ".";
  const parts = [];
  if (ref.authors != null) {
    parts.push(stop(String(ref.authors)));
    if (ref.date != null) parts.push(`(${when(ref.date)}).`);
    parts.push(title);
  } else {
    parts.push(title);
    if (ref.date != null) parts.push(`(${when(ref.date)}).`);
  }
  if (ref.source) parts.push(stop(String(ref.source)));
  return inline(parts.join(" "));
};

/** Parsed markdown points into the reference, not the post, so it can't
 * keep its place in the file (the post review overlay reads it) */
const unplace = (node) => {
  delete node.position;
  node.children?.forEach(unplace);
  return node;
};

/** The plain text of a node, for a heading's words */
const textOf = (node) =>
  node.value ?? (node.children ?? []).map(textOf).join("");

/**
 * Where each character of a text node's value came from in the markdown, so
 * the pieces around a citation keep their place for the post review overlay,
 * and so a citation written as \[@id] can be told from [@id]. Null when the
 * text and its markdown don't line up one for one (entities, or SmartyPants
 * dashes and ellipses), in which case neither is attempted.
 */
const align = (value, source) => {
  const at = [];
  const escaped = new Set();
  let j = 0;
  for (let i = 0; i < value.length; i++, j++) {
    if (
      source[j] === "\\" &&
      PUNCTUATION.test(source[j + 1] ?? "") &&
      value[i] === source[j + 1]
    ) {
      escaped.add(i);
      j++;
    }
    if (j >= source.length) return null;
    at.push(j);
  }
  at.push(j);
  return j === source.length ? { at, escaped } : null;
};

/** Line and column of an offset into the markdown */
const pointer = (doc) => {
  const starts = [0];
  for (let i = 0; i < doc.length; i++) if (doc[i] === "\n") starts.push(i + 1);
  return (offset) => {
    let lo = 0;
    let hi = starts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (starts[mid] <= offset) lo = mid;
      else hi = mid - 1;
    }
    return { line: lo + 1, column: offset - starts[lo] + 1, offset };
  };
};

export default function remarkReferences() {
  const processor = this;

  return (tree, file) => {
    const where =
      file.path instanceof URL ? fileURLToPath(file.path) : file.path;
    const fail = (message) => {
      throw new Error(`${where}: ${message}`);
    };
    const doc = String(file.value ?? "");
    const point = pointer(doc);

    /** The citations in a text node, with what's needed to split it */
    const citations = (node) => {
      const found = [...node.value.matchAll(CITE)];
      if (!found.length) return null;
      const start = node.position?.start?.offset;
      const end = node.position?.end?.offset;
      const map =
        typeof start === "number" && typeof end === "number"
          ? align(node.value, doc.slice(start, end))
          : null;
      const cites = found
        .filter((m) => !map?.escaped.has(m.index))
        .map((m) => {
          const ids = ("@" + m[1]).split(/\s*[;,]\s*/).map((part) => {
            const id = part.trim().replace(/^@/, "");
            if (!part.trim().startsWith("@") || !ID.test(id))
              fail(
                `${m[0]} isn't a citation: write [@id] or [@a; @b], with ids made of letters, digits and - _ . : /` +
                  " (or \\[@ for the literal text)",
              );
            return id;
          });
          return { index: m.index, length: m[0].length, text: m[0], ids };
        });
      return cites.length ? { cites, start, map } : null;
    };

    const refs = file.data.astro?.frontmatter?.references;
    if (!Array.isArray(refs) || refs.length === 0) {
      // A citation with nothing to cite is a mistake
      walkText(tree, (node) => {
        const found = citations(node);
        if (found)
          fail(
            `${found.cites[0].text} cites a reference, but the post lists none under \`references:\``,
          );
      });
      return;
    }

    const byId = new Map();
    const anchors = new Map();
    for (const ref of refs) {
      if (!ref || ref.id == null) fail("every reference needs an `id`");
      const id = String(ref.id);
      if (!ID.test(id) || /--|\.\.\./.test(id))
        fail(
          `the reference id "${id}" can only use letters, digits and - _ . : /, without "--" or "..."`,
        );
      if (byId.has(id)) fail(`two references share the id "${id}"`);
      const anchor = slug(id);
      if (!anchor) fail(`the reference id "${id}" needs a letter or digit`);
      if (anchors.has(anchor))
        fail(
          `the reference ids "${anchors.get(anchor)}" and "${id}" are too alike to link to apart; rename one`,
        );
      if (!ref.text && !ref.title)
        fail(`reference "${id}" needs a \`title\` or \`text\``);
      anchors.set(anchor, id);
      byId.set(id, { ...ref, id, anchor });
    }

    // Number each source by its first citation
    const order = [];
    const number = new Map();
    const uses = new Map();
    const cite = (id) => {
      if (!byId.has(id))
        fail(
          `[@${id}] cites a reference that isn't listed under \`references:\`` +
            ` (listed: ${[...byId.keys()].join(", ")})`,
        );
      if (!number.has(id)) {
        order.push(id);
        number.set(id, order.length);
      }
      const use = (uses.get(id) ?? 0) + 1;
      uses.set(id, use);
      return { ref: byId.get(id), n: number.get(id), use };
    };

    // The tooltip on a citation: the reference's title, as plain text
    const tooltip = (ref) => {
      const tree = processor.parse(inline(ref.title ?? ref.text));
      smarten(tree);
      return textOf(tree).trim();
    };

    walkText(tree, (node, index, parent) => {
      const found = citations(node);
      if (!found) return;
      const { cites, start, map } = found;

      // The text either side keeps its place in the file, where it can
      const placed = (from, to) =>
        map
          ? {
              position: {
                start: point(start + map.at[from]),
                end: point(start + map.at[to]),
              },
            }
          : {};
      const text = (from, to) => ({
        type: "text",
        value: node.value.slice(from, to),
        ...placed(from, to),
      });

      const out = [];
      let last = 0;
      for (const c of cites) {
        if (c.index > last) out.push(text(last, c.index));
        const links = c.ids.map(cite);
        out.push({
          type: "citation",
          data: {
            hName: "span",
            hProperties: { className: ["cite"] },
            hChildren: [
              { type: "text", value: "[" },
              ...links.flatMap(({ ref, n, use }, i) => [
                ...(i ? [{ type: "text", value: ", " }] : []),
                {
                  type: "element",
                  tagName: "a",
                  properties: {
                    href: `#ref-${ref.anchor}`,
                    id: `cite-${ref.anchor}-${use}`,
                    title: tooltip(ref),
                  },
                  children: [{ type: "text", value: String(n) }],
                },
              ]),
              { type: "text", value: "]" },
            ],
          },
        });
        last = c.index + c.length;
      }
      if (last < node.value.length) out.push(text(last, node.value.length));
      parent.children.splice(index, 1, ...out);
      return index + out.length;
    });

    const uncited = [...byId.keys()].filter((id) => !number.has(id));
    if (uncited.length)
      console.warn(
        `[references] ${where}: listed but never cited: ${uncited.join(", ")}`,
      );

    const items = [...order, ...uncited].map((id) => {
      const ref = byId.get(id);
      const parsed = unplace(processor.parse(toMarkdown(ref)));
      smarten(parsed);
      // A paragraph's words, not the paragraph
      const words =
        parsed.children[0]?.type === "paragraph"
          ? parsed.children[0].children
          : parsed.children;
      const back = number.has(id)
        ? [
            { type: "text", value: " " },
            {
              type: "link",
              url: `#cite-${ref.anchor}-1`,
              data: {
                hProperties: {
                  className: ["references__back"],
                  ariaLabel: "Back to where it's cited",
                },
              },
              children: [{ type: "text", value: "↑" }],
            },
          ]
        : [];
      return {
        type: "listItem",
        spread: false,
        data: { hProperties: { id: `ref-${ref.anchor}` } },
        children: [{ type: "paragraph", children: [...words, ...back] }],
      };
    });

    const list = {
      type: "list",
      ordered: true,
      start: 1,
      spread: false,
      data: { hProperties: { className: ["references"] } },
      children: items,
    };

    // Under the post's own References or Sources heading, else a new one at
    // the end
    const heading = tree.children.findIndex(
      (n) => n.type === "heading" && LIST_HEADING.test(textOf(n).trim()),
    );
    // Made here, so they have no markdown of their own: an empty place where
    // they go keeps the post review overlay from giving them their
    // neighbours' (it would otherwise take them for code blocks)
    const here = (at) => ({ position: { start: at, end: at } });
    if (heading >= 0) {
      const at = tree.children[heading].position?.end;
      tree.children.splice(heading + 1, 0, { ...list, ...(at && here(at)) });
    } else {
      const at = point(doc.length);
      tree.children.push(
        {
          type: "heading",
          depth: 2,
          children: [{ type: "text", value: "References" }],
          ...here(at),
        },
        { ...list, ...here(at) },
      );
    }
  };
}

/** Visits every text node outside code and links, so [@id] there is left be */
function walkText(node, visit) {
  const kids = node.children;
  if (!kids) return;
  for (let i = 0; i < kids.length; ) {
    const child = kids[i];
    if (child.type === "text") {
      const next = visit(child, i, node);
      i = typeof next === "number" ? next : i + 1;
      continue;
    }
    if (child.type !== "link" && child.type !== "linkReference")
      walkText(child, visit);
    i++;
  }
}
