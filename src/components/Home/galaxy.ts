import { burst } from "./burst";
import { inks, marks, pieces } from "./marks";
import { stage, still } from "./stage";

const TAU = Math.PI * 2;
const random = (n: number) => {
  const v = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return v - Math.floor(v);
};
const bell = (n: number) =>
  Math.sqrt(-2 * Math.log(random(n) + 1e-6)) * Math.cos(TAU * random(n + 0.5));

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
  /** Starts as this other galaxy and slowly becomes this one */
  from?: string;
  /** How many seconds that takes */
  over?: number;
  /** Goes back to the first galaxy afterwards, and round again */
  back?: boolean;
  /** Seconds it stays as the first galaxy before each trip in */
  wait?: number;
  /** Draws each star as one of the logo's shapes, this many times as big */
  shapes?: number;
  /** Draws instead of dots */
  draw?: (g: Ctx, p: Project, t: number, R: number) => void;
};

/** How many arms to draw, for galaxies that don't fix their own number */
const count = 4;
/** Fewer arms wind tighter and are fluffier, so the space stays filled */
const winding = () => 2 + 4.4 / count;
const fluff = () => 0.04 + 0.35 / count;

type Arms = {
  /** Share of stars in the round middle */
  core?: number;
  reach?: number;
};
/** A spiral. Stars drift out along the arms, so it can run forever. */
const spiral =
  ({ core = 0, reach = 1.4 }: Arms = {}): Place =>
  (i, t) => {
    const n = count;
    const soft = fluff();
    if (random(i + 0.1) < core) {
      const r = Math.abs(bell(i + 3)) * 0.16;
      const a = random(i + 5) * TAU;
      return [Math.cos(a) * r, bell(i + 7) * 0.085, Math.sin(a) * r, 0.95 - r];
    }
    const u = (random(i + 1) + t * 0.0035) % 1;
    const d = u ** 0.72 * reach;
    const off = bell(i + 2) * (soft + (soft * 0.5) / (d + 0.2));
    const a = (i % n) * (TAU / n) + d * winding() + off;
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

const TILE_NAVY = inks.navy;
const TINT = inks.tint;

/**
 * Which of the home page's marks a star is drawn as. Each star keeps its mark
 * for good, so none changes as it drifts. Most are the blue marks, a few the
 * navy ones and a few the light one. The brand navy is near black, darker than
 * the dots' navy, so only a few stars get it or the middle turns black.
 */
const markOf = (i: number) => {
  const half = random(i + 42) < 0.5;
  if (random(i + 44) < 0.13) return marks[half ? "Engineering" : "Talks"];
  if (random(i + 43) < 0.1) return marks.Games;
  return marks[half ? "Research" : "Writing"];
};
/** Overshoots a little and settles, like the Engineering tiles' turn */
const settle = (u: number) => {
  const c = 1.9;
  return 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2;
};

/** Draws logo shapes. Each one turns a quarter now and then, at its own time. */
const tiler = (g: Ctx, t: number) => {
  const paths = pieces.map((d) => new Path2D(d));
  const base = g.getTransform();
  const every = 14;
  return {
    tile(
      id: number,
      x: number,
      y: number,
      size: number,
      alpha: number,
      ink: string,
      /** Draws this piece upright, as the marks are, instead of any piece turning */
      piece?: number,
    ) {
      g.globalAlpha = alpha;
      g.fillStyle = ink;
      g.setTransform(base);
      g.translate(x - size / 2, y - size / 2);
      g.scale(size, size);
      if (piece !== undefined) return g.fill(paths[piece]);
      const u = (t + random(id + 40) * every) / every;
      const since = (u % 1) * every;
      const turns = Math.floor(u) + Math.floor(random(id + 41) * 4);
      const spin = turns + (since < 0.8 ? settle(since / 0.8) - 1 : 0);
      g.translate(0.5, 0.5);
      g.rotate((spin * Math.PI) / 2);
      g.translate(-0.5, -0.5);
      g.fill(paths[Math.floor(random(id + 42) * 4)]);
    },
    done: () => g.setTransform(base),
  };
};

/**
 * The spiral made of the logo's corner shapes, scattered like the stars of the
 * other galaxies: small ones, many of them, thinning out to the edges.
 */
const shapeStars =
  (stars: number, phoneStars: number, place: Place) =>
  (g: Ctx, p: Project, t: number, R: number) => {
    const w = g.canvas.clientWidth;
    const h = g.canvas.clientHeight;
    const phone = w < 560;
    const n = phone ? phoneStars : stars;
    const { tile, done } = tiler(g, t);
    const big = Math.min(1.5, Math.max(0.85, R / 300)) * (phone ? 3.4 : 4.1);
    for (let i = 0; i < n; i++) {
      const s = place(i, t, n);
      if (s[3] < 0.02) continue;
      // The arms all meet in the middle, so only some of the shapes there show
      const out = Math.hypot(s[0], s[2]);
      if (random(i + 70) > 0.3 + out * 1.6) continue;
      const [x, y, near, f] = p(s[0], s[1], s[2]);
      if (x < -9 || y < -9 || x > w + 9 || y > h + 9) continue;
      // Strong ones are navy and blue, faint ones the light tint
      const pick = random(i + 50);
      const ink =
        s[3] > 0.75
          ? pick < 0.35
            ? TILE_NAVY
            : BLUE
          : s[3] > 0.35
            ? pick < 0.08
              ? TILE_NAVY
              : pick < 0.7
                ? BLUE
                : TINT
            : pick < 0.35
              ? BLUE
              : TINT;
      const size =
        big * f * (0.55 + 0.45 * near) * (0.6 + 0.6 * random(i + 61));
      tile(i, x, y, size, Math.min(1, 0.55 + s[3]), ink);
    }
    done();
  };

/**
 * The spiral laid out in neat rows of the logo's corner shapes, three to an
 * arm, growing towards the edge.
 */
const shapeArms = () => (g: Ctx, p: Project, t: number, R: number) => {
  const phone = g.canvas.clientWidth < 560;
  const big = ((phone ? 20 : 22) * Math.max(R, 190)) / 330;
  const wind = winding();
  const { tile, done } = tiler(g, t);
  let n = 0;
  for (let arm = 0; arm < count; arm++)
    for (let lane = -1; lane <= 1; lane++) {
      const edge = Math.abs(lane);
      // Every row starts and steps together, so the tiles line up across the arm
      let d = 0.1;
      while (d < 1.45) {
        const grow = 0.4 + 0.6 * Math.min(1, d / 1.1);
        const size = big * grow;
        // Rows sit a tile apart, so the shapes never overlap
        const a = arm * (TAU / count) + d * wind;
        const r = d + (lane * size * 1.12) / R;
        const [x, y, near, f] = p(Math.cos(a) * r, 0, Math.sin(a) * r);
        // Shrinks away at both ends of the arm, instead of fading
        const ends = Math.min(1, d * 7, (1.45 - d) * 3.2);
        d += (size * 1.12) / R / Math.hypot(1, d * wind);
        // The middle row is mostly navy and blue, the outer rows lighter
        const pick = random(++n + 50);
        const ink =
          edge === 0
            ? pick < 0.32
              ? TILE_NAVY
              : BLUE
            : pick < 0.1
              ? TILE_NAVY
              : pick < 0.55
                ? BLUE
                : TINT;
        tile(n, x, y, size * ends * f * (0.92 + near * 0.16), 1, ink);
      }
    }
  done();
};

/**
 * The galaxies the header can show. Close up is the usual one, and Close up
 * light is for phones. The code spirals are behind the CODE_GALAXY setting.
 */
export const galaxies: Record<string, Look> = {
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
  "Code spiral": {
    place: scatter,
    // Tilted away, like the other galaxies
    tip: 0.6,
    roll: -0.5,
    draw: codeArms(0),
  },
  // The same with the characters scattered a little
  "Code spiral loose": {
    place: scatter,
    tip: 0.6,
    roll: -0.5,
    draw: codeArms(0.45),
  },
  // The spiral made of the Engineering page's shapes, scattered like stars
  // As close as Close up, but nearer the middle, with longer arms
  Shapes: {
    place: scatter,
    // Arms reach further than the star galaxies', out across the left side
    draw: shapeStars(16000, 13000, packed(0.04, 2.05)),
    tip: 0.7,
    scale: 2.1,
    x: 0.7,
    y: 0.56,
    phoneY: 0.56,
    speed: 0.6,
  },
  // The same shapes in neat rows along each arm
  "Shape rows": {
    place: scatter,
    tip: 0.6,
    roll: -0.5,
    draw: shapeArms(),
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

// Code spiral loose, slowly drifting in close and back out again
// The usual header exactly, with each star one of the logo's shapes
galaxies["Close up shapes"] = { ...galaxies["Close up"], shapes: 1.4 };
galaxies["Close up light shapes"] = {
  ...galaxies["Close up light"],
  shapes: 1.4,
};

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

// On phones the galaxy runs off both sides, behind the text. One that's off
// centre is a close-up, so it's larger still.
/** How big a look is on a w by h screen, and where its middle is */
const placeOn = (l: Look, w: number, h: number) => {
  const narrow = w < 800;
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

/** Spins the galaxy, tips it back and rolls it, then puts it on screen */
const projector = (
  cx: number,
  cy: number,
  R: number,
  spin: number,
  tip: number,
  roll: number,
): Project => {
  const [cs, ss] = [Math.cos(spin), Math.sin(spin)];
  const [ct, st] = [Math.cos(tip), Math.sin(tip)];
  const [cr, sr] = [Math.cos(roll), Math.sin(roll)];
  return (x, y, z) => {
    const x1 = x * cs + z * ss;
    const z1 = -x * ss + z * cs;
    const y2 = y * ct - z1 * st;
    const z2 = y * st + z1 * ct;
    const f = 3.8 / (3.8 - z2);
    return [
      cx + (x1 * cr - y2 * sr) * f * R,
      cy - (x1 * sr + y2 * cr) * f * R,
      Math.min(1, Math.max(0, (z2 + 1.2) / 2.4)),
      f,
    ];
  };
};

/** How solid a star is, from how strong it is and how near */
const strength = (v: number, near: number, solid: number) =>
  Math.min(
    1,
    v * 8,
    solid + (1 - solid) * (0.12 + (0.2 + 0.8 * v) * (0.4 + 0.6 * near)),
  );

/** Stars are larger on big screens, up to a point */
const boldness = (R: number, phone: boolean) =>
  Math.min(phone ? 1.05 : 1.5, Math.max(1, R / 250));

/**
 * The stars of a galaxy made of dots, as they are at one moment, for drawing
 * somewhere that can't run the page's script, like the share card.
 */
export function snapshot(name: string, w: number, h: number, t: number) {
  const look = galaxies[name];
  const { stars = 7200, place, ink = usual, speed = 1, size = 1 } = look;
  const [R, cx, cy] = placeOn(look, w, h);
  const view = projector(
    cx,
    cy,
    R,
    -t * 0.075 * speed,
    (look.tip ?? 0.72) + (speed ? Math.sin(t * 0.12) * 0.07 : 0),
    look.roll ?? -0.35,
  );
  const bold = boldness(R, false) * size;
  const dots: {
    x: number;
    y: number;
    size: number;
    alpha: number;
    colour: string;
  }[] = [];
  for (let i = 0; i < stars; i++) {
    const s = place(i, t, stars);
    if (s[3] < 0.02) continue;
    const [x, y, near] = view(s[0], s[1], s[2]);
    if (x < -5 || y < -5 || x > w + 5 || y > h + 5) continue;
    dots.push({
      x,
      y,
      size: (0.9 + near * 1.35) * bold,
      alpha: strength(s[3], near, look.solid ?? 0),
      colour: ink(s[3], i, Math.hypot(s[0], s[2])),
    });
  }
  return dots;
}

/** Only the first galaxy on the page opens with a spin */
let opening = true;

export function galaxy(
  c: HTMLCanvasElement,
  name: string,
  /** Runs after each frame is drawn, to fade parts of it out */
  fade?: (g: CanvasRenderingContext2D, w: number, h: number) => void,
) {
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
    size = 1,
    ink = usual,
  } = look;
  const first = look.from ? galaxies[look.from] : look;
  const area = c.closest<HTMLElement>(".hero") ?? c.parentElement!;
  const { step, move } = burst(area);
  // The galaxy is sized and placed by the header, even when the canvas runs
  // on below it so the spiral can fade out behind what follows
  let frame = 0;
  stage(c, (g) => ({
    setup(_w, h) {
      frame = Math.min(h, area.clientHeight);
    },
    draw(time, w, canvasH) {
      const h = frame || canvasH;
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
      const [r0, x0, y0] = placeOn(first, w, h);
      const [r1, x1, y1] = placeOn(look, w, h);
      const e = intro ? Math.min(1, (performance.now() - born) / 2800) : 1;
      const open = 1 - (1 - e) ** 3;
      const R = mix(r0, r1) * (0.8 + 0.2 * open);
      const cx = mix(x0, x1);
      const cy = mix(y0, y1);
      step(t);
      const turnBy = mix(first.speed ?? 1, speed);
      const sway = speed ? Math.sin(t * 0.12) * 0.07 : 0;
      const view = projector(
        cx,
        cy,
        R,
        -t * 0.075 * turnBy - (1 - open) * 1.6,
        mix(first.tip ?? 0.72, tip) + sway,
        roll,
      );
      const p: Project = (x, y, z) => {
        const [sx, sy, near, f] = view(x, y, z);
        const [mx, my] = move(sx, sy, x, z);
        return [mx, my, near, f];
      };
      g.clearRect(0, 0, w, canvasH);
      g.globalAlpha = 1;
      if (look.draw) look.draw(g, p, t, R);
      else {
        const phone = w < 560;
        const bold =
          boldness(R, phone) * (phone ? 1 : mix(first.size ?? 1, size));
        // Phones need fewer stars to look as full
        const many = (l: Look) => {
          const n = l.stars ?? 7200;
          return phone ? l.phone ?? Math.min(n, 8500) : n;
        };
        const shown = Math.round(mix(many(first), many(look)));
        const solid = mix(first.solid ?? 0, look.solid ?? 0);
        const before = first.ink ?? usual;
        let last = "";
        const shaped = look.shapes ? tiler(g, t) : undefined;
        // Bigger shapes are lighter, so each puts down about as much ink as
        // its dot would, and the galaxy keeps the same weight. The brand blue
        // is lighter than the dots' darker blue, so they get a little more.
        const thin = look.shapes ? Math.min(1, 1.75 / look.shapes ** 2) : 1;
        for (let i = 0; i < shown; i++) {
          const s = place(i, t, stars);
          // Shapes are big enough to see a faint one go, so they fade nearly to nothing
          if (s[3] < (shaped ? 0.004 : 0.02)) continue;
          const [x, y, near] = p(s[0], s[1], s[2]);
          if (x < -5 || y < -5 || x > w + 5 || y > canvasH + 5) continue;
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
          g.globalAlpha = reached * strength(s[3], near, solid);
          const q = (0.9 + near * 1.35) * bold;
          if (shaped) {
            // Shapes are bigger than dots, so the middle thins out. Stars
            // drift outwards, so each fades in as it leaves the middle.
            const keep = 0.32 + Math.hypot(s[0], s[2]) * 1.4 - random(i + 70);
            if (keep <= 0) continue;
            const [piece, mark] = markOf(i);
            shaped.tile(
              i,
              x + q / 2,
              y + q / 2,
              q * look.shapes!,
              g.globalAlpha * thin * Math.min(1, keep / 0.2),
              inks[mark],
              piece,
            );
          } else g.fillRect(x, y, q, q);
        }
        shaped?.done();
      }
      g.globalAlpha = 1;
      fade?.(g, w, canvasH);
    },
  }));
}
