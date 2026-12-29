/** Runs a fragment shader on a canvas while it's on screen. */
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Calls draw(seconds) each frame while the canvas is on screen. */
function run(el: HTMLElement, resize: () => void, draw: (t: number) => void) {
  let raf = 0;
  const tick = (ms: number) => {
    draw(ms / 1000 + 20);
    raf = requestAnimationFrame(tick);
  };
  new ResizeObserver(() => {
    resize();
    draw(performance.now() / 1000 + 20);
  }).observe(el);
  if (still()) return;
  new IntersectionObserver(([e]) => {
    cancelAnimationFrame(raf);
    if (e.isIntersecting) raf = requestAnimationFrame(tick);
  }).observe(el);
}

function fit(c: HTMLCanvasElement, cap = 2) {
  const d = Math.min(devicePixelRatio || 1, cap);
  c.width = Math.max(1, c.clientWidth * d);
  c.height = Math.max(1, c.clientHeight * d);
  return d;
}

/**
 * Draws frag across the whole canvas, every frame. It gets r, t and s.
 *
 * Phones take a page's WebGL contexts away when it sits in the background
 * for a while, and a lost canvas shows the browser's broken-picture face. So
 * the canvas hides until its context comes back, then builds the program
 * again and carries on drawing.
 */
export function ripple(c: HTMLCanvasElement, frag: string) {
  const gl = c.getContext("webgl", { preserveDrawingBuffer: true });
  if (!gl) return;
  const seed = Number(c.dataset.seed ?? 1);
  let ur: WebGLUniformLocation | null = null;
  let ut: WebGLUniformLocation | null = null;
  let us: WebGLUniformLocation | null = null;
  let lost = false;
  const build = () => {
    const prog = gl.createProgram()!;
    const add = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(prog, s);
    };
    add(
      gl.VERTEX_SHADER,
      "attribute vec2 p;void main(){gl_Position=vec4(p,0,1);}",
    );
    add(gl.FRAGMENT_SHADER, frag);
    gl.bindAttribLocation(prog, 0, "p");
    gl.linkProgram(prog);
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW,
    );
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const u = (k: string) => gl.getUniformLocation(prog, k);
    [ur, ut, us] = [u("r"), u("t"), u("s")];
    gl.viewport(0, 0, c.width, c.height);
  };
  const draw = (t: number) => {
    if (lost) return;
    gl.uniform2f(ur, c.width, c.height);
    gl.uniform1f(ut, t);
    gl.uniform1f(us, seed);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  c.addEventListener("webglcontextlost", (e) => {
    e.preventDefault(); // so the browser gives it back
    lost = true;
    c.style.visibility = "hidden";
  });
  c.addEventListener("webglcontextrestored", () => {
    lost = false;
    c.style.visibility = "";
    build();
    draw(performance.now() / 1000 + 20);
  });
  build();
  run(
    c,
    () => {
      fit(c, 2);
      if (!lost) gl.viewport(0, 0, c.width, c.height);
    },
    draw,
  );
}
