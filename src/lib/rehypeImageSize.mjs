// Gives each image in a post, from /public, its width and height, so the page
// keeps its place while it loads, and loads it only as it nears the screen.
import sharp from "sharp";
import { fileURLToPath } from "node:url";

const publicDir = fileURLToPath(new URL("../../public", import.meta.url));
const sizes = new Map();

const size = (src) => {
  if (!sizes.has(src))
    sizes.set(
      src,
      sharp(publicDir + decodeURI(src))
        .metadata()
        .then(({ width, height }) => ({ width, height }))
        .catch(() => null),
    );
  return sizes.get(src);
};

const images = (node, found = []) => {
  if (node.type === "element" && node.tagName === "img") found.push(node);
  for (const child of node.children ?? []) images(child, found);
  return found;
};

export default function rehypeImageSize() {
  return async (tree) => {
    await Promise.all(
      images(tree).map(async (img) => {
        const p = img.properties;
        if (typeof p.src !== "string" || !p.src.startsWith("/")) return;
        p.loading ??= "lazy";
        p.decoding ??= "async";
        if (p.width || p.height) return;
        const s = await size(p.src);
        if (s) Object.assign(p, s);
      }),
    );
  };
}
