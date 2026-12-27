// Turns the difference between two versions of a post into suggestions, the
// way Google Docs shows suggested edits: each one a small change that can be
// accepted or rejected on its own.

import { diffArrays, diffWordsWithSpace } from "diff";

/**
 * @typedef {object} Edit
 * @property {number} os Start of the replaced text in the old version
 * @property {number} oe End of the replaced text in the old version
 * @property {number} ns Start of the new text in the new version
 * @property {number} ne End of the new text in the new version
 * @property {string} old The text the edit takes out
 * @property {string} new The text the edit puts in
 * @property {boolean} block True when the edit swaps whole lines, so the old
 *   text shows as its own block rather than inside a sentence
 *
 * @typedef {object} Suggestion
 * @property {number} id
 * @property {Edit[]} edits
 */

// Below this share of words in common, two lines aren't the same line edited
const ALIKE_FROM = 0.4;
// Below this share of text in common, an edited line counts as rewritten:
// one suggestion for the whole line instead of a scatter of word swaps
const REWRITE_BELOW = 0.3;
// From this share of a sentence's words changed, its edits join into one
const REWORDED_FROM = 0.35;

/**
 * Every suggestion that turns `oldText` into `newText`, in reading order.
 * @param {string} oldText
 * @param {string} newText
 * @returns {Suggestion[]}
 */
export function computeSuggestions(oldText, newText) {
  if (oldText === newText) return [];
  let groups = withoutFinalNewline(oldText, newText);
  // Whatever happens above, accepting everything must give the new text and
  // rejecting everything the old. If not, offer the change as one block.
  const flat = groups.flat();
  const ok =
    splice(
      oldText,
      flat.map((e) => ({ start: e.os, end: e.oe, text: e.new })),
    ) === newText &&
    splice(
      newText,
      flat.map((e) => ({ start: e.ns, end: e.ne, text: e.old })),
    ) === oldText;
  if (!ok) groups = [[wholeChange(oldText, newText)]];
  return groups.map((edits, id) => ({ id, edits }));
}

/**
 * When neither version ends in a line break, lines are compared as if both
 * did, so a paragraph added or removed at the end is one suggestion rather
 * than a line break and a paragraph that make a mess if only one is taken.
 * @param {string} oldText
 * @param {string} newText
 */
function withoutFinalNewline(oldText, newText) {
  if (oldText.endsWith("\n") || newText.endsWith("\n")) {
    return lineEdits(oldText, newText);
  }
  const ov = `${oldText}\n`;
  const nv = `${newText}\n`;
  return lineEdits(ov, nv).map((edits) =>
    edits.map((e) => {
      if (e.oe < ov.length && e.ne < nv.length) return e;
      // A block running to the end: move its line break to the front
      if (
        e.oe === ov.length &&
        e.ne === nv.length &&
        e.os > 0 &&
        e.ns > 0 &&
        ov[e.os - 1] === "\n" &&
        nv[e.ns - 1] === "\n" &&
        e.old.endsWith("\n") &&
        e.new.endsWith("\n")
      ) {
        return {
          ...e,
          os: e.os - 1,
          oe: e.oe - 1,
          ns: e.ns - 1,
          ne: e.ne - 1,
          old: `\n${e.old.slice(0, -1)}`,
          new: `\n${e.new.slice(0, -1)}`,
        };
      }
      const oe = Math.min(e.oe, oldText.length);
      const ne = Math.min(e.ne, newText.length);
      return {
        ...e,
        os: Math.min(e.os, oe),
        oe,
        ns: Math.min(e.ns, ne),
        ne,
        old: oldText.slice(Math.min(e.os, oe), oe),
        new: newText.slice(Math.min(e.ns, ne), ne),
      };
    }),
  );
}

/**
 * Everything between the shared start and end, as one block edit.
 * @param {string} oldText
 * @param {string} newText
 * @returns {Edit}
 */
function wholeChange(oldText, newText) {
  let start = 0;
  const max = Math.min(oldText.length, newText.length);
  while (start < max && oldText[start] === newText[start]) start++;
  let end = 0;
  while (
    end < max - start &&
    oldText[oldText.length - 1 - end] === newText[newText.length - 1 - end]
  ) {
    end++;
  }
  return {
    os: start,
    oe: oldText.length - end,
    ns: start,
    ne: newText.length - end,
    old: oldText.slice(start, oldText.length - end),
    new: newText.slice(start, newText.length - end),
    block: true,
  };
}

/**
 * Lines are matched up first, counting a line as the same line when enough
 * of its words survive, so an edited paragraph lines up with its old self.
 * Matched lines are then compared word by word; lines that came in or went
 * out whole are block edits.
 * @param {string} oldText
 * @param {string} newText
 * @returns {Edit[][]}
 */
function lineEdits(oldText, newText) {
  const oldLines = splitLines(oldText);
  const newLines = splitLines(newText);
  /** @type {Edit[][]} */
  const out = [];

  let os = 0;
  let ns = 0;
  // Lines added or taken out since the last matching pair
  let pending = { os, ns, old: "", new: "" };
  const flush = () => {
    if (pending.old || pending.new) {
      out.push([
        {
          os: pending.os,
          oe: pending.os + pending.old.length,
          ns: pending.ns,
          ne: pending.ns + pending.new.length,
          old: pending.old,
          new: pending.new,
          block: true,
        },
      ]);
    }
    pending = { os, ns, old: "", new: "" };
  };

  for (const step of alignLines(oldLines, newLines)) {
    if (step.kind === "del") {
      pending.old += step.a;
      os += step.a.length;
    } else if (step.kind === "ins") {
      pending.new += step.b;
      ns += step.b.length;
    } else {
      flush();
      if (step.a !== step.b)
        out.push(...lineSuggestions(os, ns, step.a, step.b));
      os += step.a.length;
      ns += step.b.length;
      pending = { os, ns, old: "", new: "" };
    }
  }
  flush();
  return out;
}

// Above this many line pairs to weigh, a changed stretch is one block
const PAIRING_LIMIT = 40000;

/**
 * Matches old lines to new ones. Identical lines with words in them anchor
 * the match cheaply; only the stretches between anchors are compared line
 * against line to find the edited ones.
 * @param {string[]} oldLines
 * @param {string[]} newLines
 * @returns {({kind: "pair", a: string, b: string} | {kind: "del", a: string} | {kind: "ins", b: string})[]}
 */
function alignLines(oldLines, newLines) {
  const solid = (/** @type {string[]} */ lines) =>
    lines.flatMap((l, i) => (/[\p{L}\p{N}]/u.test(l) ? [i] : []));
  const oi = solid(oldLines);
  const ni = solid(newLines);
  /** @type {[number, number][]} */
  const anchors = [];
  let x = 0;
  let y = 0;
  // A file rewritten top to bottom isn't worth matching line by line
  const exact =
    diffArrays(
      oi.map((i) => oldLines[i]),
      ni.map((i) => newLines[i]),
      { maxEditLength: 2000 },
    ) ?? [];
  if (!exact.length && (oi.length || ni.length)) {
    return [
      ...oldLines.map((a) => ({ kind: /** @type {const} */ ("del"), a })),
      ...newLines.map((b) => ({ kind: /** @type {const} */ ("ins"), b })),
    ];
  }
  for (const part of exact) {
    const n = part.count ?? part.value.length;
    if (part.removed) x += n;
    else if (part.added) y += n;
    else {
      for (let k = 0; k < n; k++) anchors.push([oi[x++], ni[y++]]);
    }
  }

  /** @type {ReturnType<typeof alignLines>} */
  const steps = [];
  let po = 0;
  let pn = 0;
  for (const [ao, an] of [...anchors, [oldLines.length, newLines.length]]) {
    const olds = oldLines.slice(po, ao);
    const news = newLines.slice(pn, an);
    if (
      olds.length &&
      news.length &&
      olds.length * news.length <= PAIRING_LIMIT
    ) {
      let i = 0;
      let j = 0;
      for (const part of diffArrays(olds, news, { comparator: alike })) {
        const n = part.count ?? part.value.length;
        for (let k = 0; k < n; k++) {
          if (part.removed) steps.push({ kind: "del", a: olds[i++] });
          else if (part.added) steps.push({ kind: "ins", b: news[j++] });
          else steps.push({ kind: "pair", a: olds[i++], b: news[j++] });
        }
      }
    } else {
      for (const a of olds) steps.push({ kind: "del", a });
      for (const b of news) steps.push({ kind: "ins", b });
    }
    if (ao < oldLines.length) {
      steps.push({ kind: "pair", a: oldLines[ao], b: newLines[an] });
    }
    po = ao + 1;
    pn = an + 1;
  }
  return steps;
}

/** A string's lines, each keeping its line break */
function splitLines(/** @type {string} */ text) {
  return text.match(/[^\n]*\n|[^\n]+$/g) ?? [];
}

/** Words of a line, for a quick guess at whether two lines are one line */
function words(/** @type {string} */ line) {
  return line.toLowerCase().match(/[\p{L}\p{N}']+/gu) ?? [];
}

/** @type {Map<string, string[]>} */
const wordCache = new Map();
function cachedWords(/** @type {string} */ line) {
  let found = wordCache.get(line);
  if (!found) {
    if (wordCache.size > 5000) wordCache.clear();
    found = words(line);
    wordCache.set(line, found);
  }
  return found;
}

/** Whether two lines are the same line, edited */
function alike(/** @type {string} */ a, /** @type {string} */ b) {
  if (a === b) return true;
  const wa = cachedWords(a);
  const wb = cachedWords(b);
  // Lines without words (blank, ---, ```, |---|) only match themselves
  if (!wa.length || !wb.length) return a.trim() === b.trim();
  const counts = new Map();
  for (const w of wa) counts.set(w, (counts.get(w) ?? 0) + 1);
  let shared = 0;
  for (const w of wb) {
    const n = counts.get(w);
    if (n) {
      shared++;
      counts.set(w, n - 1);
    }
  }
  return shared / Math.max(wa.length, wb.length) >= ALIKE_FROM;
}

/**
 * The word changes that turn one line into another.
 * @param {number} os Where the old line starts in the old version
 * @param {number} ns Where the new line starts in the new version
 * @param {string} a
 * @param {string} b
 * @returns {Edit[][]}
 */
function lineSuggestions(os, ns, a, b) {
  const parts = diffWordsWithSpace(a, b);

  // How much of the wording survived
  let same = 0;
  for (const p of parts) {
    if (!p.added && !p.removed) same += p.value.replace(/\s/g, "").length;
  }
  const longest = Math.max(
    a.replace(/\s/g, "").length,
    b.replace(/\s/g, "").length,
  );
  if (longest > 0 && same / longest < REWRITE_BELOW) {
    return [
      [
        {
          os,
          oe: os + a.length,
          ns,
          ne: ns + b.length,
          old: a,
          new: b,
          block: true,
        },
      ],
    ];
  }

  // Each stretch of changed words, measured from the start of the line,
  // with the unchanged text that follows it
  /** @type {{os: number, oe: number, ns: number, ne: number, changed: number}[]} */
  let runs = [];
  /** @type {string[]} */
  let gaps = [];
  let o = 0;
  let n = 0;
  /** @type {{os: number, oe: number, ns: number, ne: number, changed: number} | null} */
  let run = null;
  for (const p of parts) {
    const len = p.value.length;
    if (!p.added && !p.removed) {
      if (run) {
        runs.push(run);
        gaps.push(p.value);
        run = null;
      }
      o += len;
      n += len;
      continue;
    }
    run ??= { os: o, oe: o, ns: n, ne: n, changed: 0 };
    if (p.removed) {
      o += len;
      run.oe = o;
    } else {
      n += len;
      run.ne = n;
    }
    // Words changed: the larger of the words taken out and put in
    run.changed = Math.max(
      words(a.slice(run.os, run.oe)).length,
      words(b.slice(run.ns, run.ne)).length,
    );
  }
  if (run) {
    runs.push(run);
    gaps.push("");
  }

  // Changes a word or two apart in one sentence read as one edit: "the
  // quick" becoming "a fast" is one replacement, not two.
  ({ runs, gaps } = joinRuns(runs, gaps, (gap) => isSmallGap(gap)));
  // A sentence changed in several places, most of it reworded, is one edit
  ({ runs, gaps } = joinSentences(runs, gaps, a));
  runs = wholeCharacters(runs, a, b);

  return runs.map((r) => [
    {
      os: os + r.os,
      oe: os + r.oe,
      ns: ns + r.ns,
      ne: ns + r.ne,
      old: a.slice(r.os, r.oe),
      new: b.slice(r.ns, r.ne),
      block: false,
    },
  ]);
}

/**
 * @typedef {{os: number, oe: number, ns: number, ne: number, changed: number}} Run
 * @param {Run[]} runs
 * @param {string[]} gaps The unchanged text after each run
 * @param {(gap: string) => boolean} joins
 */
function joinRuns(runs, gaps, joins) {
  /** @type {Run[]} */
  const outRuns = [];
  /** @type {string[]} */
  const outGaps = [];
  runs.forEach((r, i) => {
    const last = outRuns.length - 1;
    if (last >= 0 && joins(outGaps[last])) {
      outRuns[last] = {
        os: outRuns[last].os,
        oe: r.oe,
        ns: outRuns[last].ns,
        ne: r.ne,
        changed: outRuns[last].changed + r.changed,
      };
      outGaps[last] = gaps[i];
    } else {
      outRuns.push({ ...r });
      outGaps.push(gaps[i]);
    }
  });
  return { runs: outRuns, gaps: outGaps };
}

/**
 * Joins all the runs in a sentence when most of the sentence changed.
 * @param {Run[]} runs
 * @param {string[]} gaps
 * @param {string} line The old line, to measure sentences
 */
function joinSentences(runs, gaps, line) {
  /** @type {Run[]} */
  const outRuns = [];
  /** @type {string[]} */
  const outGaps = [];
  let i = 0;
  while (i < runs.length) {
    // The runs up to the next sentence break
    let j = i;
    while (j < runs.length - 1 && !endsSentence(gaps[j])) j++;
    const group = runs.slice(i, j + 1);
    const changed = group.reduce((sum, r) => sum + r.changed, 0);
    const sentence = sentenceAround(
      line,
      group[0].os,
      group[group.length - 1].oe,
    );
    const total = Math.max(words(sentence).length, 1);
    if (group.length > 1 && changed / total >= REWORDED_FROM) {
      outRuns.push({
        os: group[0].os,
        oe: group[group.length - 1].oe,
        ns: group[0].ns,
        ne: group[group.length - 1].ne,
        changed,
      });
      outGaps.push(gaps[j]);
    } else {
      outRuns.push(...group);
      outGaps.push(...gaps.slice(i, j + 1));
    }
    i = j + 1;
  }
  return { runs: outRuns, gaps: outGaps };
}

/** Whether unchanged text between two edits crosses a sentence's end */
function endsSentence(/** @type {string} */ gap) {
  return /[.!?:;]["'”’)\]]*(\s|$)/.test(gap) || /\n/.test(gap);
}

/** The sentence holding a range of a line */
function sentenceAround(
  /** @type {string} */ line,
  /** @type {number} */ from,
  /** @type {number} */ to,
) {
  const stops = /[.!?]["'”’)\]]*\s+/g;
  let start = 0;
  let end = line.length;
  for (const m of line.matchAll(stops)) {
    const after = /** @type {number} */ (m.index) + m[0].length;
    if (after <= from) start = after;
    else if (/** @type {number} */ (m.index) >= to) {
      end = /** @type {number} */ (m.index) + 1;
      break;
    }
  }
  return line.slice(start, end);
}

/**
 * Widens each run so it never splits an emoji or accented letter, then
 * joins runs that come to touch.
 * @param {Run[]} runs
 * @param {string} a
 * @param {string} b
 */
function wholeCharacters(runs, a, b) {
  if (!/[^\x00-\x7f]/.test(a + b) || typeof Intl.Segmenter !== "function") {
    return runs;
  }
  const cuts = (/** @type {string} */ text) => {
    const set = new Set([text.length]);
    for (const g of new Intl.Segmenter("und", {
      granularity: "grapheme",
    }).segment(text)) {
      set.add(g.index);
    }
    return set;
  };
  const ca = cuts(a);
  const cb = cuts(b);
  /** @type {Run[]} */
  const out = [];
  for (const r of runs) {
    const next = { ...r };
    // The text around a run is the same in both versions, so widen both alike
    while (
      next.os > 0 &&
      next.ns > 0 &&
      (!ca.has(next.os) || !cb.has(next.ns))
    ) {
      next.os--;
      next.ns--;
    }
    while (
      next.oe < a.length &&
      next.ne < b.length &&
      (!ca.has(next.oe) || !cb.has(next.ne))
    ) {
      next.oe++;
      next.ne++;
    }
    const last = out[out.length - 1];
    if (last && next.os <= last.oe) {
      last.oe = Math.max(last.oe, next.oe);
      last.ne = Math.max(last.ne, next.ne);
      last.changed += next.changed;
    } else out.push(next);
  }
  return out;
}

/** Unchanged text short enough to join the edits either side of it */
function isSmallGap(/** @type {string} */ text) {
  if (endsSentence(text)) return false;
  return words(text).length <= 1 && text.length <= 24;
}

/**
 * Puts the chosen suggestions' new text into the old version: what the old
 * version becomes once they are accepted.
 * @param {string} oldText
 * @param {Suggestion[]} suggestions
 * @param {number[]} ids
 */
export function acceptInto(oldText, suggestions, ids) {
  const edits = pick(suggestions, ids);
  return splice(
    oldText,
    edits.map((e) => ({ start: e.os, end: e.oe, text: e.new })),
  );
}

/**
 * Puts the chosen suggestions' old text back into the new version: what the
 * new version becomes once they are rejected.
 * @param {string} newText
 * @param {Suggestion[]} suggestions
 * @param {number[]} ids
 */
export function rejectFrom(newText, suggestions, ids) {
  const edits = pick(suggestions, ids);
  return splice(
    newText,
    edits.map((e) => ({ start: e.ns, end: e.ne, text: e.old })),
  );
}

/** @param {Suggestion[]} suggestions @param {number[]} ids */
function pick(suggestions, ids) {
  const wanted = new Set(ids);
  const found = suggestions.filter((s) => wanted.has(s.id));
  if (found.length !== wanted.size) {
    throw new Error("Some of those suggestions no longer exist");
  }
  return found.flatMap((s) => s.edits);
}

/**
 * Replaces each range with its text. Ranges must not overlap.
 * @param {string} text
 * @param {{start: number, end: number, text: string}[]} changes
 */
function splice(text, changes) {
  // Last first, so earlier offsets stay true. Two insertions at one spot
  // keep their reading order.
  const sorted = changes
    .map((c, i) => ({ ...c, i }))
    .sort((a, b) => b.start - a.start || b.i - a.i);
  let out = text;
  let limit = Infinity;
  for (const c of sorted) {
    if (c.end > limit) throw new Error("Overlapping edits");
    out = out.slice(0, c.start) + c.text + out.slice(c.end);
    limit = c.start;
  }
  return out;
}

/**
 * A short fingerprint of some text, the same in Node and the browser: FNV-1a
 * over UTF-16 code units.
 * @param {string} text
 */
export function fingerprint(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}
