// node --test src/integrations/post-review/
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  acceptInto,
  computeSuggestions,
  fingerprint,
  rejectFrom,
} from "./suggestions.mjs";

const ids = (s) => s.map((x) => x.id);

/** Accepting everything gives the new text; rejecting everything the old */
function roundTrip(oldText, newText) {
  const s = computeSuggestions(oldText, newText);
  assert.equal(acceptInto(oldText, s, ids(s)), newText);
  assert.equal(rejectFrom(newText, s, ids(s)), oldText);
  return s;
}

test("separate typos in one paragraph are separate suggestions", () => {
  const s = roundTrip(
    "---\ntitle: Hi\n---\n\nTeh quick brown fox jumps ovr the lazy dog.\n",
    "---\ntitle: Hi\n---\n\nThe quick brown fox jumps over the lazy dog.\n",
  );
  assert.equal(s.length, 2);
  assert.deepEqual(
    s.map((x) => [x.edits[0].old, x.edits[0].new]),
    [
      ["Teh", "The"],
      ["ovr", "over"],
    ],
  );
});

test("a reworded clause is one suggestion", () => {
  const s = roundTrip(
    "Intro line.\n\nFatigue and cognitive workload have been studied for years in professions like air traffic control. Next sentence stays.\n",
    "Intro line.\n\nResearchers have studied fatigue in air traffic control for decades. Next sentence stays.\n",
  );
  assert.equal(s.length, 1);
  assert.equal(s[0].edits[0].block, false);
});

test("a deleted paragraph next to an edited one", () => {
  const s = roundTrip(
    "Keep.\n\nThis paragraph goes away entirely.\n\nSee [the docs](https://a.example/old) here.\n",
    "Keep.\n\nSee [the docs](https://a.example/new) here.\n",
  );
  assert.equal(s.length, 2);
  assert.equal(s[0].edits[0].block, true);
  assert.equal(s[1].edits[0].block, false);
});

test("neighbouring words become one replacement", () => {
  const s = roundTrip("I like the quick fox.\n", "I like a fast fox.\n");
  assert.equal(s.length, 1);
  assert.equal(s[0].edits[0].old, "the quick");
  assert.equal(s[0].edits[0].new, "a fast");
});

test("a rewritten paragraph is one suggestion", () => {
  const s = roundTrip(
    "Intro.\n\nThis paragraph says one thing in some words.\n\nEnd.\n",
    "Intro.\n\nEntirely different prose replaces it now, see?\n\nEnd.\n",
  );
  assert.equal(s.length, 1);
  assert.equal(s[0].edits[0].block, true);
});

test("added and removed paragraphs", () => {
  const s = roundTrip("One.\n\nTwo.\n\nThree.\n", "One.\n\nThree.\n\nFour.\n");
  assert.equal(s.length, 2);
  assert.ok(s.every((x) => x.edits[0].block));
});

test("accepting or rejecting one leaves the rest pending", () => {
  const oldText = "Teh quick brown fox jumps ovr it.\n";
  const newText = "The quick brown fox jumps over it.\n";
  const s = computeSuggestions(oldText, newText);
  const staged = acceptInto(oldText, s, [s[0].id]);
  assert.equal(staged, "The quick brown fox jumps ovr it.\n");
  assert.equal(computeSuggestions(staged, newText).length, 1);
  const disk = rejectFrom(newText, s, [s[1].id]);
  assert.equal(disk, "The quick brown fox jumps ovr it.\n");
});

test("unknown suggestions are refused", () => {
  const s = computeSuggestions("a\n", "b\n");
  assert.throws(() => acceptInto("a\n", s, [5]));
});

test("no changes, no suggestions", () => {
  assert.deepEqual(computeSuggestions("same\n", "same\n"), []);
});

test("files without a final newline", () => {
  roundTrip("Last line has a typo: teh", "Last line has a typo: the");
  roundTrip("A\nB", "A\nB\nC");
});

test("fingerprint is stable", () => {
  assert.equal(fingerprint("abc"), fingerprint("abc"));
  assert.notEqual(fingerprint("abc"), fingerprint("abd"));
});

test("a paragraph added or removed at the end, with no final newline, is one suggestion", () => {
  let s = roundTrip("A b c.", "A b c.\nD e f.");
  assert.equal(s.length, 1);
  assert.equal(acceptInto("A b c.", s, [0]), "A b c.\nD e f.");
  s = roundTrip("A b c.\nD e f.", "A b c.");
  assert.equal(s.length, 1);
});

test("blank lines don't pair with table rules or fences", () => {
  const s = roundTrip(
    "Alpha.\n\nSome words in a paragraph.\n\nOmega.\n",
    "Alpha.\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\nOmega.\n",
  );
  assert.equal(s.length, 1);
});

test("edits don't split an emoji", () => {
  const s = roundTrip("Family 👨‍👩‍👧 here.\n", "Family 👨‍👩‍👦 here.\n");
  assert.equal(s.length, 1);
  assert.equal(s[0].edits[0].old, "👨‍👩‍👧");
  assert.equal(s[0].edits[0].new, "👨‍👩‍👦");
});

test("a long post rewritten throughout stays quick", () => {
  const line = (i, salt) =>
    `Line ${i} ${salt} says something about topic ${i * 7}.\n`;
  const a = Array.from({ length: 3000 }, (_, i) => line(i, "old")).join("");
  const b = Array.from({ length: 3000 }, (_, i) =>
    line(i * 13, "new words"),
  ).join("");
  const t = performance.now();
  roundTrip(a, b);
  assert.ok(performance.now() - t < 3000);
});
