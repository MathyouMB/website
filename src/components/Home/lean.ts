/** The leaner home bentos, with less about me (see Bento.astro's `lean`).
 * The photo is square, as the picture is, so none of it is cut off. */
export type Lean = "mid" | "edge" | "left" | "three" | "banner" | "corner";

/** Layouts where the photo is a card: the square photo, then its words */
export const cards: Lean[] = ["mid", "edge", "left", "three"];
