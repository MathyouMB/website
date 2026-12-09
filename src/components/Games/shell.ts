// The parts every games page shares: sprites, sounds, sparks, the cursor,
// achievements, the boot screen and the HUD.
import data from "./ninefold-sprites.json";

const html = document.documentElement;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = matchMedia("(pointer: fine)").matches;
const $ = <T extends Element = HTMLElement>(
  s: string,
  r: ParentNode = document,
) => r.querySelector<T>(s)!;
const $$ = <T extends Element = HTMLElement>(
  s: string,
  r: ParentNode = document,
) => [...r.querySelectorAll<T>(s)];
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const randi = (a: number, b: number) => Math.floor(rand(a, b + 1));
const pick = <T>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/* ───────────────────────── Sprites ───────────────────────── */

const palette = data.palette as Record<string, string>;
const spriteGrids = data.sprites as Record<string, string[]>;
const spriteNames = Object.keys(spriteGrids);
const spriteUrls = new Map<string, string>();
const spriteImgs = new Map<string, HTMLImageElement>();

/** Draws a 10×10 grid with the game's 1px outline, so it comes out 12×12 */
function spriteUrl(name: string) {
  const cached = spriteUrls.get(name);
  if (cached) return cached;
  const grid = spriteGrids[name];
  const c = document.createElement("canvas");
  c.width = c.height = 12;
  const g = c.getContext("2d")!;
  const at = (x: number, y: number) => {
    const ch = grid[y]?.[x];
    return ch && ch !== "." ? palette[ch] : null;
  };
  for (let y = -1; y <= 10; y++)
    for (let x = -1; x <= 10; x++) {
      const col = at(x, y);
      if (col) g.fillStyle = col;
      else if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1))
        g.fillStyle = data.outline;
      else continue;
      g.fillRect(x + 1, y + 1, 1, 1);
    }
  const url = c.toDataURL();
  spriteUrls.set(name, url);
  return url;
}
function spriteImg(name: string) {
  let img = spriteImgs.get(name);
  if (!img) {
    img = new Image();
    img.src = spriteUrl(name);
    spriteImgs.set(name, img);
  }
  return img;
}
const label = (name: string) =>
  name
    .replace(/(lord|king|queen|knight|wyrm|dragon|giant|master|priest)$/, " $1")
    .trim();

/* ───────────────────────── Sound ───────────────────────── */

let ctx: AudioContext | null = null;
let soundOn = false;
const soundBtn = $<HTMLButtonElement>(".sound");

function tone(
  freq: number,
  dur = 0.08,
  type: OscillatorType = "square",
  vol = 0.06,
  slide?: number,
  delay = 0,
) {
  if (!soundOn || !ctx) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}
function noise(dur = 0.1, vol = 0.08, delay = 0) {
  if (!soundOn || !ctx) return;
  const t = ctx.currentTime + delay;
  const buf = ctx.createBuffer(
    1,
    Math.floor(ctx.sampleRate * dur),
    ctx.sampleRate,
  );
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++)
    d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const s = ctx.createBufferSource();
  const g = ctx.createGain();
  const f = ctx.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.value = 1800;
  s.buffer = buf;
  g.gain.value = vol;
  s.connect(f).connect(g).connect(ctx.destination);
  s.start(t);
}
const arp = (
  notes: number[],
  step = 0.07,
  type: OscillatorType = "square",
  vol = 0.05,
) =>
  notes.forEach((n, i) => tone(n, step * 1.6, type, vol, undefined, i * step));

let lastHover = 0;
const sfx = {
  hover() {
    const now = performance.now();
    if (now - lastHover < 45) return;
    lastHover = now;
    tone(1400, 0.03, "square", 0.02);
  },
  click: () => tone(660, 0.07, "square", 0.05, 990),
  start: () => arp([523, 659, 784, 1047], 0.06),
  hit() {
    noise(0.09, 0.07);
    tone(140, 0.08, "square", 0.04, 60);
  },
  pop: () => tone(900, 0.12, "triangle", 0.06, 200),
  buff: () => arp([440, 554, 659, 880], 0.04, "triangle", 0.06),
  coin() {
    tone(988, 0.08, "square", 0.05);
    tone(1319, 0.35, "square", 0.05, undefined, 0.08);
  },
  level: () => arp([392, 523, 659, 784, 1047], 0.05, "triangle", 0.06),
  ach() {
    arp([659, 784, 988, 1319], 0.08, "triangle", 0.07);
    tone(2637, 0.4, "sine", 0.03, undefined, 0.32);
  },
  win: () => arp([523, 523, 523, 659, 784, 1047], 0.09, "square", 0.05),
  lose: () => arp([392, 370, 349, 262], 0.14, "triangle", 0.06),
  boot: () => arp([131, 262, 523], 0.08, "square", 0.04),
};
type Sfx = keyof typeof sfx;

soundBtn.addEventListener("click", () => {
  soundOn = !soundOn;
  if (soundOn) {
    ctx ??= new AudioContext();
    void ctx.resume();
  }
  soundBtn.setAttribute("aria-pressed", String(soundOn));
  $(".soundLabel", soundBtn).textContent = soundOn ? "Sound on" : "Sound off";
  if (soundOn) {
    sfx.start();
    unlock("sound");
  }
});

// Buttons and links answer back
document.addEventListener("pointerover", (e) => {
  const el = (e.target as Element).closest?.(
    "[data-sfx], .selItem, .ch, .hero-card, .stat",
  );
  if (el && !el.contains(e.relatedTarget as Node)) sfx.hover();
});
document.addEventListener("click", (e) => {
  const el = (e.target as Element).closest?.<HTMLElement>("[data-sfx]");
  if (!el) return;
  const name = el.dataset.sfx;
  if (name === "none") return;
  (sfx[name as Sfx] ?? sfx.click)();
});

/* ───────────────────────── Screen FX ───────────────────────── */

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  color: string;
  g: number;
  img?: HTMLImageElement;
  spin?: number;
  rot?: number;
};
const fx = $<HTMLCanvasElement>(".fx");
const fg = fx.getContext("2d")!;
const parts: Particle[] = [];
let fxRunning = false;
let dpr = Math.min(devicePixelRatio || 1, 2);

function sizeFx() {
  dpr = Math.min(devicePixelRatio || 1, 2);
  fx.width = innerWidth * dpr;
  fx.height = innerHeight * dpr;
}
sizeFx();
addEventListener("resize", sizeFx);

function fxLoop() {
  fg.setTransform(dpr, 0, 0, dpr, 0, 0);
  fg.clearRect(0, 0, innerWidth, innerHeight);
  fg.imageSmoothingEnabled = false;
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.life -= 1;
    if (p.life <= 0 || p.y > innerHeight + 80) {
      parts.splice(i, 1);
      continue;
    }
    p.vy += p.g;
    p.vx *= 0.985;
    p.x += p.vx;
    p.y += p.vy;
    const a = Math.min(1, (p.life / p.max) * 2);
    fg.globalAlpha = a;
    if (p.img) {
      p.rot = (p.rot ?? 0) + (p.spin ?? 0);
      fg.save();
      fg.translate(p.x, p.y);
      fg.rotate(p.rot);
      fg.drawImage(p.img, -p.size / 2, -p.size / 2, p.size, p.size);
      fg.restore();
    } else {
      fg.fillStyle = p.color;
      const s = p.size;
      fg.fillRect(Math.round(p.x - s / 2), Math.round(p.y - s / 2), s, s);
    }
  }
  fg.globalAlpha = 1;
  if (parts.length) requestAnimationFrame(fxLoop);
  else {
    fxRunning = false;
    fg.clearRect(0, 0, innerWidth, innerHeight);
  }
}
function addParts(ps: Particle[]) {
  parts.push(...ps);
  if (parts.length > 900) parts.splice(0, parts.length - 900);
  if (!fxRunning) {
    fxRunning = true;
    requestAnimationFrame(fxLoop);
  }
}
const HOT = ["#ec4899", "#ffd23f", "#6ee8ff", "#ffffff"];
function burst(
  x: number,
  y: number,
  n = 16,
  colors = HOT,
  power = 6,
  size = [3, 6],
) {
  if (reduced) return;
  addParts(
    Array.from({ length: n }, () => {
      const a = Math.random() * Math.PI * 2;
      const v = rand(power * 0.35, power);
      const life = randi(28, 52);
      return {
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - power * 0.3,
        life,
        max: life,
        size: randi(size[0], size[1]),
        color: pick(colors),
        g: 0.22,
      };
    }),
  );
}
function confetti(n = 120) {
  if (reduced) return;
  addParts(
    Array.from({ length: n }, () => {
      const life = randi(110, 180);
      return {
        x: rand(0, innerWidth),
        y: rand(-120, -10),
        vx: rand(-1.5, 1.5),
        vy: rand(1, 4),
        life,
        max: life,
        size: randi(5, 10),
        color: pick(HOT),
        g: 0.06,
      };
    }),
  );
}
function spriteRain(n = 70) {
  addParts(
    Array.from({ length: n }, (_, i) => {
      const life = 260;
      return {
        x: rand(0, innerWidth),
        y: rand(-600, -40),
        vx: rand(-0.8, 0.8),
        vy: rand(1, 3),
        life,
        max: life,
        size: randi(36, 72),
        color: "",
        g: 0.05,
        img: spriteImg(spriteNames[i % spriteNames.length]),
        spin: rand(-0.05, 0.05),
      };
    }),
  );
}

// Clicking anywhere throws sparks
addEventListener("pointerdown", (e) => {
  html.classList.add("cursor-down");
  if (e.pointerType === "mouse" && e.button !== 0) return;
  burst(e.clientX, e.clientY, 10, HOT, 4, [2, 4]);
});
addEventListener("pointerup", () => html.classList.remove("cursor-down"));

/* ───────────────────────── Cursor ───────────────────────── */

if (finePointer && !reduced) {
  html.classList.add("has-cursor");
  const dot = $(".cursor");
  const ring = $(".ring");
  let mx = innerWidth / 2,
    my = innerHeight / 2,
    rx = mx,
    ry = my;
  addEventListener(
    "pointermove",
    (e) => {
      mx = e.clientX;
      my = e.clientY;
      dot.style.transform = `translate(${mx}px, ${my}px)`;
      const hot = (e.target as Element).closest?.(
        "a, button, .unit, .hero-card, .ch, [data-tilt]",
      );
      html.classList.toggle("cursor-hot", !!hot);
    },
    { passive: true },
  );
  document.addEventListener("pointerleave", () => {
    dot.style.opacity = ring.style.opacity = "0";
  });
  document.addEventListener("pointerenter", () => {
    dot.style.opacity = ring.style.opacity = "";
  });
  const follow = () => {
    rx += (mx - rx) * 0.22;
    ry += (my - ry) * 0.22;
    ring.style.transform = `translate(${rx}px, ${ry}px)`;
    requestAnimationFrame(follow);
  };
  follow();
}

/* ───────────────────────── Achievements ───────────────────────── */

const ACH: Record<string, [string, string]> = {
  play: ["▶", "Press start"],
  watch: ["◉", "Film critic"],
  hello: ["★", "Welcome, Player 1"],
  sound: ["♪", "Turn it up"],
  arena: ["⚔", "Entered the arena"],
  rally: ["▲", "Rally the troops"],
  victory: ["♛", "First victory"],
  shopper: ["◆", "Window shopper"],
  coin: ["●", "Big spender"],
  max: ["✦", "Max level"],
  konami: ["↑", "Old school"],
};
const unlocked = new Set<string>();
const toasts = $(".toasts");
function unlock(id: string) {
  if (!ACH[id]) return;
  if (unlocked.has(id)) return;
  unlocked.add(id);
  const [icon, name] = ACH[id];
  const t = document.createElement("div");
  t.className = "toast";
  t.innerHTML = `<i>${icon}</i><div><small>Achievement unlocked · ${unlocked.size}/${Object.keys(ACH).length}</small><strong></strong></div>`;
  t.querySelector("strong")!.textContent = name;
  toasts.append(t);
  sfx.ach();
  setTimeout(() => t.remove(), 4300);
}

/* ───────────────────────── Boot ───────────────────────── */

const skipBoot =
  reduced ||
  !!location.hash ||
  (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming)
    ?.type === "back_forward";
let resolveBoot = () => {};
/** Resolves once the boot screen (if any) has gone */
const booted = new Promise<void>((r) => (resolveBoot = r));
function afterBoot() {
  html.classList.add("booted");
  resolveBoot();
  if (!reduced) setTimeout(() => unlock("hello"), 1600);
}
if (skipBoot || !document.querySelector(".boot")) {
  html.classList.add("boot-skip");
  afterBoot();
} else {
  setTimeout(afterBoot, 1350);
}

/* ───────────────────────── HUD ───────────────────────── */

const xpFill = $(".xpBar i");
const lvlEl = $(".lvl b");
let level = 1;
function onScroll() {
  html.classList.toggle("scrolled", scrollY > 20);
  const max = document.documentElement.scrollHeight - innerHeight;
  const p = max > 0 ? Math.min(1, scrollY / max) : 0;
  const raw = p * 9;
  const lv = Math.min(10, 1 + Math.floor(raw + 0.0001));
  xpFill.style.setProperty("--xp", lv >= 10 ? "1" : String(raw % 1));
  if (lv !== level) {
    const up = lv > level;
    level = lv;
    lvlEl.textContent = String(lv);
    if (up) {
      html.classList.remove("levelup");
      void html.offsetWidth;
      html.classList.add("levelup");
      sfx.level();
      if (lv === 10) unlock("max");
    }
  }
}
addEventListener("scroll", onScroll, { passive: true });
onScroll();

const navLinks = $$<HTMLAnchorElement>(".hudNav a");
{
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        navLinks.forEach((a) =>
          a.classList.toggle("on", a.hash === `#${e.target.id}`),
        );
      }),
    { rootMargin: "-45% 0px -50% 0px" },
  );
  navLinks.forEach((a) => {
    const target = a.hash && document.querySelector(a.hash);
    if (target && a.pathname === location.pathname) io.observe(target);
  });
}

/* ───────────────────────── Konami code ───────────────────────── */

{
  const code = [
    "ArrowUp",
    "ArrowUp",
    "ArrowDown",
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight",
    "ArrowLeft",
    "ArrowRight",
    "b",
    "a",
  ];
  let i = 0;
  addEventListener("keydown", (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    i = k === code[i] ? i + 1 : k === code[0] ? 1 : 0;
    if (i < code.length) return;
    i = 0;
    spriteRain(reduced ? 20 : 80);
    confetti(100);
    arp([523, 659, 784, 1047, 1319, 1568], 0.06);
    unlock("konami");
  });
}

// Leaving for a game counts
document.addEventListener("click", (e) => {
  if ((e.target as Element).closest?.("a[data-play]")) unlock("play");
});

export {
  $,
  $$,
  rand,
  randi,
  pick,
  wait,
  reduced,
  finePointer,
  html,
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
};
