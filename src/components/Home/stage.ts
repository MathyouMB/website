export const still = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;

type Scene = {
  /** Runs at the start and whenever the canvas changes size */
  setup?: (w: number, h: number) => void;
  draw: (t: number, w: number, h: number) => void;
};

/** Sizes a canvas and draws each frame while it's on screen. */
export function stage(
  c: HTMLCanvasElement,
  make: (g: CanvasRenderingContext2D) => Scene,
) {
  const g = c.getContext("2d")!;
  const scene = make(g);
  let [w, h, raf] = [0, 0, 0];
  // A canvas that's been swapped out can still get one last frame
  const frame = (ms: number) => {
    if (c.isConnected && w && h) scene.draw(ms / 1000, w, h);
  };
  const tick = (ms: number) => {
    frame(ms);
    raf = requestAnimationFrame(tick);
  };
  new ResizeObserver(() => {
    const d = Math.min(devicePixelRatio || 1, 2);
    w = c.clientWidth;
    h = c.clientHeight;
    c.width = w * d;
    c.height = h * d;
    g.setTransform(d, 0, 0, d, 0, 0);
    scene.setup?.(w, h);
    frame(performance.now());
  }).observe(c);
  if (still()) return;
  new IntersectionObserver(([e]) => {
    cancelAnimationFrame(raf);
    if (e.isIntersecting) raf = requestAnimationFrame(tick);
  }).observe(c);
}

/** Pointer position over an element, far away when it isn't over it. */
export function pointer(el: HTMLElement) {
  const p = { x: -1e4, y: -1e4 };
  el.addEventListener("pointermove", (e) => {
    const b = el.getBoundingClientRect();
    p.x = e.clientX - b.left;
    p.y = e.clientY - b.top;
  });
  el.addEventListener("pointerleave", () => (p.x = p.y = -1e4));
  return p;
}
