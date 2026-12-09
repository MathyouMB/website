import { stage, still } from "./stage";

const TAU = Math.PI * 2;

/** Taut strings that ring when the pointer crosses them, or by themselves. */
export function strings(c: HTMLCanvasElement) {
  const count = 46;
  const s = Array.from({ length: count }, () => ({ amp: 0, at: 0.5, t: 0 }));
  let last: [number, number] | null = null;
  let [w, h] = [1, 1];
  const top = (k: number) => [w * (0.1 + k * 0.88), -10];
  const end = (k: number) => [w * (0.22 + Math.sin(k * 2.6) * 0.8), h * 0.96];
  const where = (k: number, y: number) => {
    const [a, b] = [top(k), end(k)];
    return a[0] + (b[0] - a[0]) * ((y - a[1]) / (b[1] - a[1]));
  };
  const pluck = (i: number, at: number, amp: number) => {
    s[i].amp = amp;
    s[i].at = Math.min(0.9, Math.max(0.1, at));
    s[i].t = performance.now() / 1000;
  };
  const area = c.closest<HTMLElement>(".hero") ?? c.parentElement!;
  area.addEventListener("pointermove", (e) => {
    const b = c.getBoundingClientRect();
    const p: [number, number] = [e.clientX - b.left, e.clientY - b.top];
    if (last)
      for (let i = 0; i < count; i++) {
        const k = i / (count - 1);
        const [was, now] = [last[0] - where(k, last[1]), p[0] - where(k, p[1])];
        if (was * now < 0)
          pluck(
            i,
            p[1] / h,
            Math.sign(now) * Math.min(26, 7 + Math.abs(p[0] - last[0]) * 0.6),
          );
      }
    last = p;
  });
  area.addEventListener("pointerleave", () => (last = null));
  let next = 0;
  stage(c, (g) => ({
    setup(a, b) {
      [w, h] = [a, b];
      // A still picture needs some strings already ringing
      s.forEach((q, i) =>
        Object.assign(q, {
          amp: 14 * Math.sin(i * 0.5),
          at: 0.3 + 0.4 * (i / count),
          t: performance.now() / 1000 - 0.3,
        }),
      );
    },
    draw(t) {
      if (!still() && t > next) {
        // A hand sweeping slowly across
        const i = Math.floor((t * 9) % count);
        pluck(i, 0.5 + 0.3 * Math.sin(t * 0.6), 15);
        next = t + 0.11;
      }
      g.clearRect(0, 0, w, h);
      s.forEach((q, i) => {
        const k = i / (count - 1);
        const [a, b] = [top(k), end(k)];
        const age = still() ? 0.3 : t - q.t;
        const amp = q.amp * Math.exp(-age * 1.15);
        const hum = Math.cos(age * (17 + k * 12));
        g.beginPath();
        for (let j = 0; j <= 46; j++) {
          const u = j / 46;
          const bend =
            Math.sin(Math.PI * u) * hum +
            0.45 *
              Math.sin(TAU * u) *
              Math.cos(age * 31) *
              (q.at < 0.5 ? 1 : -1);
          g.lineTo(
            a[0] + (b[0] - a[0]) * u + bend * amp,
            a[1] + (b[1] - a[1]) * u,
          );
        }
        const loud = Math.min(1, Math.abs(amp) / 11);
        g.strokeStyle =
          loud > 0.55 ? "#14226b" : i % 6 === 0 ? "#8568f5" : "#517aff";
        g.globalAlpha = 0.34 + loud * 0.66;
        g.lineWidth = 1 + loud * 0.7;
        g.stroke();
      });
      g.globalAlpha = 1;
    },
  }));
}
