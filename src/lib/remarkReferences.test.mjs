// node --test src/lib/
import assert from "node:assert/strict";
import { test } from "node:test";
import { createMarkdownProcessor } from "@astrojs/markdown-remark";
import remarkReferences from "./remarkReferences.mjs";

// Astro's own pipeline, as the site builds a post
const md = await createMarkdownProcessor({ remarkPlugins: [remarkReferences] });
const render = async (body, references) =>
  (
    await md.render(body, {
      frontmatter: references ? { references } : {},
      fileURL: new URL("file:///post.md"),
    })
  ).code;

const sweller = {
  id: "sweller-1988",
  authors: "Sweller, J.",
  date: 1988,
  title: "Cognitive Load During Problem Solving",
  url: "https://doi.org/10.1207/s15516709cog1202_4",
  source: "_Cognitive Science, 12_, 257–285",
};
const west = { id: "west", title: "What to know?", url: "https://example.com" };

test("numbers sources by their first citation", async () => {
  const html = await render("A [@west]. B [@sweller-1988]. C [@west].", [
    sweller,
    west,
  ]);
  assert.match(html, /href="#ref-west" id="cite-west-1"[^>]*>1</);
  assert.match(
    html,
    /href="#ref-sweller-1988" id="cite-sweller-1988-1"[^>]*>2</,
  );
  assert.match(html, /id="cite-west-2"[^>]*>1</);
  // The list follows that order, each with a way back
  assert.ok(
    html.indexOf('id="ref-west"') < html.indexOf('id="ref-sweller-1988"'),
  );
  assert.match(html, /href="#cite-west-1"/);
});

test("writes a reference out in APA order", async () => {
  const html = await render("x [@sweller-1988]", [sweller]);
  assert.match(
    html,
    /Sweller, J\. \(1988\)\. <a href="https:\/\/doi\.org\/10\.1207\/s15516709cog1202_4">Cognitive Load During Problem Solving<\/a>\. <em>Cognitive Science, 12<\/em>, 257–285\./,
  );
});

test("leaves the full stop off a title that ends in its own", async () => {
  const html = await render("x [@west]", [west]);
  assert.match(html, /What to know\?<\/a> <a[^>]*references__back/);
});

test("cites several sources at once", async () => {
  const html = await render("x [@west; @sweller-1988]", [west, sweller]);
  assert.match(html, /\[<a[^>]*>1<\/a>, <a[^>]*>2<\/a>\]/);
});

test("goes under the post's own Sources heading", async () => {
  const html = await render("x [@west]\n\n### Sources:\n\nAfter.", [west]);
  assert.match(html, /Sources:<\/h3>\s*<ol class="references">/);
  assert.doesNotMatch(html, />References</);
});

test("adds a References heading at the end otherwise", async () => {
  const html = await render("x [@west]\n\n## More\n\nText.", [west]);
  assert.match(
    html,
    /Text\.<\/p>\s*<h2 id="references">References<\/h2>\s*<ol class="references">/,
  );
});

test("leaves citations in code and escaped ones alone", async () => {
  const html = await render("`[@west]` and \\[@west] and [@west]", [west]);
  assert.match(
    html,
    /<code>\[@west\]<\/code> and \[@west\] and <span class="cite">/,
  );
  assert.equal(html.match(/class="cite"/g).length, 1);
});

test("fails the build on an id that isn't listed", async () => {
  await assert.rejects(
    render("x [@nope]", [west]),
    /\[@nope\] cites a reference that isn't listed/,
  );
  await assert.rejects(render("x [@smith 2020]", [west]), /isn't a citation/);
  await assert.rejects(render("x [@west]"), /lists none/);
});

test("rejects ids that would link to the same place", async () => {
  await assert.rejects(
    render("x", [
      { id: "Smith2020", title: "A" },
      { id: "smith2020", title: "B" },
    ]),
    /too alike/,
  );
  await assert.rejects(render("x", [{ id: "a--b", title: "A" }]), /"--"/);
});

test("lists sources that are never cited, last", async () => {
  const html = await render("x [@west]", [sweller, west]);
  assert.ok(
    html.indexOf('id="ref-west"') < html.indexOf('id="ref-sweller-1988"'),
  );
});

test("a reference starting with a number stays one line", async () => {
  const html = await render("x [@orwell]", [
    { id: "orwell", text: "1984. A novel by _George Orwell_" },
  ]);
  assert.match(
    html,
    /<li id="ref-orwell">1984\. A novel by <em>George Orwell<\/em>/,
  );
});

test("quotes in the list are curled like the rest of the post", async () => {
  const html = await render("x [@q]", [
    { id: "q", title: '"Give me a break!" A review' },
  ]);
  assert.match(html, /“Give me a break!” A review/);
});

test("keeps the text around a citation in its place in the file", async () => {
  const { visit } = await import("unist-util-visit");
  const places = [];
  const md2 = await createMarkdownProcessor({
    remarkPlugins: [remarkReferences],
    rehypePlugins: [
      () => (tree) =>
        visit(tree, "text", (n) => {
          if (n.position)
            places.push([
              n.value,
              n.position.start.offset,
              n.position.end.offset,
            ]);
        }),
    ],
  });
  const body = "Intro.\n\nBefore \\* it [@west] and\nafter.";
  await md2.render(body, { frontmatter: { references: [west] } });
  for (const [value, s, e] of places)
    assert.equal(body.slice(s, e).replace("\\*", "*"), value);
  assert.ok(places.some(([v]) => v === "Before * it "));
  assert.ok(places.some(([v]) => v === " and\nafter."));
});
