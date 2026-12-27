// The review overlay. On a blog post page in `astro dev`, it shows the post's
// uncommitted edits as suggestions: added words underlined in green, removed
// words struck through in red, and a card in the right margin for each one
// with buttons to accept or reject it.

import { diffChars } from "diff";
import { fingerprint } from "./suggestions.mjs";
import "./review.css";

type Edit = {
  os: number;
  oe: number;
  ns: number;
  ne: number;
  old: string;
  new: string;
  block: boolean;
};
type Suggestion = { id: number; edits: Edit[] };
type Diff = {
  file: string;
  tracked: boolean;
  version: string;
  source: string;
  suggestions: Suggestion[];
};

/** A rendered piece of the post and the part of the file it came from */
type Placed = { el: HTMLElement; s: number; e: number; text: boolean };

const API = "/__post-review";
const SCROLL_KEY = "post-review:scroll";
const HIDDEN_KEY = "post-review:hidden";
const RELOADS_KEY = "post-review:reloads";
const CARD_WIDTH = 280;
// Elements a removed paragraph can sit beside
const BLOCKS = new Set([
  "P",
  "H1",
  "H2",
  "H3",
  "H4",
  "H5",
  "H6",
  "UL",
  "OL",
  "LI",
  "BLOCKQUOTE",
  "PRE",
  "TABLE",
  "HR",
  "DIV",
  "FIGURE",
  "DETAILS",
  "IFRAME",
]);
const GAP = 10;

const article = document.querySelector<HTMLElement>("[data-post-review]");
if (article) start(article);

function start(article: HTMLElement) {
  const file = article.dataset.postReview!;
  const body = article.querySelector<HTMLElement>("[data-post-body]")!;

  let diff: Diff | null = null;
  let placed: Placed[] = [];
  let anchors = new Map<number, HTMLElement[]>();
  let active: number | null = null;
  let busy = false;
  let hidden = sessionGet(HIDDEN_KEY) === "1";
  // Where the markdown body starts, after the frontmatter
  let base = 0;
  // Whether the post moves left for the cards, or they become a list
  let fit = { width: -1, squeeze: false, narrow: false };
  const read = body.parentElement!;

  // The overlay's own pieces, outside the article
  const gutter = el("div", "rv-gutter");
  const bar = el("div", "rv-bar");
  const toast = el("div", "rv-toast");
  document.body.append(gutter, bar, toast);

  const api = async (path: string, init?: RequestInit) => {
    const res = await fetch(`${API}/${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        "X-Post-Review": "1",
        ...init?.headers,
      },
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok)
      throw Object.assign(new Error(json.error ?? res.statusText), {
        status: res.status,
      });
    return json;
  };

  async function load() {
    try {
      diff = await api(`diff?file=${encodeURIComponent(file)}`);
    } catch (err) {
      showToast(`Review unavailable: ${(err as Error).message}`);
      return;
    }
    render();
  }

  function render() {
    clear();
    if (!diff) return;

    // The page must show the file as it is now, or offsets won't line up
    const first = body.querySelector<HTMLElement>("[data-rv-hash]");
    if (first && first.dataset.rvHash !== fingerprint(diff.source)) {
      renderBar();
      showToast("The post changed. Reloading…");
      reloadSoon(600);
      return;
    }

    placed = collect(diff.source, first);
    if (!hidden) decorate(diff);
    renderBar();
    renderCards();
    restoreScroll();
  }

  /* Reading the page */

  function collect(source: string, first: HTMLElement | null): Placed[] {
    const out: Placed[] = [];
    for (const node of body.querySelectorAll<HTMLElement>("[data-rv-s]")) {
      out.push({
        el: node,
        s: Number(node.dataset.rvS),
        e: Number(node.dataset.rvE),
        text: node.hasAttribute("data-rv-t"),
      });
    }
    // The header shows the frontmatter: the title and description as text,
    // the rest as the header as a whole
    base = Number(first?.dataset.rvBase ?? 0);
    const intro = article.querySelector<HTMLElement>(".post__intro");
    if (intro && base > 0) {
      out.push({ el: intro, s: 0, e: base, text: false });
      const fields: [string, string][] = [
        ["title", "h1"],
        ["description", ".post__lede"],
      ];
      for (const [key, selector] of fields) {
        const target = intro.querySelector<HTMLElement>(selector);
        const range = fieldRange(source, base, key);
        if (!target || !range) continue;
        // Give the element's text its own wrapper, like the body's text
        let wrap = target.querySelector<HTMLElement>(
          ":scope > [data-rv-field]",
        );
        if (!wrap) {
          wrap = el("span");
          wrap.dataset.rvField = key;
          wrap.append(...target.childNodes);
          target.append(wrap);
        }
        out.push({ el: wrap, s: range[0], e: range[1], text: true });
      }
      const art = article.querySelector<HTMLElement>(".post__art");
      const image = fieldRange(source, base, "image");
      if (art && image)
        out.push({ el: art, s: image[0], e: image[1], text: false });
    }
    return out;
  }

  /* Marking the changes in the text */

  type Op =
    | { kind: "ins"; at: number; to: number; id: number }
    | { kind: "del"; at: number; text: string; id: number };

  function decorate(d: Diff) {
    const ops = new Map<HTMLElement, Op[]>();
    const later: (() => void)[] = [];
    const add = (wrap: HTMLElement, op: Op) => {
      if (!ops.has(wrap)) ops.set(wrap, []);
      ops.get(wrap)!.push(op);
    };

    for (const sug of d.suggestions) {
      for (const edit of sug.edits) {
        planEdit(d.source, sug.id, edit, add, later);
      }
    }

    // Split each text from the end backwards, so earlier offsets stay true
    for (const [wrap, list] of ops) {
      const text = wrap.firstChild;
      if (!(text instanceof Text)) continue;
      list.sort((a, b) => b.at - a.at || (a.kind === "ins" ? -1 : 1));
      for (const op of list) {
        if (op.kind === "ins") {
          if (op.to <= op.at) continue;
          const range = document.createRange();
          range.setStart(text, op.at);
          range.setEnd(text, op.to);
          const mark = el("ins", "rv-ins");
          mark.dataset.rvSid = String(op.id);
          range.surroundContents(mark);
          note(op.id, mark);
        } else {
          const tail = text.splitText(op.at);
          const mark = delMark(op.text, op.id, false);
          tail.before(mark);
          note(op.id, mark);
        }
      }
    }
    later.forEach((fn) => fn());
    // Keep the cards in reading order
    for (const [id, list] of anchors) anchors.set(id, list.sort(byPosition));
  }

  function planEdit(
    source: string,
    id: number,
    edit: Edit,
    add: (wrap: HTMLElement, op: Op) => void,
    later: (() => void)[],
  ) {
    const { ns: a, ne: b } = edit;
    const oldShown = edit.old.replace(/^\n+|\n+$/g, "");
    const newIsBlank = !/\S/.test(edit.new);

    // The new text: underline the words the edit put in
    let found = false;
    if (b > a && !newIsBlank) {
      for (const p of placed) {
        if (!p.text || p.e <= a || p.s >= b) continue;
        const map = mapper(source, p);
        const from = map(Math.max(a, p.s));
        const to = map(Math.min(b, p.e));
        if (to > from) {
          add(p.el, { kind: "ins", at: from, to, id });
          found = true;
        }
      }
      // Pictures, rules and code blocks that came in whole
      for (const p of placed) {
        if (p.text || p.s < a || p.e > b || p.el === body) continue;
        if (p.el.querySelector("[data-rv-t]")) continue;
        later.push(() => touch(p.el, id, "rv-touched-ins"));
        found = true;
      }
      if (!found) {
        // Only markup changed, like a link's address: flag the element, or
        // leave a marker where it was if nothing on the page holds it
        const owner = deepest(a, b);
        later.push(() =>
          owner
            ? touch(owner, id, "rv-touched")
            : note(id, placeBlock(a, mark("✎", id, "rv-ins rv-space"))),
        );
        found = true;
      }
    } else if (b > a) {
      // Only spacing came in, like a paragraph split in two
      const node = mark(
        edit.new.includes("\n") ? "¶" : "␣",
        id,
        "rv-ins rv-space",
      );
      const wrap = pointIn(a);
      if (wrap) {
        const at = mapper(source, wrap.p)(a);
        later.push(() => {
          insertAtText(wrap.p.el, at, node);
          note(id, node);
        });
      } else {
        later.push(() => {
          placeBlock(a, node);
          note(id, node);
        });
      }
    }

    // The old text: show what the edit took out, struck through
    if (edit.old.length) {
      const shown = /\S/.test(oldShown)
        ? oldShown
        : edit.old.includes("\n")
          ? "¶"
          : "␣";
      const wrap = pointIn(a);
      // Whole lines go between blocks, unless they came out of the middle of
      // a paragraph written over several lines
      const midParagraph =
        wrap && wrap.p.s < a && a < wrap.p.e && !/\n\s*\n/.test(edit.old);
      if (edit.block && /\S/.test(oldShown) && !midParagraph) {
        later.push(() => note(id, placeBlock(a, delMark(shown, id, true))));
      } else {
        if (wrap) {
          add(wrap.p.el, {
            kind: "del",
            at: mapper(source, wrap.p)(a),
            text: shown,
            id,
          });
        } else if (!found) {
          // Only markup went, like part of a link's address: flag the element
          const owner = deepest(a, a);
          later.push(() =>
            owner
              ? touch(owner, id, "rv-touched")
              : note(id, placeBlock(a, delMark(shown, id, true))),
          );
        }
      }
    }
  }

  // The text wrapper a point falls in, preferring the one it starts
  function pointIn(at: number) {
    let best: { p: Placed } | null = null;
    for (const p of placed) {
      if (!p.text) continue;
      if (p.s <= at && at < p.e) return { p };
      if (at === p.e && !best) best = { p };
    }
    return best;
  }

  function insertAtText(wrap: HTMLElement, offset: number, node: Node) {
    let left = offset;
    const walker = document.createTreeWalker(wrap, NodeFilter.SHOW_TEXT);
    for (
      let t = walker.nextNode() as Text | null;
      t;
      t = walker.nextNode() as Text | null
    ) {
      if (t.parentElement?.closest(".rv-del, .rv-space")) continue;
      if (left <= t.length) {
        t.splitText(left).before(node);
        return;
      }
      left -= t.length;
    }
    wrap.append(node);
  }

  // Puts a removed paragraph between the blocks around it
  function placeBlock(at: number, node: HTMLElement): HTMLElement {
    // Frontmatter that went goes at the foot of the header
    const intro = article.querySelector<HTMLElement>(".post__intro");
    if (at < base && intro) {
      intro.append(node);
      return node;
    }
    const blocks = placed.filter(
      (p) => !p.text && BLOCKS.has(p.el.tagName) && body.contains(p.el),
    );
    const outermost = (list: Placed[]) =>
      list.find((p) => !list.some((q) => q !== p && q.el.contains(p.el)));
    const nextStart = Math.min(
      ...blocks.filter((p) => p.s >= at).map((p) => p.s),
    );
    const next = outermost(blocks.filter((p) => p.s === nextStart));
    if (next) {
      const sib = asSibling(node, next.el);
      next.el.before(sib);
      return sib;
    }
    const prevEnd = Math.max(
      ...blocks.filter((p) => p.e <= at).map((p) => p.e),
    );
    const prev = outermost(blocks.filter((p) => p.e === prevEnd));
    if (prev) {
      const sib = asSibling(node, prev.el);
      prev.el.after(sib);
      return sib;
    }
    body.append(node);
    return node;
  }

  // A list needs a list item, not a div, to hold the removed text
  function asSibling(node: HTMLElement, neighbour: HTMLElement) {
    if (neighbour.tagName !== "LI") return node;
    const li = el("li", node.className);
    li.dataset.rvSid = node.dataset.rvSid;
    li.append(...node.childNodes);
    return li;
  }

  // The narrowest element whose markdown holds the whole range
  function deepest(a: number, b: number) {
    let best: Placed | null = null;
    for (const p of placed) {
      if (p.text || p.s > a || p.e < b) continue;
      const size = p.e - p.s;
      const bestSize = best ? best.e - best.s : Infinity;
      if (size < bestSize || (size === bestSize && best!.el.contains(p.el)))
        best = p;
    }
    return best?.el;
  }

  function touch(target: HTMLElement, id: number, cls: string) {
    target.classList.add(cls);
    target.dataset.rvTouched = [target.dataset.rvTouched, id]
      .filter(Boolean)
      .join(" ");
    note(id, target);
  }

  function delMark(text: string, id: number, block: boolean) {
    const node = el(
      block ? "div" : "del",
      block ? "rv-del rv-del-block" : "rv-del",
    );
    node.dataset.rvSid = String(id);
    node.textContent = text;
    if (block) node.setAttribute("role", "deletion");
    return node;
  }

  function mark(text: string, id: number, cls: string) {
    const node = el("span", cls);
    node.dataset.rvSid = String(id);
    node.textContent = text;
    return node;
  }

  function note(id: number, node: HTMLElement) {
    if (!anchors.has(id)) anchors.set(id, []);
    anchors.get(id)!.push(node);
  }

  // Maps an offset in the file to an offset in a wrapper's rendered text.
  // They differ where markdown syntax is hidden or quotes are curled.
  let maps = new WeakMap<HTMLElement, (at: number) => number>();
  function mapper(source: string, p: Placed) {
    const cached = maps.get(p.el);
    if (cached) return cached;
    const src = source.slice(p.s, p.e);
    const shown =
      p.el.firstChild instanceof Text
        ? p.el.firstChild.data
        : p.el.textContent ?? "";
    let fn: (at: number) => number;
    if (src === shown) {
      fn = (at) => clamp(at - p.s, 0, shown.length);
    } else {
      // Pairs of (offset in file text, offset in shown text) at each boundary
      const pairs: [number, number][] = [[0, 0]];
      let i = 0;
      let j = 0;
      for (const part of diffChars(src, shown)) {
        const n = part.value.length;
        if (part.removed) i += n;
        else if (part.added) j += n;
        else {
          pairs.push([i, j]);
          i += n;
          j += n;
          pairs.push([i, j]);
          continue;
        }
        pairs.push([i, j]);
      }
      fn = (at) => {
        const k = clamp(at - p.s, 0, src.length);
        // The last boundary at or before k; inside a shared run, step along
        let best: [number, number] = [0, 0];
        for (let x = 0; x < pairs.length; x++) {
          if (pairs[x][0] > k) break;
          best = pairs[x];
          const next = pairs[x + 1];
          if (next && next[0] > k && next[0] - best[0] === next[1] - best[1]) {
            return clamp(best[1] + (k - best[0]), 0, shown.length);
          }
        }
        return clamp(best[1], 0, shown.length);
      };
    }
    maps.set(p.el, fn);
    return fn;
  }

  function clear() {
    for (const node of document.querySelectorAll(".rv-del, .rv-space"))
      node.remove();
    for (const node of document.querySelectorAll<HTMLElement>("ins.rv-ins")) {
      node.replaceWith(...node.childNodes);
    }
    for (const node of document.querySelectorAll<HTMLElement>(
      "[data-rv-touched]",
    )) {
      node.classList.remove("rv-touched", "rv-touched-ins", "rv-hot");
      delete node.dataset.rvTouched;
    }
    for (const node of body.querySelectorAll<HTMLElement>("[data-rv-t]"))
      node.normalize();
    for (const node of article.querySelectorAll<HTMLElement>("[data-rv-field]"))
      node.normalize();
    anchors = new Map();
    maps = new WeakMap();
    gutter.replaceChildren();
  }

  /* Cards */

  function renderCards() {
    gutter.replaceChildren();
    if (diff && !hidden) {
      for (const sug of diff.suggestions) gutter.append(card(sug));
    }
    layout();
  }

  function card(sug: Suggestion) {
    const node = el("div", "rv-card");
    node.dataset.rvSid = String(sug.id);
    node.tabIndex = 0;

    const head = el("div", "rv-card__head");
    const who = el("div", "rv-card__who");
    who.append(el("span", "rv-card__dot"), text("span", "Suggested edit"));
    const count = text("small", `${sug.id + 1} of ${diff!.suggestions.length}`);
    who.append(count);
    const actions = el("div", "rv-card__actions");
    const yes = button("rv-btn rv-btn--yes", "✓", "Accept suggestion");
    const no = button("rv-btn rv-btn--no", "✕", "Reject suggestion");
    yes.addEventListener("click", (e) => {
      e.stopPropagation();
      act("accept", [sug.id]);
    });
    no.addEventListener("click", (e) => {
      e.stopPropagation();
      act("reject", [sug.id]);
    });
    actions.append(yes, no);
    head.append(who, actions);

    node.append(head, describe(sug));
    if (!anchors.get(sug.id)?.length) {
      node.append(
        text("p", "Couldn't find this change on the page.", "rv-card__note"),
      );
    }
    node.addEventListener("click", () => activate(sug.id, true));
    node.addEventListener("mouseenter", () => hot(sug.id, true));
    node.addEventListener("mouseleave", () => hot(sug.id, false));
    return node;
  }

  function describe(sug: Suggestion) {
    const out = el("div", "rv-card__body");
    for (const edit of sug.edits) {
      const old = tidy(edit.old);
      const neu = tidy(edit.new);
      const line = el("p");
      if (old && neu) {
        line.append(
          text("b", "Replace: "),
          quote(old, "del"),
          text("b", " with "),
          quote(neu, "ins"),
        );
      } else if (neu) {
        line.append(text("b", "Add: "), quote(neu, "ins"));
      } else if (old) {
        line.append(text("b", "Delete: "), quote(old, "del"));
      } else {
        line.append(
          text(
            "b",
            edit.new.includes("\n") || edit.old.includes("\n")
              ? "Change line breaks"
              : "Change spacing",
          ),
        );
      }
      out.append(line);
    }
    return out;
  }

  function quote(value: string, tag: "ins" | "del") {
    const q = el(tag, `rv-q rv-q--${tag}`);
    q.textContent = value;
    return q;
  }

  // Positions each card beside its change, nudging overlaps apart
  function layout() {
    if (!diff) return;
    const cards = [...gutter.querySelectorAll<HTMLElement>(".rv-card")];
    const root = document.documentElement;
    if (!cards.length) {
      root.classList.remove("rv-squeeze", "rv-narrow", "rv-list-open");
      read.style.paddingBottom = "";
      fit.width = -1;
      return;
    }
    // Decide once per window width, from the column's natural width, so
    // moving the post doesn't undo its own reason to move
    if (fit.width !== innerWidth) {
      root.classList.remove("rv-squeeze");
      const tight =
        innerWidth - body.getBoundingClientRect().right < CARD_WIDTH + 40;
      fit = {
        width: innerWidth,
        squeeze: tight && innerWidth >= 960,
        narrow: tight && innerWidth < 960,
      };
    }
    root.classList.toggle("rv-squeeze", fit.squeeze);
    root.classList.toggle("rv-narrow", fit.narrow);
    if (fit.narrow) {
      for (const c of cards) c.style.cssText = "";
      read.style.paddingBottom = "";
      return;
    }
    const box = body.getBoundingClientRect();
    const left =
      Math.min(box.right + 32, innerWidth - CARD_WIDTH - 16) + scrollX;

    const items = cards.map((c) => {
      const id = Number(c.dataset.rvSid);
      const anchor = anchors.get(id)?.[0];
      const top = anchor
        ? anchor.getBoundingClientRect().top + scrollY - 6
        : box.top + scrollY;
      c.style.left = `${left}px`;
      c.style.width = `${CARD_WIDTH}px`;
      return { c, id, want: top, h: c.offsetHeight, top };
    });
    items.sort((x, y) => x.want - y.want || x.id - y.id);

    const pivot = Math.max(
      0,
      items.findIndex((x) => x.id === active),
    );
    items[pivot] && (items[pivot].top = items[pivot].want);
    for (let i = pivot + 1; i < items.length; i++) {
      const prev = items[i - 1];
      items[i].top = Math.max(items[i].want, prev.top + prev.h + GAP);
    }
    for (let i = pivot - 1; i >= 0; i--) {
      const next = items[i + 1];
      items[i].top = Math.min(items[i].want, next.top - items[i].h - GAP);
    }
    for (const it of items) it.c.style.top = `${it.top}px`;

    // Room below the post for cards that run past its end
    const last = items.reduce((m, it) => Math.max(m, it.top + it.h), 0);
    const over = last - (box.bottom + scrollY);
    read.style.paddingBottom = over > 0 ? `${Math.ceil(over + 24)}px` : "";
  }

  function activate(id: number | null, scroll = false) {
    active = id;
    for (const c of gutter.querySelectorAll<HTMLElement>(".rv-card")) {
      c.classList.toggle("is-active", Number(c.dataset.rvSid) === id);
    }
    for (const n of document.querySelectorAll<HTMLElement>(".rv-active"))
      n.classList.remove("rv-active");
    if (id !== null)
      for (const n of anchors.get(id) ?? []) n.classList.add("rv-active");
    layout();
    if (scroll && id !== null) {
      const target = anchors.get(id)?.[0];
      const narrow = document.documentElement.classList.contains("rv-narrow");
      if (target) {
        const r = target.getBoundingClientRect();
        const off =
          r.top < 90 ||
          r.bottom > innerHeight - (narrow ? innerHeight * 0.45 : 80);
        if (off)
          target.scrollIntoView({
            block: narrow ? "start" : "center",
            behavior: "smooth",
          });
      }
      if (narrow) {
        document.documentElement.classList.add("rv-list-open");
        gutter
          .querySelector(`[data-rv-sid="${id}"]`)
          ?.scrollIntoView({ block: "nearest" });
      }
    }
  }

  function hot(id: number, on: boolean) {
    for (const n of anchors.get(id) ?? []) n.classList.toggle("rv-hot", on);
    gutter
      .querySelector(`[data-rv-sid="${id}"]`)
      ?.classList.toggle("is-hot", on);
  }

  // Clicking or hovering a change finds its card
  document.addEventListener("click", (e) => {
    const target = e.target as HTMLElement;
    if (target.closest(".rv-card, .rv-bar")) return;
    const owner = target.closest<HTMLElement>(
      "[data-rv-sid], [data-rv-touched]",
    );
    if (
      owner &&
      owner !== body &&
      owner !== article &&
      article.contains(owner)
    ) {
      const id = Number(
        owner.dataset.rvSid ?? owner.dataset.rvTouched!.split(" ")[0],
      );
      activate(id, true);
      if (owner.closest("a")) e.preventDefault();
    } else if (active !== null) {
      activate(null);
    }
  });
  document.addEventListener("mouseover", (e) => {
    const owner = (e.target as HTMLElement).closest<HTMLElement>(
      "[data-rv-sid]",
    );
    for (const c of gutter.querySelectorAll(".is-hot"))
      c.classList.remove("is-hot");
    if (owner && article.contains(owner)) {
      gutter
        .querySelector(`[data-rv-sid="${owner.dataset.rvSid}"]`)
        ?.classList.add("is-hot");
    }
  });

  /* The bar at the bottom */

  function renderBar() {
    bar.replaceChildren();
    if (!diff) return;
    const n = diff.suggestions.length;

    if (!diff.tracked) {
      bar.append(text("span", "New post: not in git yet"));
      const track = button(
        "rv-bar__btn",
        "Start reviewing",
        "Stage this post so later edits show as suggestions",
      );
      track.addEventListener("click", async () => {
        try {
          await api("track", {
            method: "POST",
            body: JSON.stringify({ file }),
          });
          await load();
        } catch (err) {
          showToast((err as Error).message);
        }
      });
      bar.append(track);
      bar.classList.add("is-on");
      return;
    }

    bar.classList.toggle("is-on", true);
    bar.classList.toggle("is-quiet", n === 0);
    if (n === 0) {
      bar.append(text("span", "✓ No suggestions"));
      bar.title = "Edits to this post's markdown show up here as suggestions";
      return;
    }
    bar.title = "";

    const togglePreview = () => {
      hidden = !hidden;
      sessionSet(HIDDEN_KEY, hidden ? "1" : "");
      render();
    };

    // Previewing: the post as it reads with every suggestion taken, and
    // only a way back
    if (hidden) {
      const back = button(
        "rv-bar__btn rv-bar__btn--light",
        "",
        "Show the suggestions again",
      );
      back.append(
        text("span", `Show ${n} suggestion${n === 1 ? "" : "s"}`, "rv-long"),
        text("span", "Show edits", "rv-short"),
      );
      back.addEventListener("click", togglePreview);
      bar.append(text("span", "👁 Previewing", "rv-bar__mode"), back);
      return;
    }

    const label = el("strong");
    label.append(
      `${n} `,
      text("span", `suggestion${n === 1 ? "" : "s"}`, "rv-long"),
    );
    const prev = button("rv-bar__icon", "↑", "Previous suggestion");
    const next = button("rv-bar__icon", "↓", "Next suggestion");
    prev.addEventListener("click", () => step(-1));
    next.addEventListener("click", () => step(1));
    const show = button(
      "rv-bar__btn rv-bar__btn--outline",
      "👁 Preview",
      "Read the post without the suggestions, as it would be with them all accepted",
    );
    show.addEventListener("click", togglePreview);
    const all = button(
      "rv-bar__btn rv-bar__btn--yes",
      "",
      "Accept every suggestion",
    );
    all.append(
      text("span", "Accept all", "rv-long"),
      text("span", "✓ All", "rv-short"),
    );
    all.addEventListener("click", () => act("accept", "all"));
    const none = button(
      "rv-bar__btn rv-bar__btn--no",
      "",
      "Reject every suggestion",
    );
    none.append(
      text("span", "Reject all", "rv-long"),
      text("span", "✕ All", "rv-short"),
    );
    none.addEventListener("click", () => {
      if (
        confirm(
          `Reject all ${n} suggestions? Their text is removed from the file.`,
        )
      )
        act("reject", "all");
    });
    const list = button(
      "rv-bar__btn rv-bar__btn--ghost rv-bar__list",
      "List",
      "Show the suggestions",
    );
    list.addEventListener("click", () =>
      document.documentElement.classList.toggle("rv-list-open"),
    );
    bar.append(label, prev, next, show, list, all, none);
  }

  function step(dir: number) {
    if (!diff?.suggestions.length) return;
    if (hidden) {
      hidden = false;
      sessionSet(HIDDEN_KEY, "");
      render();
    }
    const order = diff.suggestions
      .map((s) => ({ id: s.id, a: anchors.get(s.id)?.[0] }))
      .sort((x, y) => (x.a && y.a ? byPosition(x.a, y.a) : x.id - y.id))
      .map((x) => x.id);
    const at = active === null ? -1 : order.indexOf(active);
    const nextAt =
      at === -1
        ? dir > 0
          ? 0
          : order.length - 1
        : (at + dir + order.length) % order.length;
    activate(order[nextAt], true);
  }

  /* Accepting and rejecting */

  async function act(kind: "accept" | "reject", ids: number[] | "all") {
    if (!diff || busy) return;
    busy = true;
    bar.classList.add("is-busy");
    try {
      const res = await api(kind, {
        method: "POST",
        body: JSON.stringify({
          file,
          version: diff.version,
          ...(ids === "all" ? { all: true } : { ids }),
        }),
      });
      if (res.changedFile) {
        // The dev server reloads the page once the file changes
        saveScroll();
        reloadSoon(1500);
        return;
      }
      if (active !== null && ids !== "all" && ids.includes(active))
        active = null;
      await load();
    } catch (err) {
      showToast((err as Error).message);
      if ((err as { status?: number }).status === 409) {
        saveScroll();
        reloadSoon(800);
      }
    } finally {
      busy = false;
      bar.classList.remove("is-busy");
    }
  }

  /* Staying in step */

  let reloading = false;
  function reloadSoon(ms: number) {
    if (reloading) return;
    // Don't loop if the page never catches up with the file
    const recent = (
      JSON.parse(sessionGet(RELOADS_KEY) || "[]") as number[]
    ).filter((t) => Date.now() - t < 15000);
    if (recent.length >= 3) {
      showToast(
        "The page doesn't match the post's file. Restart the dev server.",
      );
      return;
    }
    sessionSet(RELOADS_KEY, JSON.stringify([...recent, Date.now()]));
    reloading = true;
    saveScroll();
    setTimeout(() => location.reload(), ms);
  }
  addEventListener("beforeunload", saveScroll);

  function saveScroll() {
    sessionSet(
      SCROLL_KEY,
      JSON.stringify({ path: location.pathname, y: scrollY }),
    );
  }
  let restored = false;
  function restoreScroll() {
    if (restored) return;
    restored = true;
    try {
      const saved = JSON.parse(sessionGet(SCROLL_KEY) || "null");
      sessionSet(SCROLL_KEY, "");
      if (
        saved?.path === location.pathname &&
        Math.abs(scrollY - saved.y) > 4
      ) {
        scrollTo({ top: saved.y });
      }
    } catch {
      /* nothing saved */
    }
  }

  // Someone may stage or edit the post elsewhere; look again on return
  addEventListener("focus", async () => {
    if (busy || reloading) return;
    try {
      const fresh: Diff = await api(`diff?file=${encodeURIComponent(file)}`);
      if (fresh.version !== diff?.version || fresh.tracked !== diff?.tracked) {
        diff = fresh;
        render();
      }
    } catch {
      /* try again next time */
    }
  });

  let queued = false;
  const relayout = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      layout();
    });
  };
  addEventListener("resize", relayout);
  new ResizeObserver(relayout).observe(body);
  for (const img of body.querySelectorAll("img"))
    img.addEventListener("load", relayout);

  function showToast(message: string) {
    toast.textContent = message;
    toast.classList.add("is-on");
    clearTimeout(Number(toast.dataset.timer));
    toast.dataset.timer = String(
      setTimeout(() => toast.classList.remove("is-on"), 4000),
    );
  }

  load();
}

/* Helpers */

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = "") {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  return node;
}

function text<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  value: string,
  cls = "",
) {
  const node = el(tag, cls);
  node.textContent = value;
  return node;
}

function button(cls: string, label: string, title: string) {
  const node = text("button", label, cls);
  node.type = "button";
  node.title = title;
  node.setAttribute("aria-label", title);
  return node;
}

function clamp(n: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, n));
}

function byPosition(a: Node, b: Node) {
  if (a === b) return 0;
  return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING
    ? -1
    : 1;
}

/** A change's text for its card: trimmed, with long runs cut short */
function tidy(value: string) {
  const flat = value.trim();
  if (!flat) return "";
  return flat.length > 280 ? `${flat.slice(0, 280)}…` : flat;
}

/** Where a frontmatter field's value sits in the file, quotes left out */
function fieldRange(
  source: string,
  base: number,
  key: string,
): [number, number] | null {
  const head = source.slice(0, base);
  const match = new RegExp(`^${key}:[ \\t]*(.*)$`, "m").exec(head);
  if (!match || !match[1]) return null;
  let s = match.index + match[0].length - match[1].length;
  let e = s + match[1].replace(/\s+$/, "").length;
  const first = source[s];
  if (
    (first === '"' || first === "'") &&
    source[e - 1] === first &&
    e - s >= 2
  ) {
    s += 1;
    e -= 1;
  }
  return [s, e];
}

function sessionGet(key: string) {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function sessionSet(key: string, value: string) {
  try {
    if (value) sessionStorage.setItem(key, value);
    else sessionStorage.removeItem(key);
  } catch {
    /* storage blocked */
  }
}
