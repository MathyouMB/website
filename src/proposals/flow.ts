type V = [number, number];

/** Evenly spaced lines following a current that swirls around a few points. */
export function flow(c: HTMLCanvasElement) {
  const g = c.getContext("2d")!;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  type Line = {
    path: Path2D;
    len: number;
    ink: string;
    off: number;
    speed: number;
  };
  let lines: Line[] = [];
  let [w, h] = [0, 0];
  const random = (n: number) => {
    const v = Math.sin(n * 91.7 + 3.1) * 43758.5453;
    return v - Math.floor(v);
  };

  const setup = () => {
    const d = Math.min(devicePixelRatio || 1, 2);
    w = c.clientWidth;
    h = c.clientHeight;
    c.width = w * d;
    c.height = h * d;
    g.setTransform(d, 0, 0, d, 0, 0);
    const u = Math.min(w, h);
    // x, y, spin, reach
    const eddies = [
      [w * 0.62, h * 0.46, 1.5, u * 0.36],
      [w * 0.98, h * 0.88, -1.1, u * 0.3],
      [w * 0.24, h * 0.95, -0.9, u * 0.26],
      [w * 0.98, h * 0.05, -0.8, u * 0.24],
    ];
    const dir = (x: number, y: number): V => {
      let vx = 0.5;
      let vy = 0.16 * Math.sin((x / u) * 4);
      for (const [ex, ey, spin, reach] of eddies) {
        const dx = x - ex;
        const dy = y - ey;
        const r = Math.hypot(dx, dy) + 1;
        const f =
          spin * Math.exp(-((r / reach) ** 2) / 1.6) * Math.min(1, r / 30);
        vx += (-dy / r) * f;
        vy += (dx / r) * f;
      }
      const m = Math.hypot(vx, vy) || 1;
      return [vx / m, vy / m];
    };

    // Each small square remembers which line passed through it
    const gap = w < 500 ? 4.5 : 6;
    const cols = Math.ceil(w / gap) + 2;
    const taken = new Int32Array(cols * (Math.ceil(h / gap) + 2));
    const cell = (x: number, y: number) =>
      (Math.floor(y / gap) + 1) * cols + Math.floor(x / gap) + 1;
    const free = (x: number, y: number, me: number) => {
      const k = cell(x, y);
      return [k, k - 1, k + 1, k - cols, k + cols].every(
        (q) => !taken[q] || taken[q] === me,
      );
    };
    const spots: V[] = [];
    for (let y = gap; y < h; y += gap)
      for (let x = gap; x < w; x += gap) spots.push([x, y]);
    const order = spots.map((_, i) => random(i));
    const queue = spots.map((_, i) => i).sort((a, b) => order[a] - order[b]);

    lines = [];
    queue.forEach((q, n) => {
      const me = n + 1;
      const [sx, sy] = spots[q];
      if (!free(sx, sy, me)) return;
      const walk = (sign: number) => {
        const out: V[] = [];
        let [x, y] = [sx, sy];
        for (let i = 0; i < 130; i++) {
          const [dx, dy] = dir(x, y);
          x += dx * 3 * sign;
          y += dy * 3 * sign;
          if (x < 0 || y < 0 || x > w || y > h || !free(x, y, me)) break;
          out.push([x, y]);
        }
        return out;
      };
      const pts = [...walk(-1).reverse(), [sx, sy] as V, ...walk(1)];
      if (pts.length < 9) return;
      pts.forEach(([x, y]) => (taken[cell(x, y)] = me));
      const path = new Path2D();
      pts.forEach(([x, y]) => path.lineTo(x, y));
      const mid = pts[pts.length >> 1];
      const near = Math.hypot(mid[0] - eddies[0][0], mid[1] - eddies[0][1]) / u;
      const pick = random(n + 7) + near * 0.5;
      lines.push({
        path,
        len: pts.length * 3,
        ink: pick < 0.32 ? "#14226b" : pick < 0.95 ? "#517aff" : "#9a7cff",
        off: random(n + 33),
        speed: 26 + random(n + 55) * 26,
      });
    });
  };

  const draw = (t: number) => {
    g.clearRect(0, 0, w, h);
    g.lineCap = "round";
    for (const l of lines) {
      g.strokeStyle = l.ink;
      g.setLineDash([]);
      g.globalAlpha = 0.36;
      g.lineWidth = 1.1;
      g.stroke(l.path);
      // A brighter stretch that travels along the line
      const dash = Math.min(90, l.len * 0.5);
      const loop = l.len + dash;
      g.setLineDash([dash, loop]);
      g.lineDashOffset = dash - ((t * l.speed + l.off * loop) % loop);
      g.globalAlpha = 0.95;
      g.lineWidth = 1.9;
      g.stroke(l.path);
    }
    g.globalAlpha = 1;
  };

  let raf = 0;
  const tick = (ms: number) => {
    draw(ms / 1000);
    raf = requestAnimationFrame(tick);
  };
  new ResizeObserver(() => {
    setup();
    draw(still ? 5 : performance.now() / 1000);
  }).observe(c);
  if (!still)
    new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (e.isIntersecting) raf = requestAnimationFrame(tick);
    }).observe(c);
}
