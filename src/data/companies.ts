/**
 * Each company's logo as an app icon on a panel in the company's colours,
 * used for its jobs and projects. `pad` keeps a logo that runs to its
 * picture's edges off the icon's, and `bg` matches the icon to a logo drawn
 * on its own colour, so no white shows.
 */
export type Brand = {
  logo: string;
  panel: string;
  pad?: string;
  bg?: string;
  bare?: boolean;
  /** The shadow under a bare logo, tinted to suit a light panel */
  shade?: string;
};

export const companies: Record<string, Brand> = {
  GitLab: {
    logo: "/images/companies/gitlab.png",
    panel: "linear-gradient(160deg, #fff4ec, #fcd9c4)",
  },
  Jobber: {
    logo: "/images/companies/jobber.png",
    bg: "#02293a",
    panel: "linear-gradient(160deg, #eef4f6, #cfdfe5)",
  },
  Shopify: {
    logo: "/images/companies/shopify.png",
    pad: "14%",
    panel: "linear-gradient(160deg, #f3f9e8, #d6ebb8)",
  },
  // The Carleton Computer Science Society, host of talks and events
  CCSS: {
    logo: "/images/companies/ccss.png",
    panel: "#fff",
    pad: "4%",
  },
  Cohere: {
    logo: "/images/companies/cohere.png",
    pad: "16%",
    panel: "linear-gradient(160deg, #f6f1ea, #e6dccd)",
  },
};
