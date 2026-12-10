import { readFile } from "node:fs/promises";
import path from "node:path";
import satori, { type Font } from "satori";
import sharp, { type Region } from "sharp";

/**
 * Renders the 1200×630 image shown when a page is shared (Slack, LinkedIn,
 * iMessage, etc). Cards are generated at build time by src/pages/og.
 */

export const CARD_WIDTH = 1200;
export const CARD_HEIGHT = 630;

export interface CardArt {
  /** Path to an image in /public */
  src: string;
  /** Part of the source image to use, when the whole image doesn't suit a circle */
  crop?: Region;
}

interface CardText {
  label: string;
  /** Path to a 2:1 SVG flag in /public, shown before the label instead of a dot */
  flag?: string;
  title: string;
  subtitle?: string;
}

export interface ShareCard {
  text: CardText;
  /** Hex color for the label, rings, and glow */
  accent: string;
  /** One image fills a single large circle, three form a cluster */
  art?: [CardArt] | [CardArt, CardArt, CardArt];
  /** An SVG that fills the card in place of the usual rings, as on the home page */
  backdrop?: string;
  /** The title's weight. Bold unless set */
  titleWeight?: 500 | 700;
  /** Shows the logo's symbol beside the domain */
  logo?: boolean;
  /** Where a single image's circle goes, when not in the usual place */
  circle?: Circle;
  /** Scales the label and its flag, 1 being the usual size */
  labelScale?: number;
}

const AUTHOR = "Matthew MacRae-Bovell";
const DOMAIN = "matthewmacraebovell.com";
/** Photo used as card art, and as the byline avatar when the art is something else */
export const PHOTO: CardArt = { src: "/images/me2.jpeg" };

const PADDING = 72;
const TEXT_WIDTH = 590;
const ART_CENTER = { x: 930, y: 315 };

export interface Circle {
  cx: number;
  cy: number;
  r: number;
}

const SINGLE_CIRCLE: Circle[] = [
  { cx: ART_CENTER.x, cy: ART_CENTER.y, r: 215 },
];
const CIRCLE_CLUSTER: Circle[] = [
  { cx: 860, cy: 225, r: 155 },
  { cx: 1048, cy: 395, r: 95 },
  { cx: 875, cy: 480, r: 88 },
];

const fromRoot = (...parts: string[]) => path.join(process.cwd(), ...parts);

const loadFont = async (
  file: string,
  name: string,
  weight: Font["weight"],
): Promise<Font> => ({
  name,
  weight,
  style: "normal",
  data: await readFile(fromRoot("node_modules/geist/dist/fonts", file)),
});

const fonts = Promise.all([
  loadFont("geist-sans/Geist-Regular.ttf", "Geist", 400),
  loadFont("geist-sans/Geist-Medium.ttf", "Geist", 500),
  loadFont("geist-sans/Geist-SemiBold.ttf", "Geist", 600),
  loadFont("geist-sans/Geist-Bold.ttf", "Geist", 700),
  loadFont("geist-mono/GeistMono-Medium.ttf", "Geist Mono", 500),
]);

const circleImage = async ({ src, crop }: CardArt, radius: number) => {
  const size = radius * 2;
  const mask = Buffer.from(
    `<svg width="${size}" height="${size}"><circle cx="${radius}" cy="${radius}" r="${radius}"/></svg>`,
  );

  let image = sharp(fromRoot("public", src));
  if (crop) image = image.extract(crop);

  return image
    .resize(size, size, { fit: "cover" })
    .ensureAlpha()
    .composite([{ input: mask, blend: "dest-in" }])
    .png()
    .toBuffer();
};

/** Off-white page color, soft glows, and the rings from the homepage hero */
const background = (accent: string, circles: Circle[]) => {
  const { x, y } = ART_CENTER;
  const rings = [262, 335, 425, 530, 650]
    .map(
      (r, i) =>
        `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.94}" fill="none"
          stroke="url(#ring)" stroke-width="2" opacity="${0.62 - i * 0.11}"
          transform="rotate(${i * 67 - 30} ${x} ${y})"/>`,
    )
    .join("");
  const plates = circles
    .map(
      (c) => `<circle cx="${c.cx}" cy="${c.cy}" r="${c.r + 8}" fill="#fff"/>`,
    )
    .join("");

  return Buffer.from(`
    <svg xmlns="http://www.w3.org/2000/svg" width="${CARD_WIDTH}" height="${CARD_HEIGHT}">
      <defs>
        <radialGradient id="glowA">
          <stop offset="0" stop-color="${accent}" stop-opacity="0.12"/>
          <stop offset="1" stop-color="${accent}" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="glowB">
          <stop offset="0" stop-color="#6ea0ff" stop-opacity="0.07"/>
          <stop offset="1" stop-color="#6ea0ff" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="ring">
          <stop offset="0" stop-color="${accent}"/>
          <stop offset="1" stop-color="${accent}" stop-opacity="0.08"/>
        </linearGradient>
      </defs>
      <rect width="100%" height="100%" fill="#f9fafc"/>
      <ellipse cx="${x}" cy="${y}" rx="560" ry="480" fill="url(#glowA)"/>
      <ellipse cx="180" cy="40" rx="520" ry="360" fill="url(#glowB)"/>
      ${rings}
      ${plates}
    </svg>`);
};

const titleSize = ({ title, subtitle }: CardText) => {
  if (subtitle && title.length > 24) return 64;
  if (title.length <= 32) return 80;
  if (title.length <= 48) return 68;
  if (title.length <= 64) return 60;
  return 52;
};

type Style = Record<string, string | number>;
const box = (style: Style, ...children: unknown[]) => ({
  type: "div",
  props: { style: { display: "flex", ...style }, children },
});

const dot = (color: string) =>
  box({
    width: 12,
    height: 12,
    marginRight: 14,
    borderRadius: 6,
    backgroundColor: color,
  });

const flagImage = async (src: string, scale: number) => {
  // Rasterized first because sharp skips SVGs embedded in another SVG
  const png = await sharp(fromRoot("public", src))
    .resize(176, 88)
    .png()
    .toBuffer();
  return {
    type: "img",
    props: {
      src: `data:image/png;base64,${png.toString("base64")}`,
      width: 44 * scale,
      height: 22 * scale,
      style: { marginRight: 16 * scale, borderRadius: 3 * scale },
    },
  };
};

const LOGO = "brand/svg/mark/mark-blue.svg";

const logoImage = async () => {
  // Four times the size it's shown, so it stays sharp
  const png = await sharp(fromRoot(LOGO), { density: 600 })
    .resize({ height: 112 })
    .png()
    .toBuffer();
  const { width = 112, height = 112 } = await sharp(png).metadata();
  return {
    type: "img",
    props: {
      src: `data:image/png;base64,${png.toString("base64")}`,
      width: (width / height) * 28,
      height: 28,
      style: { marginRight: 14 },
    },
  };
};

const textLayer = async (
  text: CardText,
  accent: string,
  avatar: boolean,
  {
    titleWeight = 700,
    logo = false,
    labelScale = 1,
  }: Pick<ShareCard, "titleWeight" | "logo" | "labelScale">,
) => {
  const { label, flag, title, subtitle } = text;
  const layout = box(
    {
      width: "100%",
      height: "100%",
      boxSizing: "border-box",
      flexDirection: "column",
      justifyContent: "space-between",
      padding: PADDING,
      fontFamily: "Geist",
      color: "#0f172a",
    },
    box(
      {
        alignItems: "center",
        fontFamily: "Geist Mono",
        fontSize: 22 * labelScale,
        letterSpacing: "0.06em",
        textTransform: "uppercase",
        color: "#64748b",
      },
      flag ? await flagImage(flag, labelScale) : dot(accent),
      label,
    ),
    box(
      { flexDirection: "column", width: TEXT_WIDTH },
      box(
        {
          fontSize: titleSize(text),
          fontWeight: titleWeight,
          // Lighter type is set tighter, as on the home page
          letterSpacing: titleWeight < 700 ? "-0.055em" : "-0.04em",
          lineHeight: 1.06,
          textWrap: "balance",
        },
        title,
      ),
      ...(subtitle
        ? [
            box(
              {
                marginTop: 24,
                fontSize: 28,
                lineHeight: 1.4,
                color: "#64748b",
                textWrap: "balance",
              },
              subtitle,
            ),
          ]
        : []),
    ),
    // Left padding leaves room for the avatar, which is composited separately
    box(
      {
        flexDirection: "column",
        justifyContent: "flex-end",
        height: 56,
        paddingLeft: avatar ? 74 : 0,
      },
      // The home card's title is already the name
      ...(title === AUTHOR
        ? []
        : [box({ fontSize: 24, fontWeight: 600, lineHeight: 1.2 }, AUTHOR)]),
      box(
        {
          alignItems: "center",
          fontSize: 20,
          lineHeight: 1.3,
          color: "#64748b",
        },
        ...(logo ? [await logoImage()] : []),
        DOMAIN,
      ),
    ),
  );

  const svg = await satori(layout as Parameters<typeof satori>[0], {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    fonts: await fonts,
  });
  return Buffer.from(svg);
};

export const renderShareCard = async ({
  text,
  accent,
  art,
  backdrop,
  titleWeight,
  logo,
  circle,
  labelScale,
}: ShareCard) => {
  const images: CardArt[] = art ?? [];
  const circles = circle
    ? [circle]
    : images.length === 1
      ? SINGLE_CIRCLE
      : CIRCLE_CLUSTER;
  const showAvatar = images.length > 0 && images[0].src !== PHOTO.src;
  const avatar = { cx: PADDING + 28, cy: CARD_HEIGHT - PADDING - 28, r: 28 };

  const layers = await Promise.all(
    [
      ...images.map((image, i) => ({ image, circle: circles[i] })),
      ...(showAvatar ? [{ image: PHOTO, circle: avatar }] : []),
    ].map(async ({ image, circle }) => ({
      input: await circleImage(image, circle.r),
      left: circle.cx - circle.r,
      top: circle.cy - circle.r,
    })),
  );

  // JPEG keeps cards small enough for apps that skip large preview images
  // A backdrop has no plates of its own, so they go on top of it
  const plates = backdrop
    ? [
        {
          input: Buffer.from(
            `<svg xmlns="http://www.w3.org/2000/svg" width="${CARD_WIDTH}" height="${CARD_HEIGHT}">${images
              .map(
                (_, i) =>
                  `<circle cx="${circles[i].cx}" cy="${circles[i].cy}" r="${circles[i].r + 8}" fill="#fff"/>`,
              )
              .join("")}</svg>`,
          ),
        },
      ]
    : [];

  return sharp(backdrop ? Buffer.from(backdrop) : background(accent, circles))
    .composite([
      ...plates,
      ...layers,
      {
        input: await textLayer(text, accent, showAvatar, {
          titleWeight,
          logo,
          labelScale,
        }),
      },
    ])
    .flatten({ background: "#f9fafc" })
    .jpeg({ quality: 90, chromaSubsampling: "4:4:4", mozjpeg: true })
    .toBuffer();
};

/* Blog posts */

import { pieces, inks, marks } from "../components/Home/marks";

export interface PostCard {
  title: string;
  /** "Writing / Carleton University" */
  crumbs: string[];
  /** "January 1, 2026 · 17 min read" */
  meta: string;
  /** The post's cover in /public, shown in the circle */
  cover?: string;
}

const POST_ART = { cx: 912, cy: 315, r: 214 };

/** The page colour, a soft blue glow, and the cover's rings, as on the post */
const postBackdrop = () => {
  const { cx, cy, r } = POST_ART;
  return Buffer.from(`
    <svg xmlns="http://www.w3.org/2000/svg" width="${CARD_WIDTH}" height="${CARD_HEIGHT}">
      <defs>
        <radialGradient id="glow">
          <stop offset="0" stop-color="#517aff" stop-opacity="0.13"/>
          <stop offset="1" stop-color="#517aff" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="100%" height="100%" fill="#f9fafc"/>
      <ellipse cx="${cx}" cy="${cy}" rx="420" ry="400" fill="url(#glow)"/>
      <circle cx="${cx}" cy="${cy}" r="${r + 26}" fill="none" stroke="#517aff" stroke-opacity="0.09" stroke-width="2"/>
      <circle cx="${cx}" cy="${cy}" r="${r + 10}" fill="#f9fafc" stroke="#517aff" stroke-opacity="0.2" stroke-width="2"/>
    </svg>`);
};

/** An SVG from the repo as a crisp PNG for satori, shown at `height` */
const svgImage = async (svg: Buffer, height: number) => {
  const png = await sharp(svg, { density: 600 })
    .resize({ height: height * 4 })
    .png()
    .toBuffer();
  const { width = 1, height: h = 1 } = await sharp(png).metadata();
  return {
    type: "img",
    props: {
      src: `data:image/png;base64,${png.toString("base64")}`,
      width: (width / h) * height,
      height,
    },
  };
};

/** The cover a post has before it gets its own illustration */
const PLACEHOLDER_COVER = "/images/articles/default.png";

/** For a post with no illustration yet: the logo's mark on a soft blue circle */
const brandCircle = async (radius: number) => {
  const size = radius * 2;
  const mark = await sharp(fromRoot(LOGO), { density: 600 })
    .resize({ width: Math.round(size * 0.42) })
    .png()
    .toBuffer();
  return sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
        <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#e3eaff"/><stop offset="1" stop-color="#c5d3ff"/>
        </linearGradient></defs>
        <circle cx="${radius}" cy="${radius}" r="${radius}" fill="url(#sky)"/>
      </svg>`,
    ),
  )
    .composite([{ input: mark, gravity: "center" }])
    .png()
    .toBuffer();
};

const postTitleSize = (title: string) =>
  title.length <= 36
    ? 64
    : title.length <= 52
      ? 56
      : title.length <= 64
        ? 50
        : 44;

export const renderPostCard = async ({
  title,
  crumbs,
  meta,
  cover,
}: PostCard) => {
  const [piece, ink] = marks.Writing;
  const size = postTitleSize(title);
  const logo = await svgImage(
    await readFile(
      fromRoot("brand/svg/logo-horizontal/logo-horizontal-blue.svg"),
    ),
    40,
  );
  const mark = await svgImage(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1" width="64" height="64"><path d="${pieces[piece]}" fill="${inks[ink]}"/></svg>`,
    ),
    18,
  );

  const layout = box(
    {
      width: "100%",
      height: "100%",
      boxSizing: "border-box",
      flexDirection: "column",
      justifyContent: "space-between",
      padding: PADDING,
      fontFamily: "Geist",
      color: "#0f172a",
    },
    logo,
    box(
      { flexDirection: "column", width: 560 },
      box(
        {
          alignItems: "center",
          gap: 14,
          marginBottom: 26,
          fontFamily: "Geist Mono",
          fontSize: 19,
          letterSpacing: "0.06em",
          textTransform: "uppercase",
          color: "#5b6880",
        },
        mark,
        crumbs.join("  /  "),
      ),
      // Word by word, so "Co-op" and "Full-Time" never split across lines
      box(
        {
          flexWrap: "wrap",
          fontSize: size,
          fontWeight: 700,
          letterSpacing: "-0.03em",
          lineHeight: 1.1,
        },
        ...title
          .split(" ")
          .map((word, i, all) =>
            box({ marginRight: i < all.length - 1 ? size * 0.24 : 0 }, word),
          ),
      ),
    ),
    box({ fontSize: 22, color: "#5b6880" }, meta),
  );

  const text = await satori(layout as Parameters<typeof satori>[0], {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    fonts: await fonts,
  });

  const { cx, cy, r } = POST_ART;
  const art =
    cover && cover !== PLACEHOLDER_COVER
      ? await circleImage({ src: cover }, r)
      : await brandCircle(r);
  return sharp(postBackdrop())
    .composite([
      { input: art, left: cx - r, top: cy - r },
      { input: Buffer.from(text) },
    ])
    .flatten({ background: "#f9fafc" })
    .jpeg({ quality: 90, chromaSubsampling: "4:4:4", mozjpeg: true })
    .toBuffer();
};
