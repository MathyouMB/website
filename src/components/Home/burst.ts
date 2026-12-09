import { still } from "./stage";

/** Clicking or tapping an area blows the stars apart, then they drift back. */
export function burst(area: HTMLElement) {
  const mouse = { x: -1e4, y: -1e4 };
  let bursts: { x: number; y: number; t: number }[] = [];
  let now = 0;
  let width = 0;
  const at = (e: MouseEvent) => {
    const b = area.getBoundingClientRect();
    return { x: e.clientX - b.left, y: e.clientY - b.top };
  };
  area.addEventListener("pointermove", (e) => Object.assign(mouse, at(e)));
  area.addEventListener("pointerleave", () => (mouse.x = mouse.y = -1e4));
  // A click, so that scrolling on a phone doesn't set it off
  area.addEventListener("click", (e) => {
    if (still() || (e.target as Element).closest("a, button")) return;
    // A few quick clicks add up
    bursts = [...bursts, { ...at(e), t: now }].slice(-4);
  });

  return {
    mouse,
    /** Runs once a frame, before any star is placed */
    step(t: number) {
      now = t;
      width = area.clientWidth;
      bursts = bursts.filter((b) => t - b.t < 4.5);
    },
    /** Moves a point on screen. a and b are its fixed place in the galaxy. */
    move(x: number, y: number, a: number, b: number): [number, number] {
      // Smaller on phones, so the stars stay on screen
      const reach = Math.min(1, Math.max(0.5, width / 1100));
      for (const q of bursts) {
        const since = now - q.t;
        const gone = 1 - Math.exp(-since * 7);
        const back = Math.min(1, Math.max(0, (since - 0.5) / 3.8));
        const k = gone * (1 - back * back * (3 - 2 * back));
        const [dx, dy] = [x - q.x, y - q.y];
        const d = Math.hypot(dx, dy) || 1;
        // Neighbouring stars fly about as far as each other, so it goes in clumps
        const far =
          210 + 130 * Math.sin(a * 7 + b * 3) + 95 * Math.sin(b * 12 - a * 5);
        const f = (k * far * reach * 1.25 * Math.exp(-d / 620)) / d;
        // Slightly sideways, so it swirls as it flies out
        x += dx * f - dy * f * 0.35;
        y += dy * f + dx * f * 0.35;
      }
      return [x, y];
    },
  };
}
