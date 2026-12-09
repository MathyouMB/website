import { glass, lines, points } from "./art";
import { cells } from "./cells";
import { cloud } from "./cloud";
import { descent } from "./descent";
import { dither } from "./dither";
import { donut } from "./donut";
import { flow } from "./flow";
import { galaxies, galaxy } from "./galaxy";
import { ribbon } from "./ribbon";
import { signal } from "./signal";
import { strings } from "./strings";

type Draw = (c: HTMLCanvasElement) => unknown;

type Art = [name: string, draw: string | Draw, layout?: string];

/** Name, how it's drawn (a dot shape's name, or a function), and its layout */
const others: Art[] = [
  ["Orbit", points],
  ["Globe", "globe"],
  ["Torus", "torus"],
  ["Ocean", "ocean"],
  ["Helix", "helix"],
  ["Galaxy", "galaxy"],
  ["Sunflower", "sunflower"],
  ["Butterfly", "butterfly"],
  ["Vortex", "vortex"],
  ["Mobius", "mobius"],
  ["Knot", "knot"],
  ["Flock", "flock"],
  ["Logo", "logo"],
  ["Shapeshift", "shapeshift"],
  ["Strings", strings, "side"],
  ["Rings", (c) => lines(c, { x: 0.73, y: 0.46, a: 0.95 })],
  ["Flow", flow, "side"],
  ["Ribbon", ribbon, "side"],
  ["Signal", signal, "side"],
  ["Descent", descent, "side"],
  ["Glass", (c) => glass(c), "glass"],
  ["Cells", cells, "cells"],
  ["Planet", dither, "square"],
  ["Donut", donut, "square"],
];

/** The galaxies come first, then everything else */
export const COUNT = Object.keys(galaxies).length;
export const arts: Art[] = [
  ...Object.keys(galaxies).map(
    (name): Art => [
      name,
      (c) => galaxy(c, name),
      `galaxy ${name === "My work" ? "work" : name.startsWith("Close up") || name.endsWith("in and out") ? "close" : ""}`.trim(),
    ],
  ),
  ...others.filter(([name]) => name !== "Galaxy"),
];
/** The ones still in the running. The arrows flip between these. */
export const FINALISTS = [
  "Spiral",
  "Spiral into close up",
  "Close up",
  "Close up light",
  "Code",
  "Code spiral",
  "Code spiral loose",
  "Code spiral loose, in and out",
].map((name) => arts.findIndex(([n]) => n === name));
/** Numbers for galaxies, letters for the rest */
export const label = (i: number) =>
  i < COUNT ? String(i + 1) : String.fromCharCode(65 + i - COUNT);

let turn: ((to: string) => void) | null = null;

/** Shows one piece of art. Dot shapes turn into each other. */
export function play(box: HTMLElement, i: number) {
  const [, draw, layout] = arts[i];
  if (typeof draw === "string" && draw !== "shapeshift" && turn) {
    turn(draw);
    return;
  }
  const c = document.createElement("canvas");
  if (layout) c.className = layout;
  if (layout === "cells")
    Object.assign(c.dataset, {
      size: "190",
      seed: "4",
      fade: "left",
      whole: "",
    });
  // Browsers only allow a few WebGL canvases, so hand back Glass's
  box
    .querySelector<HTMLCanvasElement>(".glass")
    ?.getContext("webgl")
    ?.getExtension("WEBGL_lose_context")
    ?.loseContext();
  box.replaceChildren(c);
  turn = null;
  if (typeof draw !== "string") draw(c);
  else {
    const t = cloud(c, draw);
    // Shapeshift changes by itself, so picking a shape starts afresh
    if (draw !== "shapeshift") turn = t;
  }
}
