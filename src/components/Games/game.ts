// A game's own page: gameplay that plays as it scrolls into view, a full-size
// player, a play bar that follows you down the page, and a button that wants
// to be pressed.
import {
  $,
  $$,
  rand,
  reduced,
  finePointer,
  tone,
  sfx,
  burst,
  confetti,
  unlock,
} from "./shell";

type ClipInfo = { src: string; poster: string; title: string; caption: string };
const clips: ClipInfo[] = JSON.parse($("#clips").textContent || "[]");

/* Title letters pop on hover */
$$(".title .ch").forEach((l) =>
  l.addEventListener("pointerenter", () => {
    l.classList.remove("pop");
    void l.offsetWidth;
    l.classList.add("pop");
    tone(rand(500, 1100), 0.06, "square", 0.03);
  }),
);

/* Videos only play while they're on screen */
{
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        const v = e.target as HTMLVideoElement;
        if (e.isIntersecting && !reduced) void v.play().catch(() => {});
        else v.pause();
      }),
    { threshold: 0.25 },
  );
  $$<HTMLVideoElement>("video[data-autoplay], .hero video").forEach((v) =>
    io.observe(v),
  );
  if (reduced) $$<HTMLVideoElement>(".hero video").forEach((v) => v.pause());
}

/* Tilt */
if (!reduced && finePointer)
  $$("[data-tilt]").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width,
        y = (e.clientY - r.top) / r.height;
      card.style.setProperty("--rx", `${(0.5 - y) * 8}deg`);
      card.style.setProperty("--ry", `${(x - 0.5) * 10}deg`);
    });
    card.addEventListener("pointerleave", () => {
      card.style.removeProperty("--rx");
      card.style.removeProperty("--ry");
    });
  });

/* The play button leans toward the cursor, and goes off when pressed */
$$<HTMLAnchorElement>("[data-magnet]").forEach((btn) => {
  if (!reduced && finePointer) {
    btn.addEventListener("pointermove", (e) => {
      const r = btn.getBoundingClientRect();
      btn.style.setProperty(
        "--mx",
        `${(e.clientX - r.left - r.width / 2) * 0.18}px`,
      );
      btn.style.setProperty(
        "--my",
        `${(e.clientY - r.top - r.height / 2) * 0.3}px`,
      );
    });
    btn.addEventListener("pointerleave", () => {
      btn.style.removeProperty("--mx");
      btn.style.removeProperty("--my");
    });
  }
});
$$<HTMLAnchorElement>("a[data-play]").forEach((a) =>
  a.addEventListener("click", () => {
    const r = a.getBoundingClientRect();
    burst(
      r.left + r.width / 2,
      r.top + r.height / 2,
      50,
      undefined,
      11,
      [4, 8],
    );
    confetti(80);
  }),
);

/* Play bar: shows once the hero's buttons have scrolled away */
{
  const bar = document.querySelector<HTMLElement>("[data-bar]");
  const cta = $("[data-cta]");
  const final = $(".final");
  if (bar) {
    let ctaGone = false,
      finalHere = false;
    const sync = () => bar.classList.toggle("show", ctaGone && !finalHere);
    new IntersectionObserver(([e]) => {
      ctaGone = !e.isIntersecting && e.boundingClientRect.top < 0;
      sync();
    }).observe(cta);
    new IntersectionObserver(([e]) => {
      finalHere = e.isIntersecting;
      sync();
    }).observe(final);
  }
}

/* Full-size player */
{
  const dialog = $<HTMLDialogElement>("[data-lightbox]");
  const video = $<HTMLVideoElement>("video", dialog);
  const title = $(".lbText strong", dialog);
  const caption = $(".lbText span", dialog);
  let cur = 0;
  const show = (i: number) => {
    cur = (i + clips.length) % clips.length;
    const c = clips[cur];
    video.src = c.src;
    video.poster = c.poster;
    title.textContent = c.title;
    caption.textContent = c.caption;
    void video.play().catch(() => {});
  };
  $$<HTMLButtonElement>("[data-clip]").forEach((b) =>
    b.addEventListener("click", () => {
      show(Number(b.dataset.clip));
      dialog.showModal();
      unlock("watch");
    }),
  );
  $$<HTMLButtonElement>(".lbNav", dialog).forEach((b) =>
    b.addEventListener("click", () => show(cur + Number(b.dataset.dir))),
  );
  $(".lbClose", dialog).addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) dialog.close();
  });
  dialog.addEventListener("close", () => video.pause());
  dialog.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      sfx.click();
      show(cur + (e.key === "ArrowRight" ? 1 : -1));
    }
  });
}
