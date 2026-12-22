// Builds the card art for CCSS talk posters, "zoomed out": the poster's
// illustration (no text), whole and smaller, on a backdrop in the poster's
// style. See docs/ccss-poster-art.md. Run with `npm run poster-art`.
import sharp from "sharp";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const from = join(root, "brand/posters/ccss");
const to = join(root, "public/images/presentations/posters");

// [original poster, crop x0, y0, x1, y1 (fractions of the poster), accent,
//  tint strength]. The crop is just the illustration, below the date line.
// The accent is the poster's corner ribbon colour (or its date line's, if it
// has no ribbon). Tint strength is how far the blob is mixed toward white:
// 0.72 by default, higher for a fainter blob.
const posters = [
  [
    "fields-in-computer-science-what-is-software-engineering.png",
    0.02,
    0.425,
    0.98,
    1,
    "#fdc536",
  ],
  ["find-your-first-internship.jpg", 0.06, 0.45, 0.94, 0.98, "#50b0e8"],
  ["find-your-first-tech-job-2023.jpg", 0, 0.445, 1, 1, "#4cb47c", 0.86],
  ["find-your-first-tech-job-2024.jpg", 0.04, 0.44, 0.96, 1, "#5a7bff"],
  ["land-your-first-tech-job.png", 0, 0.465, 1, 1, "#4d85ff"],
  [
    "why-computer-science-students-are-struggling-to-find-jobs.jpg",
    0,
    0.528,
    1,
    1,
    "#fe7a0e",
  ],
  ["introduction-to-app-deployment.png", 0.34, 0.2, 0.98, 0.8],
  ["careers-in-computer-science.png", 0.66, 0.878, 1, 1, "#00bf63"],
  ["future-of-tech-careers.png", 0, 0.5, 1, 1, "#ff5784"],
];

// Every card's art is this size, 6:5
const W = 1080;
const H = 900;

const hex = (c) =>
  "#" +
  c
    .map((v) =>
      Math.round(Math.max(0, Math.min(255, v)))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const rgb = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
// A steady scatter, the same on every build
const rand = (n) => (((Math.sin(n * 91.7 + 13.1) * 43758.5453) % 1) + 1) % 1;

for (const [file, x0, y0, x1, y1, accent, soft = 0.72] of posters) {
  const src = join(from, file);
  const out = join(to, file.replace(/\.(png|jpg)$/, "-art.webp"));

  // 1. Crop to the illustration
  const { width: w, height: h } = await sharp(src).metadata();
  const art = await sharp(src)
    .extract({
      left: Math.round(x0 * w),
      top: Math.round(y0 * h),
      width: Math.round((x1 - x0) * w),
      height: Math.round((y1 - y0) * h),
    })
    .flatten({ background: "#fff" })
    .png()
    .toBuffer();

  // 2. Read its paper colour from its corners; a dark one (Battlesnake) keeps
  // its own ground, the rest sit on white
  const { data, info } = await sharp(art)
    .resize(120, 120, { fit: "fill" })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const px = (x, y) => {
    const i = (y * 120 + x) * info.channels;
    return [data[i], data[i + 1], data[i + 2]];
  };
  const paper = [px(1, 1), px(118, 1), px(1, 118), px(118, 118)].reduce(
    (a, c) => a.map((v, i) => v + c[i] / 4),
    [0, 0, 0],
  );
  const dark = (paper[0] + paper[1] + paper[2]) / 3 < 110;
  // Its main colour (the average of its strongly coloured pixels), for a
  // dark poster's blob
  let sum = [0, 0, 0];
  let n = 0;
  for (let i = 0; i < data.length; i += info.channels) {
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    if (Math.max(r, g, b) - Math.min(r, g, b) > 70 && Math.max(r, g, b) > 90) {
      sum = [sum[0] + r, sum[1] + g, sum[2] + b];
      n++;
    }
  }
  const main = n ? sum.map((v) => v / n) : [81, 122, 255];
  const ground = dark ? paper : [255, 255, 255];

  // 3. The backdrop: ground, a soft blob in the accent's tint, a few dots and
  // four-point sparkles around the edges, as on the posters
  const acc = accent ? rgb(accent) : null;
  const blob = acc
    ? hex(mix(acc, [255, 255, 255], soft))
    : hex(mix(paper, main, 0.28));
  const dot = acc
    ? soft > 0.8
      ? hex(mix(acc, [255, 255, 255], 0.45))
      : accent
    : hex(mix(paper, [255, 255, 255], 0.25));
  let shapes = "";
  for (let k = 0; k < 14; k++) {
    const x = rand(k) * W;
    const y = rand(k + 40) * H;
    if (x > W * 0.14 && x < W * 0.86 && y > H * 0.12 && y < H * 0.88) continue;
    const r = 5 + rand(k + 80) * 9;
    shapes +=
      k % 3 === 0
        ? `<path d="M${x} ${y - r * 1.6}L${x + r * 0.45} ${y - r * 0.45}L${x + r * 1.6} ${y}L${x + r * 0.45} ${y + r * 0.45}L${x} ${y + r * 1.6}L${x - r * 0.45} ${y + r * 0.45}L${x - r * 1.6} ${y}L${x - r * 0.45} ${y - r * 0.45}Z" fill="${dot}"/>`
        : `<circle cx="${x}" cy="${y}" r="${r}" fill="${dot}" opacity="0.9"/>`;
  }
  const bg =
    Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <rect width="100%" height="100%" fill="${hex(ground)}"/>
    <path d="M${W * 0.2} ${H * 0.28}C${W * 0.32} ${H * 0.06} ${W * 0.7} ${H * 0.04} ${W * 0.84} ${H * 0.24}C${W * 0.98} ${H * 0.44} ${W * 0.92} ${H * 0.8} ${W * 0.7} ${H * 0.9}C${W * 0.48} ${H * 1.0} ${W * 0.16} ${H * 0.92} ${W * 0.09} ${H * 0.68}C${W * 0.03} ${H * 0.48} ${W * 0.1} ${H * 0.4} ${W * 0.2} ${H * 0.28}Z" fill="${blob}"/>
    ${shapes}
  </svg>`);

  // 4. Lift an off-white paper to pure white, so no faint box shows on the
  // blob; then size the art to 74% of the card
  const lift = dark ? 1 : Math.min(1.12, 255 / Math.max(1, Math.min(...paper)));
  const lifted =
    lift > 1.001 ? await sharp(art).linear(lift, 0).png().toBuffer() : art;
  const sized = await sharp(lifted)
    .resize(Math.round(W * 0.74), Math.round(H * 0.74), { fit: "inside" })
    .png()
    .toBuffer({ resolveWithObject: true });

  // 5. Fade the crop's edges to the ground colour, so no straight cut shows
  const { width: fw, height: fh } = sized.info;
  const f = Math.round(Math.min(fw, fh) * 0.09);
  const mask = await sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${fw}" height="${fh}"><rect x="${f}" y="${f}" width="${fw - 2 * f}" height="${fh - 2 * f}" rx="${f}" fill="#fff"/></svg>`,
    ),
  )
    .blur(f * 0.6)
    .png()
    .toBuffer();
  const sheet = await sharp({
    create: {
      width: fw,
      height: fh,
      channels: 4,
      background: { r: ground[0], g: ground[1], b: ground[2], alpha: 1 },
    },
  })
    .composite([{ input: mask, blend: "dest-out" }])
    .png()
    .toBuffer();
  const faded = await sharp(sized.data)
    .composite([{ input: sheet, blend: "over" }])
    .png()
    .toBuffer();

  // 6. Lay it on the backdrop. Multiply lets the white of the poster vanish
  // into the blob while the illustration's own whites stay white where they
  // sit on white ground; a dark poster is simply laid over its own ground.
  await sharp(bg)
    .composite([
      {
        input: faded,
        left: Math.round((W - fw) / 2),
        top: Math.round((H - fh) / 2 + H * 0.03),
        blend: dark ? "over" : "multiply",
      },
    ])
    .webp({ quality: 84 })
    .toFile(out);
  console.log(`${file} → ${out.split("/").pop()}`);
}
