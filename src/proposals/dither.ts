import { stage } from "./stage";

// The classic 8 by 8 ordered dither pattern
const bayer = (x: number, y: number) => {
  let v = 0;
  for (let b = 0; b < 3; b++) {
    const [i, j] = [(x >> b) & 1, (y >> b) & 1];
    v |= ((i ^ j) * 2 + j) << (2 * (2 - b));
  }
  return (v + 0.5) / 64;
};

/** A ringed planet drawn with only two inks. */
export function dither(c: HTMLCanvasElement) {
  stage(c, (g) => {
    const buf = document.createElement("canvas");
    const bg = buf.getContext("2d")!;
    return {
      draw(t, w, h) {
        const dot = w < 450 ? 2 : 3;
        const W = Math.ceil(w / dot);
        const H = Math.ceil(h / dot);
        if (buf.width !== W || buf.height !== H) {
          buf.width = W;
          buf.height = H;
        }
        const img = bg.createImageData(W, H);
        const S = Math.min(W, H) * 0.5;
        const a = t * 0.16;
        const [lx, ly, lz] = [
          Math.cos(a) * 0.75,
          0.5,
          0.45 + Math.sin(a) * 0.3,
        ];
        const ll = Math.hypot(lx, ly, lz);
        const roll = -0.38;
        const tilt = 0.31 + Math.sin(t * 0.13) * 0.05;
        const [cr, sr] = [Math.cos(roll), Math.sin(roll)];
        const ball = 0.49;
        for (let j = 0; j < H; j++)
          for (let i = 0; i < W; i++) {
            const px = (i - W / 2) / S;
            const py = (H / 2 - j) / S;
            const x = px * cr + py * sr;
            const y = -px * sr + py * cr;
            let ink = -1;
            const r2 = x * x + y * y;
            const on = r2 < ball * ball;
            if (on) {
              const z = Math.sqrt(ball * ball - r2);
              const light = (px * lx + py * ly + z * lz) / (ball * ll);
              // Faint bands around the planet
              const band = 0.07 * Math.sin((y * 0.95 + z * 0.3) * 34);
              ink = 0.93 - Math.max(0, light) * 0.95 + band;
            }
            // Where this point falls on the tilted ring
            const ry = y / tilt;
            const R = Math.hypot(x, ry);
            if (R > 0.62 && R < 0.99 && !(on && y > 0)) {
              const gap =
                Math.abs(R - 0.8) < 0.014 || Math.abs(R - 0.9) < 0.006;
              if (!gap) {
                const turn = Math.atan2(ry, x) + t * (0.5 - R * 0.3);
                const grain = 0.5 + 0.5 * Math.sin(R * 95);
                ink = 0.3 + grain * 0.24 + 0.2 * Math.sin(turn * 2);
              } else if (!on) ink = -1;
            }
            if (ink < 0) continue;
            const m = bayer(i, j);
            if (ink < m) continue;
            const deep = ink - 0.62 > m * 0.5;
            const o = (j * W + i) * 4;
            img.data[o] = deep ? 20 : 81;
            img.data[o + 1] = deep ? 34 : 122;
            img.data[o + 2] = deep ? 107 : 255;
            img.data[o + 3] = 255;
          }
        bg.putImageData(img, 0, 0);
        g.clearRect(0, 0, w, h);
        g.imageSmoothingEnabled = false;
        g.drawImage(buf, 0, 0, W * dot, H * dot);
      },
    };
  });
}
