export type Pt = [number, number];

/** SVG path through a polygon with soft, pebble-like corners. */
export function pebble(p: Pt[], soft = 0.4) {
  const mix = (a: Pt, b: Pt, k: number): Pt => [
    a[0] + (b[0] - a[0]) * k,
    a[1] + (b[1] - a[1]) * k,
  ];
  const f = (q: Pt) => `${q[0].toFixed(3)} ${q[1].toFixed(3)}`;
  return (
    p
      .map((v, i) => {
        const before = mix(v, p[(i + p.length - 1) % p.length], soft);
        const after = mix(v, p[(i + 1) % p.length], soft);
        return `${i ? "L" : "M"}${f(before)}Q${f(v)} ${f(after)}`;
      })
      .join("") + "Z"
  );
}

/** Keeps the part of a polygon where n·q <= limit. */
function clip(poly: Pt[], nx: number, ny: number, limit: number) {
  const out: Pt[] = [];
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length];
    const da = a[0] * nx + a[1] * ny - limit;
    const db = b[0] * nx + b[1] * ny - limit;
    if (da <= 0) out.push(a);
    if (da < 0 !== db < 0) {
      const k = da / (da - db);
      out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
    }
  });
  return out;
}

// Light side, then base colour, of each pebble
const LIGHT = [
  ["#7f9dff", "#517aff"],
  ["#e8edff", "#cbd7ff"],
  ["#b3c5ff", "#8ba7ff"],
  ["#f0f3fd", "#e0e7fb"],
  ["#2c429c", "#18266a"],
  ["#d9d2ff", "#b9adff"],
  ["#cfdbff", "#a9bfff"],
];
const DEEP = [
  ["#7f9dff", "#517aff"],
  ["#3450b5", "#263e9b"],
  ["#c8d5ff", "#9db5ff"],
  ["#283d8f", "#20327c"],
  ["#c9c0ff", "#a596ff"],
];

const random = (n: number) => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};

/**
 * A slowly shifting field of cells. Reads from the canvas:
 * data-size (px between cells), data-seed, data-deep, data-fade ("left"
 * shrinks cells towards that side), data-whole (leaves out cells
 * that the top or bottom edge would cut).
 */
export function cells(c: HTMLCanvasElement) {
  const g = c.getContext("2d")!;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const palette = c.dataset.deep !== undefined ? DEEP : LIGHT;
  const seed = Number(c.dataset.seed ?? 1);
  type Site = {
    x: number;
    y: number;
    n: number;
    grow: number;
  };
  let sites: Site[] = [];
  let [w, h, size] = [0, 0, 0];
  const mouse: Pt = [-1e4, -1e4];

  const setup = () => {
    const d = Math.min(devicePixelRatio || 1, 2);
    w = c.clientWidth;
    h = c.clientHeight;
    c.width = w * d;
    c.height = h * d;
    g.setTransform(d, 0, 0, d, 0, 0);
    size = Number(c.dataset.size ?? 150) * (w < 500 ? 0.66 : 1);
    sites = [];
    const rowH = size * 0.87;
    for (let j = -1; j * rowH < h + size; j++)
      for (let i = -1; i * size < w + size; i++) {
        const n = seed * 97 + (j + 2) * 31 + i + 2;
        sites.push({
          x: (i + (j & 1) / 2 + (random(n) - 0.5) * 0.62) * size,
          y: j * rowH + (random(n + 500) - 0.5) * 0.62 * size,
          n,
          grow: 0,
        });
      }
  };

  const draw = (t: number) => {
    g.clearRect(0, 0, w, h);
    const now = sites.map((s) => {
      const near = Math.hypot(s.x - mouse[0], s.y - mouse[1]) < size * 0.62;
      s.grow += ((near ? 1 : 0) - s.grow) * 0.07;
      const a = t * 0.25 + random(s.n + 900) * 6.28;
      return {
        s,
        x: s.x + Math.cos(a) * size * 0.07,
        y: s.y + Math.sin(a * 0.8) * size * 0.07,
        // A bigger weight pushes a cell's walls outwards
        weight:
          size *
          size *
          (0.1 * Math.sin(t * 0.3 + random(s.n + 70) * 6.28) +
            (random(s.n + 310) > 0.78 ? 0.4 : 0) +
            s.grow * 0.3),
      };
    });
    const edge = c.dataset.whole !== undefined ? size * 0.6 : -Infinity;
    now.forEach((a) => {
      if (a.s.y < edge || a.s.y > h - edge) return;
      const along = Math.min(1, Math.max(0, a.x / (w * 0.6)));
      const thin = c.dataset.fade === "left" ? (1 - along) ** 1.5 : 0;
      const gap = 3.5 + thin * size * 0.42;
      let p: Pt[] = [
        [a.x - size * 2, a.y - size * 2],
        [a.x + size * 2, a.y - size * 2],
        [a.x + size * 2, a.y + size * 2],
        [a.x - size * 2, a.y + size * 2],
      ];
      for (const b of now) {
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy);
        if (b === a || len > size * 3.2) continue;
        const wall = len / 2 + (a.weight - b.weight) / (2 * len) - gap;
        const [nx, ny] = [dx / len, dy / len];
        p = clip(p, nx, ny, a.x * nx + a.y * ny + wall);
        if (p.length < 3) return;
      }
      // Drop tiny edges, which would leave sharp corners
      p = p.filter((v, i) => {
        const q = p[(i + 1) % p.length];
        return Math.hypot(v[0] - q[0], v[1] - q[1]) > size * 0.07;
      });
      if (p.length < 3) return;
      const cx = p.reduce((m, v) => m + v[0], 0) / p.length;
      const cy = p.reduce((m, v) => m + v[1], 0) / p.length;
      const r = Math.max(...p.map((v) => Math.hypot(v[0] - cx, v[1] - cy)));
      // Skip slivers
      const area = Math.abs(
        p.reduce((m, v, i) => {
          const q = p[(i + 1) % p.length];
          return m + (v[0] * q[1] - q[0] * v[1]) / 2;
        }, 0),
      );
      if (area < r * r * 0.9 || r < size * 0.1) return;
      const path = new Path2D(pebble(p));
      const [lit, base] =
        palette[Math.floor(random(a.s.n + 42) * palette.length)];
      const fill = g.createRadialGradient(
        cx - r * 0.4,
        cy - r * 0.5,
        0,
        cx - r * 0.1,
        cy - r * 0.1,
        r * 1.15,
      );
      fill.addColorStop(0, lit);
      fill.addColorStop(1, base);
      g.fillStyle = fill;
      g.fill(path);
    });
  };

  const area = c.closest<HTMLElement>(".hero") ?? c.parentElement!;
  area.addEventListener("pointermove", (e) => {
    const b = c.getBoundingClientRect();
    mouse[0] = e.clientX - b.left;
    mouse[1] = e.clientY - b.top;
  });
  area.addEventListener("pointerleave", () => mouse.fill(-1e4));

  let raf = 0;
  const tick = (ms: number) => {
    draw(ms / 1000);
    raf = requestAnimationFrame(tick);
  };
  new ResizeObserver(() => {
    setup();
    draw(still ? 0 : performance.now() / 1000);
  }).observe(c);
  if (!still)
    new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (e.isIntersecting) raf = requestAnimationFrame(tick);
    }).observe(c);
}
