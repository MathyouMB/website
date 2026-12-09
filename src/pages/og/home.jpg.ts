import type { APIRoute } from "astro";
import {
  CARD_HEIGHT,
  CARD_WIDTH,
  PHOTO,
  renderShareCard,
} from "../../lib/shareCard";
import { snapshot } from "../../components/Home/galaxy";

/**
 * The home page's galaxy, as it looks a while after the page opens, with the
 * stars thinned out behind the words as they are on the page.
 */
const galaxy = () => {
  const stars = snapshot("Close up", CARD_WIDTH, CARD_HEIGHT, 30)
    .map(
      (s) =>
        `<rect x="${s.x.toFixed(1)}" y="${s.y.toFixed(1)}" width="${s.size.toFixed(2)}" height="${s.size.toFixed(2)}" fill="${s.colour}" fill-opacity="${s.alpha.toFixed(2)}"/>`,
    )
    .join("");
  return `
    <svg xmlns="http://www.w3.org/2000/svg" width="${CARD_WIDTH}" height="${CARD_HEIGHT}">
      <defs>
        <radialGradient id="calm" cx="0.3" cy="0.5" r="0.55">
          <stop offset="0.45" stop-color="#f9fafc" stop-opacity="0.88"/>
          <stop offset="1" stop-color="#f9fafc" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="corner" cx="0.12" cy="0.9" r="0.3">
          <stop offset="0.4" stop-color="#f9fafc" stop-opacity="1"/>
          <stop offset="1" stop-color="#f9fafc" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="100%" height="100%" fill="#f9fafc"/>
      ${stars}
      <rect width="100%" height="100%" fill="url(#calm)"/>
      <!-- Keeps the logo and the address clear -->
      <rect width="100%" height="100%" fill="url(#corner)"/>
    </svg>`;
};

export const GET: APIRoute = async () =>
  new Response(
    await renderShareCard({
      text: {
        label: "Ottawa, Canada",
        flag: "/images/canada-flag.svg",
        title: "Matthew MacRae-Bovell",
        subtitle: "Building things, sharing ideas, and exploring what's next.",
      },
      accent: "#517aff",
      backdrop: galaxy(),
      // The photo sits over the middle of the spiral
      art: [PHOTO],
      circle: { cx: 955, cy: CARD_HEIGHT / 2, r: 210 },
      titleWeight: 500,
      labelScale: 0.75,
      logo: true,
    }),
    { headers: { "Content-Type": "image/jpeg" } },
  );
