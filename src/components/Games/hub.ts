// The games hub: hero, the live Ninefold battle, the game select and the coin slot.
import {
  $,
  $$,
  rand,
  randi,
  pick,
  wait,
  reduced,
  finePointer,
  palette,
  spriteNames,
  spriteUrl,
  spriteImg,
  label,
  tone,
  sfx,
  burst,
  confetti,
  HOT,
  unlock,
  booted,
  dpr,
} from "./shell";

// The headline's letters pop in once the boot screen goes, and on hover
const letters = $$(".title .ch");
const popLetter = (l: HTMLElement) => {
  l.classList.toggle("pop", false);
  void l.offsetWidth;
  l.classList.add("pop");
};
booted.then(() => {
  if (!reduced)
    letters.forEach((l, i) => setTimeout(() => popLetter(l), 500 + i * 55));
});
letters.forEach((l) =>
  l.addEventListener("pointerenter", () => {
    popLetter(l);
    tone(rand(500, 1100), 0.06, "square", 0.03);
  }),
);

/* ───────────────────────── Hero canvas ───────────────────────── */

{
  const cv = $<HTMLCanvasElement>(".heroCanvas");
  const g = cv.getContext("2d")!;
  let w = 0,
    h = 0,
    visible = true,
    t = 0,
    px = 0,
    py = 0,
    tx = 0,
    ty = 0;
  const stars = Array.from({ length: 170 }, () => ({
    x: Math.random(),
    y: Math.random() * 0.62,
    s: Math.random() < 0.15 ? 2 : 1,
    p: Math.random() * Math.PI * 2,
  }));
  const floaters = Array.from({ length: 11 }, (_, i) => ({
    name: spriteNames[(i * 7 + 3) % spriteNames.length],
    x: rand(0.48, 0.97),
    y: rand(0.1, 0.62),
    z: rand(0.35, 1),
    p: Math.random() * Math.PI * 2,
    flip: Math.random() < 0.5,
  }));
  const size = () => {
    const r = cv.getBoundingClientRect();
    w = r.width;
    h = r.height;
    cv.width = w * dpr;
    cv.height = h * dpr;
  };
  size();
  addEventListener("resize", size);
  addEventListener(
    "pointermove",
    (e) => {
      tx = e.clientX / innerWidth - 0.5;
      ty = e.clientY / innerHeight - 0.5;
    },
    { passive: true },
  );
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) requestAnimationFrame(draw);
  }).observe(cv);

  function draw() {
    if (!visible) return;
    if (!reduced) t += 1 / 60;
    px += (tx - px) * 0.05;
    py += (ty - py) * 0.05;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.imageSmoothingEnabled = false;
    const hz = h * 0.64 + py * 14;

    // Sky
    const sky = g.createLinearGradient(0, 0, 0, hz);
    sky.addColorStop(0, "#07060c");
    sky.addColorStop(0.7, "#1a0d2a");
    sky.addColorStop(1, "#3a1240");
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);

    for (const s of stars) {
      const a = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.4 + s.p));
      g.fillStyle = `rgba(255,255,255,${a})`;
      g.fillRect(
        Math.round(s.x * w - px * 10 * s.s),
        Math.round(s.y * h - py * 6 * s.s),
        s.s,
        s.s,
      );
    }

    // Sun, striped and set to the right of the words
    const sx = w * (w < 720 ? 0.7 : 0.74) - px * 30;
    const sr = Math.min(w, h) * (w < 720 ? 0.28 : 0.3);
    const glow = g.createRadialGradient(sx, hz, sr * 0.3, sx, hz, sr * 2.2);
    glow.addColorStop(0, "rgba(236,72,153,0.35)");
    glow.addColorStop(1, "rgba(236,72,153,0)");
    g.fillStyle = glow;
    g.fillRect(0, 0, w, hz);
    g.save();
    g.beginPath();
    g.rect(0, 0, w, hz);
    g.clip();
    const sun = g.createLinearGradient(0, hz - sr, 0, hz);
    sun.addColorStop(0, "#ffd23f");
    sun.addColorStop(1, "#ec4899");
    g.fillStyle = sun;
    g.beginPath();
    g.arc(sx, hz - sr * 0.15, sr, 0, Math.PI * 2);
    g.fill();
    g.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 7; i++) {
      const yy =
        hz - sr * 0.15 - sr * 0.05 + i * i * sr * 0.022 + ((t * 6) % 6);
      g.fillRect(sx - sr, yy, sr * 2, 2 + i * 1.4);
    }
    g.restore();

    // Floor
    g.fillStyle = "#0b0612";
    g.fillRect(0, hz, w, h - hz);
    const vx = w / 2 - px * 80;
    g.strokeStyle = "rgba(236,72,153,0.75)";
    g.lineWidth = 1.5;
    g.beginPath();
    for (let i = -24; i <= 24; i++) {
      g.moveTo(vx + i * 8, hz);
      g.lineTo(w / 2 + i * w * 0.09, h + 40);
    }
    const off = (t * 0.9) % 1;
    for (let k = 0; k < 22; k++) {
      const p = Math.pow((k + off) / 22, 2.4);
      const y = hz + (h - hz) * p;
      g.moveTo(0, y);
      g.lineTo(w, y);
    }
    g.stroke();
    const fade = g.createLinearGradient(0, hz, 0, hz + (h - hz) * 0.5);
    fade.addColorStop(0, "rgba(58,18,64,0.95)");
    fade.addColorStop(1, "rgba(11,6,18,0)");
    g.fillStyle = fade;
    g.fillRect(0, hz, w, (h - hz) * 0.5);
    g.fillStyle = "#ffd23f";
    g.fillRect(0, hz - 1, w, 2);

    // Heroes drifting in the sky
    const base = Math.min(w, h) * (w < 720 ? 0.11 : 0.1);
    for (const f of floaters) {
      const img = spriteImg(f.name);
      if (!img.complete) continue;
      const s = Math.round(base * f.z);
      const x = f.x * w - px * 60 * f.z;
      const y = f.y * h + Math.sin(t * 1.3 + f.p) * 10 * f.z - py * 40 * f.z;
      g.globalAlpha = (w < 720 ? 0.35 : 0.55) + f.z * 0.4;
      g.save();
      g.translate(x, y);
      if (f.flip) g.scale(-1, 1);
      g.drawImage(img, -s / 2, -s / 2, s, s);
      g.restore();
    }
    g.globalAlpha = 1;
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
}

/* ───────────────────────── Ninefold: arena ───────────────────────── */

type Unit = {
  name: string;
  atk: number;
  hp: number;
  el: HTMLElement;
  a: HTMLElement;
  h: HTMLElement;
};
{
  const arena = $("[data-arena]");
  const boards = $$("[data-side]");
  const roundEl = $(".round b");
  const banner = $(".banner");
  // grid[side][lane][depth], depth 0 is the front line
  let grid: (Unit | null)[][][] = [];
  let round = 1;
  let running = false;
  let inView = false;
  let busy = false;

  const slots = boards.map((b) =>
    Array.from({ length: 9 }, () => {
      const s = document.createElement("div");
      s.className = "slot";
      b.append(s);
      return s;
    }),
  );
  // The two front columns face each other across the middle
  const slotFor = (side: number, lane: number, depth: number) =>
    slots[side][lane * 3 + (side === 0 ? 2 - depth : depth)];

  function makeUnit(side: number, name: string): Unit {
    const el = document.createElement("div");
    el.className = "unit";
    el.style.setProperty("--d", `${-Math.random()}s`);
    const img = document.createElement("img");
    img.src = spriteUrl(name);
    img.alt = label(name);
    img.draggable = false;
    const pips = document.createElement("div");
    pips.className = "pips";
    const a = document.createElement("b");
    a.className = "atk";
    const h = document.createElement("b");
    h.className = "hp";
    pips.append(a, h);
    el.append(img, pips);
    const u: Unit = { name, atk: randi(1, 5), hp: randi(3, 9), el, a, h };
    if (side === 0) {
      el.title = `${label(name)}: click to rally`;
      el.addEventListener("click", () => rally(u));
    } else el.title = label(name);
    paint(u);
    return u;
  }
  const paint = (u: Unit) => {
    u.a.textContent = String(u.atk);
    u.h.textContent = String(Math.max(0, u.hp));
  };
  const bump = (b: HTMLElement) => {
    b.classList.remove("bump");
    void b.offsetWidth;
    b.classList.add("bump");
  };
  const centre = (el: Element) => {
    const r = el.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2] as const;
  };
  function floatText(u: Unit, text: string, heal = false) {
    const d = document.createElement("span");
    d.className = heal ? "dmg heal" : "dmg";
    d.textContent = text;
    u.el.parentElement?.append(d);
    setTimeout(() => d.remove(), 800);
  }

  function rally(u: Unit) {
    if (u.hp <= 0) return;
    u.atk += 2;
    u.hp += 2;
    paint(u);
    bump(u.a);
    bump(u.h);
    floatText(u, "+2", true);
    u.el.classList.add("buffed");
    setTimeout(() => u.el.classList.remove("buffed"), 600);
    const [x, y] = centre(u.el);
    burst(x, y, 18, ["#ffd23f", "#fff3b0", "#ffffff"], 5);
    sfx.buff();
    unlock("rally");
  }

  function place(side: number, lane: number, depth: number, u: Unit) {
    slotFor(side, lane, depth).append(u.el);
  }

  function newBattle() {
    slots.flat().forEach((s) => (s.innerHTML = ""));
    grid = [0, 1].map((side) => {
      const count = randi(6, 9);
      const cells = Array.from({ length: 9 }, (_, i) => i < count);
      cells.sort(() => Math.random() - 0.5);
      return [0, 1, 2].map((lane) =>
        [0, 1, 2].map((depth) =>
          cells[lane * 3 + depth] ? makeUnit(side, pick(spriteNames)) : null,
        ),
      );
    });
    grid.forEach((lanes, side) => lanes.forEach((l) => compact(l)));
    grid.forEach((lanes, side) =>
      lanes.forEach((l, lane) =>
        l.forEach((u, d) => u && place(side, lane, d, u)),
      ),
    );
    round = 1;
    roundEl.textContent = "1";
  }
  const compact = (lane: (Unit | null)[]) => {
    const alive = lane.filter((u): u is Unit => !!u && u.hp > 0);
    for (let i = 0; i < 3; i++) lane[i] = alive[i] ?? null;
  };
  const front = (side: number, lane: number) => grid[side][lane][0];
  const alive = (side: number) =>
    grid[side].some((l) => l.some((u) => u && u.hp > 0));

  function targetFor(side: number, lane: number) {
    const foe = 1 - side;
    if (front(foe, lane)) return front(foe, lane)!;
    const order =
      lane === 1
        ? pick([
            [0, 2],
            [2, 0],
          ])
        : lane === 0
          ? [1, 2]
          : [1, 0];
    for (const l of order) if (front(foe, l)) return front(foe, l)!;
    return null;
  }

  async function step() {
    const attacks: [Unit, Unit, number][] = [];
    for (const side of [0, 1])
      for (const lane of [0, 1, 2]) {
        const a = front(side, lane);
        const t = a && targetFor(side, lane);
        if (a && t) attacks.push([a, t, side]);
      }
    // Everyone swings at once
    for (const [a, , side] of attacks) {
      if (reduced) continue;
      const dir = side === 0 ? 1 : -1;
      a.el.animate(
        [
          { transform: "none" },
          { transform: `translateX(${dir * -8}%)`, offset: 0.3 },
          { transform: `translateX(${dir * 38}%) scale(1.12)`, offset: 0.55 },
          { transform: "none" },
        ],
        { duration: 420, easing: "cubic-bezier(.3,.7,.2,1)" },
      );
    }
    await wait(reduced ? 150 : 230);
    let big = false;
    for (const [a, t] of attacks) {
      t.hp -= a.atk;
      if (a.atk >= 5) big = true;
      paint(t);
      bump(t.h);
      floatText(t, `-${a.atk}`);
      t.el.classList.add("hit");
      setTimeout(() => t.el.classList.remove("hit"), 110);
    }
    if (attacks.length) sfx.hit();
    if (big && !reduced) {
      arena.classList.remove("shake");
      void arena.offsetWidth;
      arena.classList.add("shake");
    }
    await wait(320);

    // The fallen burst apart, and everyone behind them steps up
    let died = false;
    const before = new Map<Unit, DOMRect>();
    grid.forEach((lanes) =>
      lanes.forEach((l) =>
        l.forEach((u) => {
          if (!u) return;
          if (u.hp <= 0) {
            died = true;
            const [x, y] = centre(u.el);
            burst(
              x,
              y,
              26,
              [palette.r, palette.y, palette.o, "#ffffff", palette.k],
              6,
              [3, 7],
            );
            u.el.remove();
          } else before.set(u, u.el.getBoundingClientRect());
        }),
      ),
    );
    if (died) sfx.pop();
    grid.forEach((lanes, side) =>
      lanes.forEach((l, lane) => {
        compact(l);
        l.forEach((u, d) => u && place(side, lane, d, u));
      }),
    );
    if (!reduced)
      before.forEach((r, u) => {
        const n = u.el.getBoundingClientRect();
        const dx = r.left - n.left,
          dy = r.top - n.top;
        if (dx || dy)
          u.el.animate(
            [
              { transform: `translate(${dx}px, ${dy}px)` },
              { transform: "none" },
            ],
            { duration: 320, easing: "cubic-bezier(.2,.9,.2,1)" },
          );
      });

    const youAlive = alive(0),
      foeAlive = alive(1);
    if (!youAlive || !foeAlive || round >= 25) {
      const win = youAlive && !foeAlive;
      const lose = !youAlive && foeAlive;
      banner.textContent = win ? "Victory!" : lose ? "Defeat" : "Draw";
      banner.className = `banner show ${win ? "win" : lose ? "lose" : ""}`;
      if (win) {
        sfx.win();
        const [x, y] = centre(arena);
        burst(x, y, 60, HOT, 10, [4, 8]);
        unlock("victory");
      } else sfx.lose();
      await wait(2100);
      banner.className = "banner";
      newBattle();
      await wait(500);
      return;
    }
    round++;
    roundEl.textContent = String(round);
    await wait(reduced ? 900 : 520);
  }

  async function loop() {
    if (running) return;
    running = true;
    while (inView && !document.hidden) {
      busy = true;
      await step();
      busy = false;
    }
    running = false;
  }
  newBattle();
  new IntersectionObserver(
    ([e]) => {
      inView = e.isIntersecting;
      if (inView) {
        unlock("arena");
        if (!busy) void loop();
      }
    },
    { threshold: 0.35 },
  ).observe(arena);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && inView && !busy) void loop();
  });
}

/* ───────────────────────── Ninefold: logo, stats, features, roster ───────────────────────── */

{
  const logo = $(".nfLogo");
  new IntersectionObserver(
    ([e], io) => {
      if (!e.isIntersecting) return;
      logo.classList.add("shine");
      io.disconnect();
    },
    { threshold: 0.6 },
  ).observe(logo);

  const counters = $$("[data-count]");
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        const el = e.target as HTMLElement;
        const to = Number(el.dataset.count);
        if (reduced) return;
        const t0 = performance.now();
        const tick = (now: number) => {
          const p = Math.min(1, (now - t0) / 1300);
          el.textContent = String(Math.round(to * (1 - Math.pow(1 - p, 4))));
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }),
    { threshold: 0.6 },
  );
  counters.forEach((c) => {
    if (!reduced) c.textContent = "0";
    io.observe(c);
  });

  if (!reduced && finePointer)
    $$("[data-tilt]").forEach((card) => {
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width,
          y = (e.clientY - r.top) / r.height;
        card.style.setProperty("--rx", `${(0.5 - y) * 10}deg`);
        card.style.setProperty("--ry", `${(x - 0.5) * 12}deg`);
        card.style.setProperty("--mx", `${x * 100}%`);
        card.style.setProperty("--my", `${y * 100}%`);
      });
      card.addEventListener("pointerleave", () => {
        card.style.removeProperty("--rx");
        card.style.removeProperty("--ry");
      });
    });

  // Two rows of heroes, each repeated once so the loop has no seam
  const half = Math.ceil(spriteNames.length / 2);
  $$(".rosterRow").forEach((row, i) => {
    const names = spriteNames.slice(i * half, (i + 1) * half);
    for (const copy of reduced ? [0] : [0, 1])
      for (const n of names) {
        const c = document.createElement("div");
        c.className = "hero-card";
        if (copy) c.setAttribute("aria-hidden", "true");
        const img = document.createElement("img");
        img.src = spriteUrl(n);
        img.alt = copy ? "" : label(n);
        img.loading = "lazy";
        const tag = document.createElement("span");
        tag.textContent = label(n);
        c.append(img, tag);
        row.append(c);
      }
  });
}

/* ───────────────────────── Library ───────────────────────── */

{
  const items = $$<HTMLButtonElement>(".selItem");
  const panels = $$(".panel");
  const seen = new Set<number>([0]);
  let cur = 0;
  let libInView = false;
  function select(i: number, sound = true) {
    if (i === cur) return;
    cur = i;
    items.forEach((b, j) => {
      b.classList.toggle("on", j === i);
      b.setAttribute("aria-selected", String(j === i));
    });
    panels.forEach((p, j) => {
      p.hidden = j !== i;
      p.classList.toggle("on", j === i);
    });
    syncVideos();
    if (sound) tone(520 + i * 90, 0.07, "square", 0.05, 780 + i * 90);
    seen.add(i);
    if (seen.size >= 3) unlock("shopper");
  }
  // Only the selected game's gameplay plays, and only while it's on screen
  function syncVideos() {
    panels.forEach((p, j) => {
      const v = p.querySelector("video");
      if (!v) return;
      if (j === cur && libInView && !reduced) void v.play().catch(() => {});
      else v.pause();
    });
  }
  items.forEach((b, i) => {
    b.addEventListener("click", () => select(i));
    b.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "mouse") select(i);
    });
  });
  new IntersectionObserver(
    ([e]) => {
      libInView = e.isIntersecting;
      syncVideos();
    },
    { threshold: 0.3 },
  ).observe($(".select"));
  addEventListener("keydown", (e) => {
    if (!libInView || e.metaKey || e.ctrlKey || e.altKey) return;
    if ((e.target as HTMLElement).closest("input, textarea")) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const n =
        (cur + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
      select(n);
      items[n].focus({ preventScroll: true });
    } else if (
      e.key === "Enter" &&
      (e.target as Element).classList?.contains("selItem")
    ) {
      panels[cur]
        .querySelector<HTMLAnchorElement>(".panelPlay, .panelPage")
        ?.click();
    }
  });
}

/* ───────────────────────── Insert coin ───────────────────────── */

{
  const btn = $<HTMLButtonElement>(".coinBtn");
  const credits = $(".credits b");
  const start = $<HTMLAnchorElement>(".pressStart");
  let n = 0;
  btn.addEventListener("click", () => {
    n++;
    credits.textContent = String(n);
    sfx.coin();
    const r = $(".coinSlot", btn).getBoundingClientRect();
    burst(
      r.left + r.width / 2,
      r.top,
      22,
      ["#ffd23f", "#c08a1c", "#fff3b0"],
      7,
      [4, 7],
    );
    if (n === 1) {
      start.hidden = false;
      unlock("coin");
    }
    if (n % 5 === 0) confetti(90);
  });
}
