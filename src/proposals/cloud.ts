import { pointer, stage, still } from "./stage";

// Every shape uses the same dots, so any shape can turn into any other
const ROWS = 80;
const COLS = 90;
const N = ROWS * COLS;
const TAU = Math.PI * 2;

const random = (n: number) => {
  const v = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return v - Math.floor(v);
};
const r1 = Float32Array.from({ length: N }, (_, i) => random(i));
const r2 = Float32Array.from({ length: N }, (_, i) => random(i + 9999));
const r3 = Float32Array.from({ length: N }, (_, i) => random(i + 31337));
/** Bell-curve random number from two even ones */
const bell = (a: number, b: number) =>
  Math.sqrt(-2 * Math.log(a + 1e-6)) * Math.cos(TAU * b);

/** x, y (up), z (towards you), and how strong the dot is, from 0 to 1 */
type Dot = [number, number, number, number];
type Shape = {
  at: (i: number, t: number) => Dot;
  /** How the whole shape is turned: around the vertical, then tipped forward */
  view: (t: number) => [spin: number, tip: number, roll: number];
  scale?: number;
};

/** A path that never repeats, from Lorenz's weather equations */
const lorenz = (() => {
  const M = 16000;
  const p = new Float32Array(M * 3);
  let [x, y, z] = [1, 1, 20];
  for (let i = -800; i < M; i++) {
    const d = 0.0042;
    const dx = 10 * (y - x);
    const dy = x * (28 - z) - y;
    const dz = x * y - (8 / 3) * z;
    x += dx * d;
    y += dy * d;
    z += dz * d;
    if (i >= 0) p.set([x / 16.5, (z - 25) / 21, y / 30], i * 3);
  }
  return p;
})();

/** Evenly scattered dots inside the three pieces of the logo */
const logo = () => {
  const path = new Path2D(
    "M0 0A39 35 0 0 1 39 35V60A20 20 0 0 0 19 80H0ZM43 43V35A39 35 0 0 1 82 0V29A14 14 0 0 1 68 43ZM43 47H65.5A16.5 16.5 0 0 1 65.5 80H43Z",
  );
  const g = document.createElement("canvas").getContext("2d")!;
  const spots: [number, number][] = [];
  for (let y = 0.5; y < 80; y += 0.86)
    for (let x = 0.5; x < 82; x += 0.86)
      if (g.isPointInPath(path, x, y))
        spots.push([(x - 41) / 44, (40 - y) / 44]);
  return spots;
};
let logoSpots: [number, number][] | undefined;

const grid = (i: number) =>
  [Math.floor(i / COLS) / ROWS, (i % COLS) / COLS] as const;

export const shapes: Record<string, Shape> = {
  globe: {
    at(i, t) {
      const y = 1 - (2 * (i + 0.5)) / N;
      const r = Math.sqrt(1 - y * y);
      const a = i * 2.399963;
      const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
      const w =
        Math.sin(x * 4 + t * 0.5) +
        Math.sin(y * 5 - t * 0.4) +
        Math.sin(z * 4.5 + x * 2);
      const k = 1 + w * 0.035;
      return [
        x * k,
        y * k,
        z * k,
        Math.min(1, Math.max(0.12, 0.45 + w * 0.35)),
      ];
    },
    view: (t) => [t * 0.16, 0.35, -0.25],
    scale: 0.98,
  },
  torus: {
    at(i, t) {
      const [u, v] = grid(i);
      const a = u * TAU;
      const b = v * TAU + a * 2 + t * 0.35;
      const r = 0.36 + 0.07 * Math.sin(a * 3 - t * 0.6);
      const q = 0.82 + Math.cos(b) * r;
      return [
        Math.cos(a) * q,
        Math.sin(b) * r,
        Math.sin(a) * q,
        0.5 + 0.5 * Math.sin(a * 2 + t * 0.4),
      ];
    },
    view: (t) => [t * 0.1, 0.85 + Math.sin(t * 0.17) * 0.2, -0.35],
  },
  ocean: {
    at(i, t) {
      const [u, v] = grid(i);
      const x = (v - 0.5) * 3.5;
      const z = (u - 0.5) * 2.7;
      const y =
        0.17 * Math.sin(x * 2.1 + t * 0.7) +
        0.13 * Math.sin(z * 3.2 - t * 0.55 + x) +
        0.07 * Math.sin(x * 5 - z * 3 + t);
      return [x, y, z, Math.min(1, Math.max(0.08, 0.42 + y * 2.1))];
    },
    view: () => [0.42, 0.52, -0.08],
    scale: 0.95,
  },
  helix: {
    at(i, t) {
      const rung = i % 9 < 2;
      const strand = i % 2;
      const n = 26;
      let y = r1[i] * 2.7 - 1.35;
      if (rung) y = (Math.floor(r1[i] * n) / n) * 2.7 - 1.3;
      const a = y * 3.3 + t * 0.5 + strand * Math.PI;
      const across = rung ? r2[i] * 2 - 1 : 1;
      const fat = rung ? 0.012 : 0.055;
      return [
        Math.cos(a) * 0.5 * across + bell(r2[i], r3[i]) * fat,
        y + (rung ? 0 : bell(r3[i], r2[i]) * 0.03),
        Math.sin(a) * 0.5 * across + bell(r3[i], r1[i]) * fat,
        rung ? 0.35 : 0.5 + strand * 0.5,
      ];
    },
    view: () => [0, 0.15, -0.62],
  },
  galaxy: {
    at(i, t) {
      const d = r1[i] ** 0.72 * 1.4;
      const arm = (i % 4) * (TAU / 4);
      const loose = bell(r2[i], r3[i]) * (0.125 + 0.06 / (d + 0.2));
      const a = arm + d * 3.1 + loose - t * 0.1;
      const lift = bell(r3[i], r2[i]) * 0.11 * Math.exp(-d * 1.7);
      return [
        Math.cos(a) * d,
        lift,
        Math.sin(a) * d,
        Math.max(0.15, 1 - Math.abs(loose) * 2.4),
      ];
    },
    view: (t) => [0, 0.72 + Math.sin(t * 0.12) * 0.12, -0.35],
    scale: 1.03,
  },
  sunflower: {
    at(i, t) {
      const r = Math.sqrt((i + 0.5) / N) * 1.18;
      // The tiniest change to the angle rearranges the whole pattern
      const a = i * (2.399963 + 0.0011 * Math.sin(t * 0.11)) + t * 0.04;
      const w = Math.sin(r * 11 - t * 1.1);
      return [
        Math.cos(a) * r,
        Math.sin(a) * r,
        0.1 * w + 0.35 * (0.7 - r * r),
        0.5 + w * 0.45,
      ];
    },
    view: (t) => [Math.sin(t * 0.2) * 0.3 - 0.35, 0.3, 0],
  },
  butterfly: {
    at(i, t) {
      const M = lorenz.length / 3 - 1;
      const s = (i * 2 + t * 26) % M;
      const k = Math.floor(s);
      const f = s - k;
      const p = (q: number) =>
        lorenz[k * 3 + q] * (1 - f) + lorenz[k * 3 + 3 + q] * f;
      return [p(0), p(1), p(2), 0.3 + 0.7 * ((i % 1200) / 1200)];
    },
    view: (t) => [Math.sin(t * 0.16) * 0.7, 0.12, -0.16],
  },
  vortex: {
    at(i, t) {
      const [u, v] = grid(i);
      const h = u;
      const r = 0.07 + h ** 1.9 * 1.12;
      const a = v * TAU + h * 3.5 + (t * 0.3) / (r + 0.28);
      const wob = (1 - h) * 0.16;
      return [
        Math.cos(a) * r + Math.sin(t * 0.5 + h * 4) * wob,
        h * 1.75 - 0.95,
        Math.sin(a) * r + Math.cos(t * 0.4 + h * 4) * wob,
        0.5 + 0.5 * Math.sin(a * 2 - h * 5),
      ];
    },
    view: () => [0, 0.42, -0.22],
  },
  mobius: {
    at(i, t) {
      const [u, v] = grid(i);
      const a = u * TAU;
      const w = (v - 0.5) * 0.95;
      const half = a / 2 + t * 0.16;
      const q = 0.88 + w * Math.cos(half);
      return [
        Math.cos(a) * q,
        w * Math.sin(half),
        Math.sin(a) * q,
        0.25 + 0.75 * v,
      ];
    },
    view: (t) => [t * 0.07, 0.75, -0.4],
  },
  knot: {
    at(i, t) {
      const [u, v] = grid(i);
      const at = (s: number) => [
        (Math.sin(s) + 2 * Math.sin(2 * s)) / 2.75,
        (Math.cos(s) - 2 * Math.cos(2 * s)) / 2.75,
        -Math.sin(3 * s) / 2.4,
      ];
      const s = (u + v / ROWS) * TAU;
      const p = at(s);
      const q = at(s + 0.01);
      const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
      const l = Math.hypot(...d);
      const [tx, ty, tz] = d.map((n) => n / l);
      // Two directions at right angles to the rope
      const m = Math.hypot(tx, ty) || 1;
      const [ax, ay] = [-ty / m, tx / m];
      const [bx, by, bz] = [-ay * tz, ax * tz, ay * tx - ax * ty];
      const b = v * TAU * 4 + t * 0.6;
      const [cb, sb] = [Math.cos(b) * 0.17, Math.sin(b) * 0.17];
      return [
        p[0] + ax * cb + bx * sb,
        p[1] + ay * cb + by * sb,
        p[2] - bz * sb,
        0.5 + 0.5 * Math.sin(s * 2 - t * 0.7),
      ];
    },
    view: (t) => [Math.sin(t * 0.2) * 0.6, 0.2, t * 0.06],
  },
  flock: {
    at(i, t) {
      const k = (r1[i] - 0.5) * 2.5;
      const thick = 0.3 * Math.exp(-k * k * 0.75) + 0.035;
      const late = t * 0.45 - k * 0.9;
      const a = bell(r2[i], r3[i]) * thick;
      const b = bell(r3[i], r2[i]) * thick;
      const turn = k * 1.6 + t * 0.35;
      return [
        k + 0.2 * Math.sin(late * 1.3) + 0.05 * Math.sin(t + r3[i] * TAU),
        0.42 * Math.sin(late) + a * Math.cos(turn) - b * 0.4 * Math.sin(turn),
        0.38 * Math.cos(late * 0.8) +
          a * Math.sin(turn) +
          b * 0.4 * Math.cos(turn),
        0.35 + 0.65 * r2[i],
      ];
    },
    view: (t) => [Math.sin(t * 0.1) * 0.35, 0.15, -0.32],
  },
  logo: {
    at(i, t) {
      logoSpots ??= logo();
      const n = logoSpots.length;
      const [x, y] = logoSpots[(i * 7) % n];
      const w = Math.sin(x * 3.2 + y * 2 - t * 0.9);
      return [
        x,
        y,
        (Math.floor(i / n) % 2 ? -0.1 : 0.1) + w * 0.07,
        0.72 + w * 0.2,
      ];
    },
    view: (t) => [Math.sin(t * 0.35) * 0.38, 0.04, 0],
    scale: 0.94,
  },
};

const TOUR = [
  "torus",
  "galaxy",
  "knot",
  "globe",
  "mobius",
  "sunflower",
  "vortex",
];

/** Draws a shape in dots and returns a function to turn it into another one. */
export function cloud(c: HTMLCanvasElement, first: string) {
  const tour = first === "shapeshift";
  let name = tour ? TOUR[0] : first;
  let changed = -9;
  let step = 0;
  // Where each dot is, and where it was when the shape last changed
  const now = new Float32Array(N * 4);
  const was = new Float32Array(N * 4);
  const mouse = pointer(c.closest<HTMLElement>(".hero") ?? c.parentElement!);
  const turn = (to: string) => {
    if (to === name) return;
    was.set(now);
    name = to;
    changed = performance.now() / 1000;
  };
  stage(c, (g) => ({
    draw(time, w, h) {
      const t = still() ? 12 : time + 12;
      if (tour && !still() && time - changed > 6.5 && time > 5) {
        turn(TOUR[++step % TOUR.length]);
      }
      const { at, view, scale = 1 } = shapes[name];
      const [spin, tip, roll] = view(t);
      const [cs, ss] = [Math.cos(spin), Math.sin(spin)];
      const [ct, st] = [Math.cos(tip), Math.sin(tip)];
      const [cr, sr] = [Math.cos(roll), Math.sin(roll)];
      const narrow = w < 800;
      const R = (narrow ? w * 0.41 : Math.min(w * 0.275, h * 0.41)) * scale;
      const cx = w * (narrow ? 0.54 : 0.71);
      const cy = narrow ? Math.min(h * 0.27, 235) : h * 0.47;
      const bold = Math.min(1.5, Math.max(1, R / 250));
      const age = still() ? 9 : time - changed;
      const inks = ["#14226b", "#3459e0", "#517aff", "#8568f5"];
      g.clearRect(0, 0, w, h);
      let ink = -1;
      for (let i = 0; i < N; i++) {
        const p = at(i, t);
        const x1 = p[0] * cs + p[2] * ss;
        const z1 = -p[0] * ss + p[2] * cs;
        const y2 = p[1] * ct - z1 * st;
        const o = i * 4;
        let x = x1 * cr - y2 * sr;
        let y = x1 * sr + y2 * cr;
        let z = p[1] * st + z1 * ct;
        let v = p[3];
        if (age < 2.4) {
          const k = Math.min(1, Math.max(0, (age - r3[i] * 0.7) / 1.5));
          const e = k * k * k * (k * (k * 6 - 15) + 10);
          x = was[o] + (x - was[o]) * e;
          y = was[o + 1] + (y - was[o + 1]) * e;
          z = was[o + 2] + (z - was[o + 2]) * e;
          v = was[o + 3] + (v - was[o + 3]) * e;
        }
        now[o] = x;
        now[o + 1] = y;
        now[o + 2] = z;
        now[o + 3] = v;
        const f = 3.6 / (3.6 - z);
        let sx = cx + x * f * R;
        let sy = cy - y * f * R;
        const mx = sx - mouse.x;
        const my = sy - mouse.y;
        const m = mx * mx + my * my;
        if (m < 12100 && m > 1) {
          const d = Math.sqrt(m);
          const push = (1 - d / 110) ** 2 * 34;
          sx += (mx / d) * push;
          sy += (my / d) * push;
        }
        const near = Math.min(1, Math.max(0, (z + 1.15) / 2.3));
        const next = v > 0.86 ? 0 : i % 7 === 0 ? 3 : near > 0.6 ? 1 : 2;
        if (next !== ink) g.fillStyle = inks[(ink = next)];
        g.globalAlpha = Math.min(
          1,
          0.1 + (0.2 + 0.8 * v) * (0.22 + 0.78 * near),
        );
        const s = (0.9 + near * 1.35) * bold;
        g.fillRect(sx, sy, s, s);
      }
      g.globalAlpha = 1;
    },
  }));
  return turn;
}
