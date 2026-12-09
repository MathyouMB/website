import type { Item } from "./data";

const SKIP = new Set(
  "a an and are as at be been but by can do for from get had has have how i if in into is it its just me more my not of on or our so than that the their them there they this to up use using was we were what when which who why will with you your all also any about out over one most much many very would could should".split(
    " ",
  ),
);

const words = (s: string) =>
  (
    s
      .toLowerCase()
      .replace(/https?:\S+|<[^>]+>/g, " ")
      .match(/[a-z]{2,}/g) ?? []
  )
    .filter((w) => !SKIP.has(w))
    .map((w) => w.replace(/(ing|ers?|ies|ed|s)$/, ""))
    .filter((w) => w.length > 1);

/**
 * Places items so ones that share distinctive words sit together (TF-IDF
 * similarity, then a force layout). Returns positions from 0 to 1 and each
 * item's three closest items.
 */
export function layout(items: Item[]) {
  const docs = items.map((i) => {
    const count = new Map<string, number>();
    const add = (text: string, weight: number) =>
      words(text).forEach((w) => count.set(w, (count.get(w) ?? 0) + weight));
    add(i.title, 4);
    add(i.desc, 3);
    add(i.body ?? "", 0.15);
    return count;
  });
  const df = new Map<string, number>();
  docs.forEach((d) => d.forEach((_, w) => df.set(w, (df.get(w) ?? 0) + 1)));
  const vecs = docs.map((d) => {
    const v = new Map<string, number>();
    d.forEach((n, w) =>
      v.set(w, Math.log(1 + n) * Math.log(items.length / df.get(w)!)),
    );
    const len = Math.hypot(...v.values()) || 1;
    v.forEach((n, w) => v.set(w, n / len));
    return v;
  });
  const sim = vecs.map((a, i) =>
    vecs.map((b, j) => {
      if (i === j) return 0;
      let dot = 0;
      a.forEach((n, w) => (dot += n * (b.get(w) ?? 0)));
      return dot;
    }),
  );
  const near = sim.map((row) =>
    row
      .map((s, j) => [s, j])
      .sort((a, b) => b[0] - a[0])
      .slice(0, 3)
      .filter(([s]) => s > 0.03)
      .map(([, j]) => j),
  );

  // Starts on a spiral, so the same content always gives the same map
  const p = items.map((_, i) => {
    const r = Math.sqrt((i + 1) / items.length);
    return [Math.cos(i * 2.4) * r, Math.sin(i * 2.4) * r];
  });
  for (let step = 0; step < 700; step++) {
    const heat = 0.04 * (1 - step / 700);
    const move = p.map(() => [0, 0]);
    for (let i = 0; i < p.length; i++)
      for (let j = i + 1; j < p.length; j++) {
        const dx = p[j][0] - p[i][0];
        const dy = p[j][1] - p[i][1];
        const d = Math.hypot(dx, dy) || 0.001;
        const linked = near[i].includes(j) || near[j].includes(i);
        const pull = linked ? d * (0.6 + sim[i][j] * 3) : 0;
        const f = pull - 0.016 / d;
        move[i][0] += (dx / d) * f;
        move[i][1] += (dy / d) * f;
        move[j][0] -= (dx / d) * f;
        move[j][1] -= (dy / d) * f;
      }
    p.forEach((q, i) => {
      const fx = move[i][0] - q[0] * 0.5;
      const fy = move[i][1] - q[1] * 0.5;
      const f = Math.hypot(fx, fy) || 1;
      q[0] += (fx / f) * Math.min(f, heat);
      q[1] += (fy / f) * Math.min(f, heat);
    });
  }
  const scale = (k: 0 | 1) => {
    const all = p.map((q) => q[k]);
    const lo = Math.min(...all);
    const hi = Math.max(...all);
    const order = [...all].sort((a, b) => a - b);
    // Half true distance, half rank, so a few outliers don't squash the rest
    return all.map(
      (v) => (v - lo) / (hi - lo) / 2 + order.indexOf(v) / (all.length - 1) / 2,
    );
  };
  const [xs, ys] = [scale(0), scale(1)];
  return items.map((item, i) => ({ item, x: xs[i], y: ys[i], near: near[i] }));
}
