// Makes a small web copy of every article's round cover and finds the sky it
// sits in: the colours just inside the circle's top and bottom edges, so the
// circle melts into its card. Run with `npm run covers` after adding a post.
import { readdir, readFile, writeFile, mkdir, access } from "node:fs/promises";
import { join, basename, dirname, extname } from "node:path";
import sharp from "sharp";

const root = new URL("..", import.meta.url).pathname;
const out = "/images/writing/covers";
await mkdir(join(root, "public", out), { recursive: true });

const files = [];
const walk = async (dir) => {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) await walk(p);
    else if (p.endsWith(".md")) files.push(p);
  }
};
await walk(join(root, "src/content/articles"));

const hex = (c) =>
  "#" + c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");

// Pictures already shown elsewhere, with skies picked by eye
const picked = {
  "/images/articles/2026/making-the-most-of-honours-project/cover.webp": {
    img: "/images/writing/carleton/honours.webp",
    sky: "linear-gradient(160deg, #202642, #3f52a6 70%, #8aa6de)",
  },
  "/images/articles/2024/carleton-cs-coop-explained/cover.webp": {
    img: "/images/writing/carleton/coop.webp",
    sky: "linear-gradient(180deg, #9fc8f3, #daf0ff)",
  },
  "/images/articles/2026/beginners-guide-to-observability/cover.webp": {
    img: "/images/writing/covers/beginners-guide-to-observability.webp",
    sky: "linear-gradient(160deg, #1c1d45, #34358a 70%, #6d70c4)",
  },
};
const exists = (p) =>
  access(p).then(
    () => true,
    () => false,
  );

const covers = {};
for (const f of files) {
  const image = (await readFile(f, "utf8")).match(
    /^image:\s*"?([^"\n]+)"?/m,
  )?.[1];
  if (!image || image.endsWith("default.png") || covers[image]) continue;
  if (picked[image]) {
    covers[image] = picked[image];
    continue;
  }
  const src = join(root, "public", image);
  const { data, info } = await sharp(src)
    .resize(200, 200, { fit: "fill" })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  // The average opaque colour in a small patch
  const patch = (cx, cy) => {
    const sum = [0, 0, 0];
    let n = 0;
    for (let y = cy - 4; y <= cy + 4; y++)
      for (let x = cx - 4; x <= cx + 4; x++) {
        const i = (y * info.width + x) * 4;
        if (data[i + 3] < 250) continue;
        sum[0] += data[i];
        sum[1] += data[i + 1];
        sum[2] += data[i + 2];
        n++;
      }
    return n ? sum.map((v) => v / n) : null;
  };
  const top = patch(100, 12) ?? patch(100, 20);
  const bottom = patch(100, 187) ?? patch(100, 180);
  if (!top || !bottom) continue;
  // Named for the post's folder, or the file itself when it has none
  const folder = basename(dirname(image));
  const name = `${/^\d{4}$/.test(folder) ? basename(image, extname(image)) : folder}.webp`;
  const to = join(root, "public", out, name);
  if (!(await exists(to)))
    await sharp(src)
      .resize(720, 720, { fit: "inside" })
      .webp({ quality: 82 })
      .toFile(to);
  covers[image] = {
    img: `${out}/${name}`,
    sky: `linear-gradient(180deg, ${hex(top)}, ${hex(bottom)})`,
  };
}

// Sorted, so a new post only adds its own lines
const sorted = Object.fromEntries(Object.entries(covers).sort());
await writeFile(
  join(root, "src/data/covers.json"),
  JSON.stringify(sorted, null, 2) + "\n",
);
console.log(`${Object.keys(covers).length} covers`);
