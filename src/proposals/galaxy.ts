import { burst } from "./burst";
import { stage, still } from "./stage";

const TAU = Math.PI * 2;
const random = (n: number) => {
  const v = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return v - Math.floor(v);
};
const bell = (n: number) =>
  Math.sqrt(-2 * Math.log(random(n) + 1e-6)) * Math.cos(TAU * random(n + 0.5));
const smooth = (k: number) => {
  const c = Math.min(1, Math.max(0, k));
  return c * c * (3 - 2 * c);
};

/** Position in the galaxy (x and z across the disc, y above it), strength */
type Star = [x: number, y: number, z: number, strength: number];
type Place = (i: number, t: number, n: number) => Star;
type Ctx = CanvasRenderingContext2D;
/** Turns a place in the galaxy into a place on screen */
type Project = (
  x: number,
  y: number,
  z: number,
) => [x: number, y: number, near: number, f: number];

type Look = {
  stars?: number;
  place: Place;
  /** 0 is edge-on, 1.57 is from straight above */
  tip?: number;
  roll?: number;
  speed?: number;
  scale?: number;
  /** Centre, as a share of the header */
  x?: number;
  y?: number;
  /** Centre on phones, from the top, as a share of the header */
  phoneY?: number;
  size?: number;
  /** Stars on a phone, which needs fewer to look as full */
  phone?: number;
  /** Makes faint stars more solid, from 0 to 1 */
  solid?: number;
  ink?: (strength: number, i: number, d: number) => string;
  round?: boolean;
  /** Starts as this other galaxy and slowly becomes this one */
  from?: string;
  /** How many seconds that takes */
  over?: number;
  /** Goes back to the first galaxy afterwards, and round again */
  back?: boolean;
  /** Seconds it stays as the first galaxy before each trip in */
  wait?: number;
  follow?: boolean;
  before?: (g: Ctx, p: Project, t: number, R: number) => void;
  /** Draws instead of dots */
  draw?: (g: Ctx, p: Project, t: number, R: number) => void;
  after?: (
    g: Ctx,
    p: Project,
    t: number,
    R: number,
    mouse: { x: number; y: number },
  ) => void;
};

/** How many arms to draw, for galaxies that don't fix their own number */
const count = 4;
/** Fewer arms wind tighter and are fluffier, so the space stays filled */
const winding = () => 2 + 4.4 / count;
const fluff = () => 0.04 + 0.35 / count;

type Arms = {
  arms?: number;
  wind?: number;
  loose?: number;
  /** Share of stars in the round middle */
  core?: number;
  reach?: number;
  /** Below 1 spreads stars outwards, above 1 gathers them in the middle */
  gather?: number;
};
/** A spiral. Stars drift out along the arms, so it can run forever. */
const spiral =
  ({
    arms,
    wind,
    loose,
    core = 0,
    reach = 1.4,
    gather = 0.72,
  }: Arms = {}): Place =>
  (i, t) => {
    const n = arms ?? count;
    const soft = loose ?? fluff();
    if (random(i + 0.1) < core) {
      const r = Math.abs(bell(i + 3)) * 0.16;
      const a = random(i + 5) * TAU;
      return [Math.cos(a) * r, bell(i + 7) * 0.085, Math.sin(a) * r, 0.95 - r];
    }
    const u = (random(i + 1) + t * 0.0035) % 1;
    const d = u ** gather * reach;
    const off = bell(i + 2) * (soft + (soft * 0.5) / (d + 0.2));
    const a = (i % n) * (TAU / n) + d * (wind ?? winding()) + off;
    const ends = Math.min(1, u * 14, (1 - u) * 9);
    return [
      Math.cos(a) * d,
      bell(i + 4) * 0.1 * Math.exp(-d * 1.8),
      Math.sin(a) * d,
      Math.max(0.12, 1 - Math.abs(off) * 2.4) * ends,
    ];
  };

/**
 * The same spiral for a very large number of stars. Remembers each star's random
 * numbers, which is most of the work.
 */
const packed = (core: number, reach = 1.4): Place => {
  const PER = 5;
  let known = new Float32Array(0);
  return (i, t, n) => {
    if (known.length < n * PER) {
      known = new Float32Array(n * PER);
      for (let j = 0; j < n; j++) {
        const inCore = random(j + 0.1) < core;
        const r = Math.abs(bell(j + 3)) * 0.16;
        const a = random(j + 5) * TAU;
        known.set(
          inCore
            ? [
                1,
                Math.cos(a) * r,
                bell(j + 7) * 0.085,
                Math.sin(a) * r,
                0.95 - r,
              ]
            : [0, random(j + 1), bell(j + 2) * fluff(), bell(j + 4) * 0.1, 0],
          j * PER,
        );
      }
    }
    const o = i * PER;
    if (known[o])
      return [known[o + 1], known[o + 2], known[o + 3], known[o + 4]];
    const u = (known[o + 1] + t * 0.0035) % 1;
    const d = u ** 0.72 * reach;
    const off = known[o + 2] * (1 + 0.5 / (d + 0.2));
    const a = (i % count) * (TAU / count) + d * winding() + off;
    return [
      Math.cos(a) * d,
      known[o + 3] * Math.exp(-d * 1.8),
      Math.sin(a) * d,
      Math.max(0.12, 1 - Math.abs(off) * 2.4) *
        Math.min(1, u * 14, (1 - u) * 9),
    ];
  };
};

const NAVY = "#14226b";
const BLUE = "#517aff";
const VIOLET = "#8568f5";
/** Mostly blue. Under half of the strongest stars are navy, for depth. */
const usual = (v: number, i: number) => {
  if (v > 0.84) return random(i + 70) < 0.42 ? NAVY : "#3459e0";
  return i % 7 === 0 ? VIOLET : i % 3 ? BLUE : "#3459e0";
};

/** Turns one part of a look, before the whole thing is turned */
const tilt = (
  [x, y, z, v]: Star,
  tip: number,
  roll: number,
  k: number,
  at: number[],
): Star => {
  const y1 = y * Math.cos(tip) - z * Math.sin(tip);
  const z1 = y * Math.sin(tip) + z * Math.cos(tip);
  return [
    at[0] + (x * Math.cos(roll) - y1 * Math.sin(roll)) * k,
    at[1] + (x * Math.sin(roll) + y1 * Math.cos(roll)) * k,
    at[2] + z1 * k,
    v,
  ];
};
const turned = ([x, y, z, v]: Star, a: number): Star => [
  x * Math.cos(a) + z * Math.sin(a),
  y,
  -x * Math.sin(a) + z * Math.cos(a),
  v,
];

const base = spiral();

const two = spiral({ arms: 2, wind: 4.3, loose: 0.1, core: 0.16 });
const fine = spiral({ core: 0.14, reach: 1.5 });
const work = spiral({ arms: 5, wind: 2.5, loose: 0.1, core: 0.05 });

// Constellation: fixed stars, joined to their two nearest neighbours
const skies = new Map<number, { sky: Star[]; joins: number[][] }>();
const constellation = () => {
  const known = skies.get(count);
  if (known) return known;
  const place = spiral({ core: 0.04 });
  const sky = Array.from({ length: 430 }, (_, i) => place(i, 0, 430));
  const joins = sky.flatMap((a, i) =>
    sky
      .map((b, j) => [Math.hypot(a[0] - b[0], a[2] - b[2]), j])
      .filter(([d, j]) => j !== i && d < 0.16)
      .sort((p, q) => p[0] - q[0])
      .slice(0, 2)
      .map(([, j]) => [i, j]),
  );
  const made = { sky, joins };
  skies.set(count, made);
  return made;
};

// Deep field: small galaxies of different kinds, near and far
const far = [
  [-0.05, 0.02, 0.62, 0.9, -0.3, 2],
  [0.95, 0.62, 0.34, 0.3, 0.5, 3],
  [-0.95, 0.66, 0.3, 1.2, 0.2, 4],
  [0.98, -0.5, 0.42, 1.1, -0.6, 2],
  [-0.72, -0.62, 0.36, 0.2, -0.7, 2],
  [0.3, 0.98, 0.2, 0.7, 0.9, 3],
  [0.35, -0.95, 0.22, 0.5, 0.1, 5],
  [-0.38, 0.95, 0.15, 0.15, 0.3, 2],
  [1.45, 0.1, 0.2, 0.8, 0.4, 3],
].map(([x, y, k, tip, roll, arms]) => ({
  x,
  y,
  k,
  tip,
  roll,
  place: spiral({ arms, wind: 3 + arms * 0.3, core: 0.2, loose: 0.13 }),
}));
const share = far.flatMap(
  (f, i) => Array(Math.ceil(f.k * 26)).fill(i) as number[],
);

export type Made = {
  title: string;
  meta: string;
  href: string;
  type: string;
  age: number;
};
let made: Made[] = [];
export const setMade = (m: Made[]) => (made = m);
const KINDS = ["Research", "Work", "Writing", "Talk", "Project"];

/**
 * Code written along the arms, so the spiral reads all the way in. The looser
 * it is, from 0 to 1, the more the characters scatter, as in Code.
 */
const codeArms =
  (loosest: number) => (g: Ctx, p: Project, t: number, R: number) => {
    // Phones are small, so the arms are kept neater and lighter there
    const phone = g.canvas.clientWidth < 560;
    const loose = phone ? loosest * 0.45 : loosest;
    const ink = phone ? 0.7 : 1;
    const glyphs = "{}[]()<>/=;:+*&|!?#01";
    const big = (15 * Math.max(R, 190)) / 330;
    const wind = winding();
    g.textAlign = "center";
    g.textBaseline = "middle";
    let n = 0;
    const extra = Math.round((260 + loose * 900) * (phone ? 0.35 : 1));
    for (let arm = 0; arm < count; arm++)
      for (let lane = -2; lane <= 2; lane++) {
        // The middle lane of each arm is the boldest
        const edge = Math.abs(lane);
        let d = 0.07 + random(arm * 9 + lane + 30) * 0.03;
        while (d < 1.45) {
          const size =
            big * (0.42 + 0.58 * Math.min(1, d / 1.1)) * (1 - edge * 0.12);
          n++;
          // Loose ones wander off their lane and vary in size
          const a =
            arm * (TAU / count) +
            d * wind +
            lane * (0.05 + 0.03 / (d + 0.3)) * (1 + loose * 0.6) +
            bell(n + 3) * loose * (0.05 + 0.04 / (d + 0.3));
          const r = d + bell(n + 11) * loose * 0.045;
          const [x, y] = p(
            Math.cos(a) * r,
            bell(n + 17) * loose * 0.03,
            Math.sin(a) * r,
          );
          const fade = Math.min(1, d * 9, (1.45 - d) * 3.5);
          d += (size * 1.05) / R / Math.hypot(1, d * wind);
          if (random(n + 9) < loose * 0.3) continue;
          const shown = size * (1 + (random(n + 21) - 0.5) * loose * 0.9);
          g.font = `${edge ? 400 : 600} ${shown.toFixed(1)}px GeistMonovf, monospace`;
          g.fillStyle = usual(edge ? 0.5 : 0.9, n);
          g.globalAlpha =
            ink * fade * (edge === 0 ? 1 : edge === 1 ? 0.7 : 0.4);
          g.fillText(
            glyphs[
              (n * 7 + Math.floor(t * 0.5 + random(n) * 20)) % glyphs.length
            ],
            x,
            y,
          );
        }
      }
    // A few loose ones between the arms
    g.font = `400 ${(big * 0.6).toFixed(1)}px GeistMonovf, monospace`;
    for (let i = 0; i < extra; i++) {
      const s = scatter(i, t, extra);
      const [x, y] = p(s[0] * 1.05, s[1], s[2] * 1.05);
      g.fillStyle = BLUE;
      g.globalAlpha = (0.25 + loose * 0.3) * Math.min(1, s[3] * 6);
      g.fillText(glyphs[(i * 5 + Math.floor(t * 0.3)) % glyphs.length], x, y);
    }
  };
const scatter = spiral({ core: 0.04 });

export const galaxies: Record<string, Look> = {
  Spiral: { place: spiral({ core: 0.07 }), stars: 8500 },
  "Three arms": { place: spiral({ arms: 3, wind: 3.4, loose: 0.16 }) },
  "Two arms": { place: two, stars: 8500, tip: 0.85 },
  Pinwheel: {
    place: spiral({ arms: 7, wind: 2, loose: 0.055, core: 0.08, reach: 1.35 }),
    stars: 8500,
    tip: 1.0,
    speed: 1.6,
  },
  Barred: {
    stars: 8500,
    tip: 0.95,
    place(i, t) {
      if (i % 10 < 3) {
        const k = bell(i + 1) * 0.2;
        return [
          Math.max(-0.5, Math.min(0.5, k * 1.25)),
          bell(i + 2) * 0.05,
          bell(i + 3) * 0.06,
          0.9,
        ];
      }
      const u = (random(i + 1) + t * 0.0035) % 1;
      const d = 0.46 + u ** 0.85 * 0.95;
      const off = bell(i + 4) * 0.12;
      const a = (i % 2) * Math.PI + (d - 0.46) * 3.5 + off;
      return [
        Math.cos(a) * d,
        bell(i + 5) * 0.02,
        Math.sin(a) * d,
        Math.max(0.12, 1 - Math.abs(off) * 3) *
          Math.min(1, u * 14, (1 - u) * 8),
      ];
    },
  },
  Halo: {
    stars: 8500,
    tip: 0.8,
    place(i) {
      const a = random(i + 1) * TAU;
      if (i % 10 < 3) {
        const r = Math.abs(bell(i + 2)) * 0.2;
        return [Math.cos(a) * r, bell(i + 3) * 0.13, Math.sin(a) * r, 0.95 - r];
      }
      const off = bell(i + 4);
      const d = 1.08 + off * 0.1 + 0.03 * Math.sin(a * 5);
      return [
        Math.cos(a) * d,
        bell(i + 5) * 0.025,
        Math.sin(a) * d,
        Math.max(0.15, 0.95 - Math.abs(off) * 0.4) *
          (0.65 + 0.35 * Math.sin(a * 3)),
      ];
    },
  },
  "Edge-on": {
    stars: 9500,
    tip: 0.13,
    roll: -0.42,
    scale: 1.12,
    place(i, t, n) {
      if (i % 10 < 3) {
        const [a, b] = [bell(i + 1), bell(i + 2)];
        return [a * 0.19, bell(i + 3) * 0.14, b * 0.19, 0.8];
      }
      const s = spiral({ arms: 4, wind: 2, loose: 0.3 })(i, t, n);
      return [s[0], bell(i + 6) * 0.02, s[2], s[3]];
    },
  },
  "Face-on": {
    place: spiral({ core: 0.1, reach: 1.2 }),
    stars: 8500,
    tip: 1.5,
    roll: 0,
  },
  "Close up": {
    place: packed(0.08),
    stars: 20000,
    phone: 11500,
    solid: 0.25,
    // Darker than usual, to hold its own above the cards
    ink: (v, i) => {
      if (v > 0.8) return random(i + 70) < 0.5 ? NAVY : "#3459e0";
      return i % 9 === 0 ? NAVY : i % 3 ? BLUE : "#3459e0";
    },
    tip: 0.7,
    scale: 2.15,
    x: 0.83,
    y: 0.56,
    size: 1.15,
    speed: 0.6,
  },
  Dense: { place: fine, stars: 20000, size: 0.72, tip: 0.8 },
  Stars: {
    place: spiral({ core: 0.06 }),
    stars: 900,
    draw(g, p, t) {
      for (let i = 0; i < 900; i++) {
        const s = this.place(i, t, 900);
        const [x, y, near] = p(s[0], s[1], s[2]);
        const big = random(i + 11) ** 5;
        const blink = 0.72 + 0.28 * Math.sin(t * (0.8 + random(i) * 1.6) + i);
        const r = (1 + big * 5.5) * (0.6 + near * 0.6) * blink;
        g.fillStyle = usual(s[3], i);
        g.globalAlpha = Math.min(1, 0.25 + s[3]) * Math.min(1, s[3] * 6);
        g.beginPath();
        g.arc(x, y, r, 0, TAU);
        g.fill();
      }
    },
  },
  Ordered: {
    stars: 0,
    place: base,
    tip: 0.95,
    draw(g, p, t) {
      // Dots on neat rings, which swell where an arm passes
      for (let r = 0; r < 40; r++) {
        const d = 0.07 + r * 0.033;
        const n = Math.round(d * 190);
        for (let j = 0; j < n; j++) {
          const a = (j / n) * TAU;
          const wave = 0.5 + 0.5 * Math.cos(count * (a - d * winding()));
          const v =
            wave ** 2.2 * Math.min(1, (1.4 - d) * 2.4) + Math.exp(-d * 9);
          const [x, y, near] = p(
            Math.cos(a) * d,
            Math.sin(d * 8 - t) * 0.012,
            Math.sin(a) * d,
          );
          const s = 0.7 + v * 3.4 * (0.65 + near * 0.5);
          g.fillStyle = v > 0.8 ? NAVY : v > 0.3 ? BLUE : "#8ba7ff";
          g.globalAlpha = 0.35 + Math.min(0.65, v);
          g.beginPath();
          g.arc(x, y, s / 1.7, 0, TAU);
          g.fill();
        }
      }
    },
  },
  Threads: {
    place: base,
    speed: 1.5,
    draw(g, p, t) {
      g.lineCap = "round";
      for (let i = 0; i < 1250; i++) {
        const s = base(i, t, 1250);
        const d = Math.hypot(s[0], s[2]);
        const a = Math.atan2(s[2], s[0]);
        const len = (0.07 + random(i + 21) * 0.24) / (d + 0.22);
        g.beginPath();
        for (let k = 0; k <= 7; k++) {
          const b = a + (k / 7) * len;
          const e = d + (k / 7) * len * 0.1;
          const [x, y] = p(Math.cos(b) * e, s[1], Math.sin(b) * e);
          g.lineTo(x, y);
        }
        g.strokeStyle = usual(s[3], i);
        g.globalAlpha = 0.2 * Math.min(1, s[3] * 5) + s[3] * 0.65;
        g.lineWidth = 0.7 + s[3] * 0.9;
        g.stroke();
      }
    },
  },
  Orbits: {
    place: base,
    tip: 0.95,
    draw(g, p) {
      // Each orbit is a circle with one soft corner per arm, turned a little more
      // than the last. The arms appear where the lines crowd.
      for (let r = 0; r < 66; r++) {
        const d = 0.04 + r * 0.0205;
        const turn = d * winding() * 0.8;
        g.beginPath();
        for (let k = 0; k <= 130; k++) {
          const a = (k / 130) * TAU;
          const e = d * (1 + (0.3 / count) * Math.cos(count * (a - turn)));
          const [x, y] = p(Math.cos(a) * e, 0, Math.sin(a) * e);
          g.lineTo(x, y);
        }
        g.strokeStyle = r < 12 ? NAVY : r % 5 ? BLUE : VIOLET;
        g.globalAlpha = 0.75 - (r / 66) * 0.3;
        g.lineWidth = 1.05;
        g.stroke();
      }
    },
  },
  Constellation: {
    place: base,
    speed: 0.7,
    draw(g, p, t) {
      const { sky, joins } = constellation();
      const at = sky.map((s) => p(s[0], s[1], s[2]));
      g.lineWidth = 0.9;
      g.strokeStyle = BLUE;
      joins.forEach(([a, b], k) => {
        g.globalAlpha = 0.3 + 0.45 * Math.max(0, Math.sin(t * 0.8 + k * 0.05));
        g.beginPath();
        g.moveTo(at[a][0], at[a][1]);
        g.lineTo(at[b][0], at[b][1]);
        g.stroke();
      });
      g.globalAlpha = 1;
      at.forEach(([x, y, near], i) => {
        g.fillStyle = usual(sky[i][3], i);
        g.beginPath();
        g.arc(x, y, (1.1 + random(i) ** 4 * 3) * (0.7 + near * 0.5), 0, TAU);
        g.fill();
      });
    },
  },
  Code: {
    place: spiral({ core: 0.04 }),
    draw(g, p, t, R) {
      const glyphs = "{}[]()<>/=;:+*&|!?#01";
      const sizes = [9, 11, 13, 15].map((s) => (s * Math.max(R, 190)) / 330);
      g.textAlign = "center";
      sizes.forEach((size, q) => {
        g.font = `500 ${size}px GeistMonovf, monospace`;
        for (let i = q; i < 1500; i += 4) {
          const s = this.place(i >> 0, t, 1500);
          const [x, y] = p(s[0], s[1], s[2]);
          g.fillStyle = usual(s[3], i);
          g.globalAlpha =
            Math.min(1, 0.15 + s[3] * 0.85) * Math.min(1, s[3] * 6);
          g.fillText(
            glyphs[
              (i * 7 + Math.floor(t * 0.4 + random(i) * 20)) % glyphs.length
            ],
            x,
            y,
          );
        }
      });
    },
  },
  // Code written along the arms, so the spiral reads all the way in
  "Code spiral": {
    place: scatter,
    // Tilted away, like the other galaxies
    tip: 0.6,
    roll: -0.5,
    draw: codeArms(0),
  },
  // Between Code spiral and Code
  "Code spiral loose": {
    place: scatter,
    tip: 0.6,
    roll: -0.5,
    draw: codeArms(0.45),
  },
  Nebula: {
    place: spiral({ core: 0.1 }),
    stars: 7000,
    tip: 0.85,
    before(g, p, _t, R) {
      // Soft clouds along the arms, under the stars
      for (let i = 0; i < 88; i++) {
        const d = 0.06 + (Math.floor(i / count) / (88 / count)) * 1.2;
        const a = (i % count) * (TAU / count) + d * winding() + bell(i) * 0.1;
        const [x, y] = p(Math.cos(a) * d, 0, Math.sin(a) * d);
        const r = R * (0.14 + random(i + 4) * 0.16);
        const f = g.createRadialGradient(x, y, 0, x, y, r);
        const c = i % 5 < 2 ? "150,124,255" : "81,122,255";
        f.addColorStop(0, `rgba(${c},.13)`);
        f.addColorStop(1, `rgba(${c},0)`);
        g.fillStyle = f;
        g.fillRect(x - r, y - r, r * 2, r * 2);
      }
    },
  },
  Violet: {
    place: spiral({ core: 0.12 }),
    stars: 9500,
    size: 1.1,
    ink: (_v, i, d) => {
      const k = d + (random(i + 40) - 0.5) * 0.35;
      return k < 0.2
        ? "#5b2fd6"
        : k < 0.48
          ? "#8a5cf6"
          : k < 0.78
            ? "#6f78fb"
            : k < 1.1
              ? BLUE
              : "#2c4cc4";
    },
  },
  Warped: {
    place(i, t, n) {
      const s = spiral({ core: 0.07 })(i, t, n);
      const d = Math.hypot(s[0], s[2]);
      const a = Math.atan2(s[2], s[0]);
      return [
        s[0],
        s[1] +
          0.31 * d * d * Math.sin(a * 2 + 0.6) +
          0.05 * Math.sin(d * 9 - t * 0.6),
        s[2],
        s[3],
      ];
    },
    stars: 9000,
    tip: 0.5,
    scale: 1.05,
  },
  Collision: {
    stars: 10000,
    tip: 1.1,
    speed: 0,
    scale: 1.05,
    place(i, t, n) {
      const b = i % 5 > 2;
      const s = turned(
        spiral({ arms: 2, wind: b ? 3.2 : 3.8, loose: 0.13, core: 0.15 })(
          i,
          t,
          n,
        ),
        t * (b ? -0.11 : 0.09),
      );
      const d = Math.hypot(s[0], s[2]);
      const round = t * 0.1 + (b ? Math.PI : 0);
      const gap = 0.64 + 0.14 * Math.sin(t * 0.14);
      const at = [
        Math.cos(round) * gap * (b ? 1.15 : 0.8),
        b ? 0.08 : -0.08,
        Math.sin(round) * gap * (b ? 1.15 : 0.8),
      ];
      // Outer stars are pulled into a tail behind each galaxy
      const pull = Math.max(0, d - 0.75) ** 1.6 * 0.9;
      const r = tilt(s, b ? 0.75 : -0.2, b ? 0.5 : 0.1, b ? 0.52 : 0.68, at);
      return [
        r[0] + Math.sin(round) * pull,
        r[1],
        r[2] - Math.cos(round) * pull,
        r[3],
      ];
    },
  },
  "Black hole": {
    stars: 12000,
    tip: 0.17,
    roll: -0.2,
    speed: 0,
    scale: 1.08,
    place(i, t) {
      const u = random(i + 1);
      const a0 = random(i + 2) * TAU;
      if (i % 10 < 4) {
        // Light bent over and under the hole, always facing you
        const r = 0.455 + Math.abs(bell(i + 3)) * 0.05;
        const a = a0 + t * 0.35;
        const [x, y] = [Math.cos(a) * r, Math.sin(a) * r];
        const [c, s] = [Math.cos(0.17), Math.sin(0.17)];
        return [x, y * c, -y * s, 1 - (r - 0.455) * 4.5];
      }
      const d = 0.55 + u ** 1.5 * 0.95;
      const a = a0 + (t * 0.3) / d ** 1.5;
      const z = Math.sin(a) * d;
      // Hides the part of the disc that passes behind the hole
      const gone = z < 0 && Math.abs(Math.cos(a) * d) < 0.44;
      return [
        Math.cos(a) * d,
        bell(i + 5) * 0.012,
        z,
        gone ? 0 : Math.max(0.15, 0.95 - (d - 0.55) * 0.85),
      ];
    },
  },
  Birth: {
    stars: 8500,
    place(i, t, n) {
      const s = spiral({ core: 0.08 })(i, t, n);
      const c = (t % 22) / 22;
      const k =
        smooth((c * 22 - random(i + 60) * 2.5) / 4.5) -
        smooth((c * 22 - 17 - random(i + 61) * 1.5) / 3);
      const a = random(i + 62) * TAU;
      const h = random(i + 63) * 2 - 1;
      const r = 1.65 * Math.cbrt(random(i + 64));
      const q = Math.sqrt(1 - h * h) * r;
      const swirl = a + (1 - k) * 1.2;
      return [
        Math.cos(swirl) * q * (1 - k) + s[0] * k,
        h * r * 0.85 * (1 - k) + s[1] * k,
        Math.sin(swirl) * q * (1 - k) + s[2] * k,
        0.4 * (1 - k) + s[3] * k,
      ];
    },
  },
  Follow: {
    place: spiral({ core: 0.1 }),
    stars: 8500,
    follow: true,
    tip: 0.9,
  },
  "Deep field": {
    stars: 11000,
    tip: 0,
    roll: 0,
    speed: 0,
    place(i, t, n) {
      if (i % 22 === 0)
        return [
          (random(i) - 0.5) * 3.8,
          (random(i + 1) - 0.5) * 2.5,
          0,
          0.3 + random(i + 2) * 0.4,
        ];
      const f = far[share[Math.floor(random(i + 80) * share.length)]];
      return tilt(turned(f.place(i, t, n), -t * 0.1), f.tip, f.roll, f.k, [
        f.x,
        f.y,
        0,
      ]);
    },
  },
  "My work": {
    place: work,
    stars: 6500,
    tip: 0.95,
    speed: 0.45,
    ink: (v) => (v > 0.8 ? "#8ba7ff" : "#b9c9ff"),
    after(g, p, t, _R, mouse) {
      // One arm for each kind of work, newest nearest the middle
      let best = 22;
      let pick: { m: Made; x: number; y: number } | null = null;
      const spots = made.map((m, i) => {
        const arm = Math.max(0, KINDS.indexOf(m.type));
        const d = 0.2 + m.age * 1.08;
        const a = arm * (TAU / 5) + d * 2.5 + bell(i + 90) * 0.05;
        const [x, y] = p(Math.cos(a) * d, 0, Math.sin(a) * d);
        const gap = Math.hypot(x - mouse.x, y - mouse.y);
        if (gap < best) {
          best = gap;
          pick = { m, x, y };
        }
        return { m, x, y, arm, i };
      });
      const on = (pick as { m: Made } | null)?.m;
      spots.forEach(({ m, x, y, arm, i }) => {
        g.globalAlpha = 1;
        g.fillStyle = [NAVY, BLUE, VIOLET, "#3f93f5", "#2f50cf"][arm];
        g.beginPath();
        g.arc(x, y, m === on ? 8 : 4.2 + Math.sin(t * 1.4 + i) * 0.6, 0, TAU);
        g.fill();
        g.strokeStyle = "#f9fafc";
        g.lineWidth = 1.5;
        g.stroke();
      });
      g.canvas.dispatchEvent(new CustomEvent("pick", { detail: pick }));
    },
  },
  "Close up light": {
    place: spiral({ core: 0.09 }),
    stars: 13000,
    tip: 0.7,
    scale: 2.15,
    x: 0.9,
    y: 0.56,
    phoneY: 0.56,
    size: 1.15,
    speed: 0.6,
  },
};

/** Draws one of the galaxies above. */
// Code spiral loose, slowly drifting in close and back out again
galaxies["Code spiral loose, in and out"] = {
  ...galaxies["Code spiral loose"],
  scale: 2.15,
  x: 0.9,
  y: 0.56,
  from: "Code spiral loose",
  over: 30,
  back: true,
  wait: 12,
};

// Starts as the spiral, then drifts in until it's the close-up
galaxies["Spiral into close up"] = {
  ...galaxies["Close up"],
  from: "Spiral",
  over: 45,
};

/** Only the first galaxy on the page opens with a spin */
let opening = true;

export function galaxy(c: HTMLCanvasElement, name: string) {
  // Spins up from the middle, with the stars sweeping out along the arms
  const intro = opening && !still();
  opening = false;
  const born = performance.now();
  const look = galaxies[name];
  const {
    stars = 7200,
    place,
    tip = 0.72,
    roll = -0.35,
    speed = 1,
    scale = 1,
    size = 1,
    ink = usual,
  } = look;
  const first = look.from ? galaxies[look.from] : look;
  const area = c.closest<HTMLElement>(".hero") ?? c.parentElement!;
  const { mouse, step, move } = burst(area);
  const lean = [0, 0];
  stage(c, (g) => ({
    draw(time, w, h) {
      const t = still() ? 8 : time + 8;
      const narrow = w < 800;
      // How far it has come from the galaxy it started as, eased at both ends
      const done = !look.from
        ? 1
        : look.back && narrow
          ? // On phones it would fill the screen behind the text, so it stays out
            0
          : look.back
            ? (() => {
                const over = look.over ?? 40;
                const wait = look.wait ?? 0;
                const u = (t - 8) % (wait + over * 2);
                return u < wait
                  ? 0
                  : 0.5 - 0.5 * Math.cos(((u - wait) * Math.PI) / over);
              })()
            : Math.min(1, Math.max(0, (t - 11) / (look.over ?? 40)));
      const k = done * done * (3 - 2 * done);
      const mix = (a: number, b: number) => a + (b - a) * k;
      // On phones the galaxy runs off both sides, behind the text. One that's
      // off centre is a close-up, so it's larger still.
      const where = (l: Look) => {
        const close = l.x !== undefined;
        const s = l.scale ?? 1;
        return [
          narrow
            ? Math.min(w * 0.74, h * 0.54) * (close ? 1.55 : Math.min(1, s))
            : Math.min(w * 0.283, h * 0.48) * s,
          // On wide screens it stays beside the text, not out at the window's edge
          narrow
            ? w * (close ? 0.82 : 0.56)
            : w / 2 + ((l.x ?? 0.71) - 0.5) * Math.min(w, 1600),
          h * (narrow ? l.phoneY ?? (close ? 0.42 : 0.48) : l.y ?? 0.5),
        ];
      };
      const [r0, x0, y0] = where(first);
      const [r1, x1, y1] = where(look);
      const e = intro ? Math.min(1, (performance.now() - born) / 2800) : 1;
      const open = 1 - (1 - e) ** 3;
      const R = mix(r0, r1) * (0.8 + 0.2 * open);
      const cx = mix(x0, x1);
      const cy = mix(y0, y1);
      if (look.follow) {
        const there = mouse.x > -1e3;
        const to = there
          ? [(mouse.x / w - 0.5) * 1.7, (mouse.y / h - 0.5) * 1.5]
          : [Math.sin(t * 0.25) * 0.5, Math.cos(t * 0.2) * 0.35];
        lean[0] += (to[0] - lean[0]) * 0.05;
        lean[1] += (to[1] - lean[1]) * 0.05;
      }
      step(t);
      const turnBy = mix(first.speed ?? 1, speed);
      const sway = speed && !look.follow ? Math.sin(t * 0.12) * 0.07 : 0;
      const [cs, ss] = [
        Math.cos(-t * 0.075 * turnBy - (1 - open) * 1.6),
        Math.sin(-t * 0.075 * turnBy - (1 - open) * 1.6),
      ];
      const lean2 = mix(first.tip ?? 0.72, tip) + sway + lean[1];
      const [ct, st] = [Math.cos(lean2), Math.sin(lean2)];
      const [cr, sr] = [
        Math.cos(roll + lean[0] * 0.5),
        Math.sin(roll + lean[0] * 0.5),
      ];
      const [cy2, sy2] = [Math.cos(lean[0]), Math.sin(lean[0])];
      const p: Project = (x, y, z) => {
        const x1 = x * cs + z * ss;
        const z1 = -x * ss + z * cs;
        const y2 = y * ct - z1 * st;
        const z2 = y * st + z1 * ct;
        const x3 = x1 * cy2 + z2 * sy2;
        const z3 = -x1 * sy2 + z2 * cy2;
        const f = 3.8 / (3.8 - z3);
        const sx = cx + (x3 * cr - y2 * sr) * f * R;
        const sy = cy - (x3 * sr + y2 * cr) * f * R;
        const [mx, my] = move(sx, sy, x, z);
        return [mx, my, Math.min(1, Math.max(0, (z3 + 1.2) / 2.4)), f];
      };
      g.clearRect(0, 0, w, h);
      g.globalAlpha = 1;
      look.before?.(g, p, t, R);
      if (look.draw) look.draw(g, p, t, R);
      else {
        const phone = w < 560;
        const bold =
          Math.min(phone ? 1.05 : 1.5, Math.max(1, R / 250)) *
          (phone ? 1 : mix(first.size ?? 1, size));
        // Phones need fewer stars to look as full
        const many = (l: Look) => {
          const n = l.stars ?? 7200;
          return phone ? l.phone ?? Math.min(n, 8500) : n;
        };
        const shown = Math.round(mix(many(first), many(look)));
        const solid = mix(first.solid ?? 0, look.solid ?? 0);
        const before = first.ink ?? usual;
        let last = "";
        for (let i = 0; i < shown; i++) {
          const s = place(i, t, stars);
          if (s[3] < 0.02) continue;
          const [x, y, near] = p(s[0], s[1], s[2]);
          if (x < -5 || y < -5 || x > w + 5 || y > h + 5) continue;
          const colour = (k < 1 && random(i + 5) >= k ? before : ink)(
            s[3],
            i,
            Math.hypot(s[0], s[2]),
          );
          if (colour !== last) g.fillStyle = last = colour;
          // While it opens, only the stars the sweep has reached show
          const reached =
            open < 1
              ? Math.min(
                  1,
                  Math.max(0, (open * 1.8 - Math.hypot(s[0], s[2])) / 0.3),
                )
              : 1;
          if (!reached) continue;
          g.globalAlpha =
            reached *
            Math.min(
              1,
              s[3] * 8,
              solid +
                (1 - solid) * (0.12 + (0.2 + 0.8 * s[3]) * (0.4 + 0.6 * near)),
            );
          const q = (0.9 + near * 1.35) * bold;
          g.fillRect(x, y, q, q);
        }
      }
      g.globalAlpha = 1;
      look.after?.(g, p, t, R, mouse);
    },
  }));
}
