/**
 * The options for the small tile under Now in the bento box, to compare at
 * /test/<name>
 */
export const spots = {
  links: "Elsewhere",
  chat: "Coffee chat",
  numbers: "By the numbers",
  clock: "Ottawa time",
  games: "Games",
  carleton: "Carleton",
  subscribe: "Subscribe",
  toolbox: "Toolbox",
} as const;
export type Spot = keyof typeof spots;
