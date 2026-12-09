const RAMP = ".,-~:;=!*#$@";
const INK = ["#b9c9ff", "#8ba7ff", "#517aff", "#2f50cf", "#14226b"];

/** The classic spinning ASCII donut, in blue. Leans towards the pointer. */
export async function donut(c: HTMLCanvasElement) {
  const g = c.getContext("2d")!;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  await document.fonts.load("500 14px GeistMonovf").catch(() => {});
  let [w, h, cw, ch, cols, rows] = [0, 0, 0, 0, 0, 0];
  const aim = [0, 0];
  const lean = [0, 0];

  const setup = () => {
    const d = Math.min(devicePixelRatio || 1, 2);
    w = c.clientWidth;
    h = c.clientHeight;
    c.width = w * d;
    c.height = h * d;
    g.setTransform(d, 0, 0, d, 0, 0);
    const size = Math.max(7.5, Math.min(w, h) / 47);
    g.font = `500 ${size}px GeistMonovf, monospace`;
    g.textBaseline = "top";
    cw = g.measureText("@").width;
    ch = size * 1.06;
    cols = Math.floor(w / cw);
    rows = Math.floor(h / ch);
  };

  const draw = (t: number) => {
    if (!c.isConnected || !cols || !rows) return;
    lean[0] += (aim[0] - lean[0]) * 0.06;
    lean[1] += (aim[1] - lean[1]) * 0.06;
    const A = 1 + t * 0.42 + lean[1];
    const B = 0.5 + t * 0.2 + lean[0];
    const [cA, sA, cB, sB] = [
      Math.cos(A),
      Math.sin(A),
      Math.cos(B),
      Math.sin(B),
    ];
    const depth = new Float32Array(cols * rows);
    const light = new Float32Array(cols * rows).fill(-1);
    const R = Math.min(w, h) * 0.47;
    for (let a = 0; a < 6.283; a += 0.045)
      for (let b = 0; b < 6.283; b += 0.016) {
        const [ca, sa, cb, sb] = [
          Math.cos(a),
          Math.sin(a),
          Math.cos(b),
          Math.sin(b),
        ];
        // A tube of radius 1, 2 from the middle, turned by A then B
        const q = 2 + ca;
        const y0 = q * sb * cA - sa * sA;
        const z = q * sb * sA + sa * cA;
        const x = q * cb * cB - y0 * sB;
        const y = q * cb * sB + y0 * cB;
        const k = 1 / (z + 9);
        const i = Math.floor((w / 2 + x * k * R * 2.65) / cw);
        const j = Math.floor((h / 2 - y * k * R * 2.65) / ch);
        const n = j * cols + i;
        if (i < 0 || j < 0 || i >= cols || j >= rows || k <= depth[n]) continue;
        depth[n] = k;
        const ny0 = ca * sb * cA - sa * sA;
        const nz = ca * sb * sA + sa * cA;
        const nx = ca * cb * cB - ny0 * sB;
        const ny = ca * cb * sB + ny0 * cB;
        light[n] = 0.14 + Math.max(0, -nx * 0.35 + ny * 0.62 - nz * 0.7) * 0.86;
      }
    g.clearRect(0, 0, w, h);
    for (let n = 0; n < light.length; n++) {
      if (light[n] < 0) continue;
      const v = Math.min(0.999, light[n]);
      g.fillStyle = INK[Math.floor(v * INK.length)];
      g.fillText(
        RAMP[Math.floor(v * RAMP.length)],
        (n % cols) * cw,
        Math.floor(n / cols) * ch,
      );
    }
  };

  addEventListener("pointermove", (e) => {
    aim[0] = (e.clientX / innerWidth - 0.5) * 0.9;
    aim[1] = (e.clientY / innerHeight - 0.5) * 0.9;
  });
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
