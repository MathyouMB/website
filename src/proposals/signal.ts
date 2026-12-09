import { pointer, stage } from "./stage";

/** Stacked traces of waves from three sources passing through each other. */
export function signal(c: HTMLCanvasElement) {
  const area = c.closest<HTMLElement>(".hero") ?? c.parentElement!;
  const mouse = pointer(area);
  stage(c, (g) => ({
    draw(t, w, h) {
      g.clearRect(0, 0, w, h);
      const rows = 54;
      const top = h * 0.19;
      const gap = (h * 0.7) / rows;
      const sources = [
        [0.4, 0.35, 1],
        [0.72, 0.6, 0.9],
        [0.55, 0.9, 0.7],
      ];
      const b = c.getBoundingClientRect();
      const o = area.getBoundingClientRect();
      const mx = (mouse.x + o.left - b.left) / w;
      const my = (mouse.y + o.top - b.top - top) / (h * 0.7);
      for (let r = 0; r < rows; r++) {
        const y = r / (rows - 1);
        const base = top + r * gap;
        const path = new Path2D();
        for (let x = 0; x <= w; x += 3) {
          const u = x / w;
          let z = 0;
          for (const [sx, sy, p] of sources) {
            const d = Math.hypot(u - sx, (y - sy) * 0.95);
            z += p * Math.cos(d * 46 - t * 1.5) * Math.exp(-d * 4.6);
          }
          const m = Math.hypot(u - mx, (y - my) * 0.95);
          if (m < 0.4) z += 1.1 * Math.cos(m * 60 - t * 4) * Math.exp(-m * 13);
          // Flat at both ends of each line
          const calm = Math.sin(Math.PI * Math.min(1, Math.max(0, u))) ** 1.5;
          path.lineTo(x, base - (z + 0.35) * calm * h * 0.062);
        }
        const line = g.createLinearGradient(0, 0, w, 0);
        const ink = y < 0.5 ? "81,122,255" : "58,86,214";
        line.addColorStop(0, `rgba(${ink},0)`);
        line.addColorStop(0.28, `rgba(${ink},.95)`);
        line.addColorStop(0.62, "rgba(20,34,107,1)");
        line.addColorStop(0.85, `rgba(${ink},.85)`);
        line.addColorStop(1, "rgba(154,124,255,.15)");
        // Hides the lines behind this one
        const below = new Path2D(path);
        below.lineTo(w, base + h * 0.1);
        below.lineTo(0, base + h * 0.1);
        g.fillStyle = "#f9fafc";
        g.fill(below);
        g.strokeStyle = line;
        g.lineWidth = 1.35;
        g.stroke(path);
      }
    },
  }));
}
