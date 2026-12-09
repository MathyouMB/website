type V = [number, number];

// A bowl with bumps: [x, y, height, width]
const BUMPS = [
  [-0.55, -0.5, 0.75, 0.3],
  [0.5, -0.62, 0.95, 0.26],
  [0.05, -0.12, 0.4, 0.2],
  [0.72, 0.3, 0.6, 0.28],
  [-0.72, 0.38, 0.5, 0.26],
  [0.3, 0.32, -0.75, 0.25],
  [-0.22, 0.42, -0.4, 0.2],
  [-0.12, -0.6, -0.35, 0.2],
];
const height = (x: number, y: number) =>
  0.16 * (x * x + y * y) +
  BUMPS.reduce(
    (z, [bx, by, h, w]) =>
      z + h * Math.exp(-((x - bx) ** 2 + (y - by) ** 2) / (2 * w * w)) * 0.8,
    0,
  );
const slope = (x: number, y: number): V => {
  const e = 0.004;
  return [
    (height(x + e, y) - height(x - e, y)) / (2 * e),
    (height(x, y + e) - height(x, y - e)) / (2 * e),
  ];
};

/** Gradient descent with momentum, from a starting point to wherever it ends. */
function path([x, y]: V) {
  const out: V[] = [[x, y]];
  let [vx, vy] = [0, 0];
  for (let i = 0; i < 260; i++) {
    const [gx, gy] = slope(x, y);
    vx = vx * 0.86 - gx * 0.0028;
    vy = vy * 0.86 - gy * 0.0028;
    x = Math.max(-0.98, Math.min(0.98, x + vx));
    y = Math.max(-0.98, Math.min(0.98, y + vy));
    out.push([x, y]);
    if (i > 20 && Math.hypot(vx, vy) < 0.0004) break;
  }
  return out;
}

/** A loss surface with runs of gradient descent rolling down it. */
export function descent(c: HTMLCanvasElement) {
  const g = c.getContext("2d")!;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const N = 44;
  const starts: V[] = [
    [0.46, -0.52],
    [-0.5, -0.44],
    [0.66, 0.2],
    [-0.64, 0.3],
    [0.02, -0.2],
  ];
  const runs = starts.map((s, i) => ({ p: path(s), wait: i * 1.1 }));
  const LOOP = 9;
  let [w, h, d] = [0, 0, 1];

  const draw = (t: number) => {
    g.setTransform(d, 0, 0, d, 0, 0);
    g.clearRect(0, 0, w, h);
    const turn = 0.62 + Math.sin(t * 0.09) * 0.22;
    const [ct, st] = [Math.cos(turn), Math.sin(turn)];
    const S = Math.min(w * 0.46, h * 0.5);
    const project = (x: number, y: number, lift = 0) => {
      const z = height(x, y) + lift;
      const rx = x * ct - y * st;
      const ry = x * st + y * ct;
      const k = 3.4 / (3.4 - ry);
      return [
        w * 0.53 + rx * k * S,
        h * 0.53 + (ry * 0.56 - z * 0.72) * k * S,
        ry,
      ];
    };

    const grid: number[][][] = [];
    for (let j = 0; j <= N; j++)
      grid.push(
        Array.from({ length: N + 1 }, (_, i) =>
          project((i / N) * 2 - 1, (j / N) * 2 - 1),
        ),
      );
    const quads: [number, number, number][] = [];
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++)
        quads.push([grid[j][i][2] + grid[j + 1][i + 1][2], i, j]);
    // Far squares first, so near ones cover what's behind them
    quads.sort((a, b) => a[0] - b[0]);
    g.lineJoin = "round";
    for (const [, i, j] of quads) {
      const z = height(((i + 0.5) / N) * 2 - 1, ((j + 0.5) / N) * 2 - 1);
      const k = Math.min(1, Math.max(0, (z + 0.5) / 1.35));
      const hue = 252 - (1 - k) * 22;
      g.beginPath();
      [
        [i, j],
        [i + 1, j],
        [i + 1, j + 1],
        [i, j + 1],
      ].forEach(([a, b]) => g.lineTo(grid[b][a][0], grid[b][a][1]));
      g.closePath();
      g.fillStyle = `hsl(${hue - 5} 100% ${78 + k * 20}%)`;
      g.strokeStyle = `hsl(${hue - 10} 95% ${56 + k * 23}%)`;
      g.lineWidth = 0.8;
      g.fill();
      g.stroke();
    }

    runs.forEach(({ p, wait }) => {
      const age = still ? 6 : (t + LOOP - wait) % LOOP;
      const end = Math.min(p.length - 1, Math.floor(age * 48));
      g.globalAlpha = still ? 1 : Math.min(1, (LOOP - age) / 1.2, age * 4);
      g.beginPath();
      for (let i = 0; i <= end; i++) {
        const [x, y] = project(p[i][0], p[i][1], 0.012);
        g.lineTo(x, y);
      }
      g.strokeStyle = "#14226b";
      g.lineWidth = 2.2;
      g.stroke();
      const [x, y] = project(p[end][0], p[end][1], 0.03);
      g.beginPath();
      g.arc(x, y, 6, 0, 7);
      g.fillStyle = "#14226b";
      g.fill();
      g.strokeStyle = "#fff";
      g.lineWidth = 2;
      g.stroke();
    });
    g.globalAlpha = 1;
  };

  let raf = 0;
  const tick = (ms: number) => {
    draw(ms / 1000 + 4);
    raf = requestAnimationFrame(tick);
  };
  new ResizeObserver(() => {
    d = Math.min(devicePixelRatio || 1, 2);
    w = c.clientWidth;
    h = c.clientHeight;
    c.width = w * d;
    c.height = h * d;
    draw(still ? 4 : performance.now() / 1000 + 4);
  }).observe(c);
  if (!still)
    new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (e.isIntersecting) raf = requestAnimationFrame(tick);
    }).observe(c);
}
