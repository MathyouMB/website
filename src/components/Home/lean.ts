import type { Spot } from "./spots";

/** The leaner home bentos, with less about me (see Bento.astro's `lean`).
 * Each keeps the bento's mix of shapes: Featured tall, the article wide,
 * and the square photo beside one small square tile. */
export type Lean = "wave" | "chat" | "games" | "clock" | "flip" | "mirror";

/** What fills the small square beside the photo: a wave hello linking to
 * About, or one of the spot tiles (Spot.astro) */
export const tiles: Record<Lean, "wave" | Spot> = {
  wave: "wave",
  chat: "chat",
  games: "games",
  clock: "clock",
  flip: "links",
  mirror: "wave",
};
