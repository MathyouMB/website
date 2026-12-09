import { stage } from "./stage";

/** Fine parallel threads twisting through space like a strip of silk. */
export function ribbon(c: HTMLCanvasElement) {
  stage(c, (g) => ({
    draw(t, w, h) {
      g.clearRect(0, 0, w, h);
      const threads = 84;
      const S = Math.min(w * 0.62, h * 0.72);
      const [ca, sa] = [Math.cos(-0.5), Math.sin(-0.5)];
      g.lineWidth = 1;
      for (let j = 0; j < threads; j++) {
        const k = j / (threads - 1);
        g.beginPath();
        for (let i = 0; i <= 130; i++) {
          const u = -1.25 + (i / 130) * 2.5;
          const twist =
            u * 2.5 + t * 0.2 + k * 0.75 + Math.sin(u * 1.7 - t * 0.15) * 0.5;
          const off = (k - 0.5) * (0.78 + 0.22 * Math.sin(u * 2 + t * 0.17));
          const z = off * Math.sin(twist);
          const x0 = u + 0.1 * Math.sin(twist * 0.8 + k);
          const y0 = 0.2 * Math.sin(u * 2.3 + t * 0.14) + off * Math.cos(twist);
          const p = 1 / (1.35 - z * 0.75);
          const x = (x0 * ca - y0 * sa) * p * 1.3;
          const y = (x0 * sa + y0 * ca) * p * 1.3;
          g.lineTo(w * 0.56 + x * S, h * 0.5 + y * S);
        }
        // Navy on one edge, through blue, to violet on the other
        const mix = (a: number[], b: number[], m: number) =>
          a.map((v, n) => Math.round(v + (b[n] - v) * m)).join();
        const rgb =
          k < 0.5
            ? mix([20, 34, 107], [81, 122, 255], k * 2)
            : mix([81, 122, 255], [160, 130, 255], k * 2 - 1);
        g.strokeStyle = `rgba(${rgb},.62)`;
        g.stroke();
      }
    },
  }));
}
