/** The corners of the logo, in a 1 by 1 square */
export const pieces = [
  // Quarter circle
  "M0 0A1 1 0 0 1 1 1H0Z",
  // Leaf
  "M0 1V.5A.5 .5 0 0 1 .5 0H1V.5A.5 .5 0 0 1 .5 1Z",
  // Half circle
  "M0 0H.5A.5 .5 0 0 1 .5 1H0Z",
  // Square
  "M0 0H1V1H0Z",
];

export type Ink = "navy" | "blue" | "tint";

/** The brand inks the marks come in */
export const inks: Record<Ink, string> = {
  navy: "#131c46",
  blue: "#517aff",
  tint: "#c5d3ff",
};

/**
 * Each kind of work has its own corner of the logo and ink, the same wherever
 * it's listed, as the domains on the Engineering page do.
 */
export const marks: Record<string, [piece: number, ink: Ink]> = {
  Engineering: [3, "navy"],
  Research: [1, "blue"],
  Writing: [2, "blue"],
  Blog: [2, "blue"], // the label Writing goes by
  Talks: [0, "navy"],
  Games: [1, "tint"],
  Travel: [0, "blue"],
  Events: [2, "navy"],
};
