import type { APIRoute } from "astro";
import { PHOTO, renderShareCard } from "../../lib/shareCard";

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
      art: [PHOTO],
    }),
    { headers: { "Content-Type": "image/jpeg" } },
  );
