// Three takes on the homepage's rotating rings.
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

/** Dense fine lines: each ring is an arc that fades out, as on the site now. */
export function lines(
  c: HTMLCanvasElement,
  { x = 0.7, y = 0.5, count = 44, gap = 11, rgb = "81,122,255", a = 0.55 } = {},
) {
  const g = c.getContext("2d")!;
  let d = 1;
  run(
    c,
    () => (d = fit(c)),
    (t) => {
      const w = c.clientWidth;
      const h = c.clientHeight;
      g.setTransform(d, 0, 0, d, 0, 0);
      g.clearRect(0, 0, w, h);
      g.lineWidth = 1;
      const narrow = w < 800;
      const cx = w * (narrow ? 0.75 : x);
      const cy = h * (narrow ? 0.25 : y);
      for (let i = 0; i < count; i++) {
        const r = 34 + i * gap;
        const turn = t * 0.05 + i * 0.085 + Math.sin(t * 0.12 + i * 0.1) * 0.5;
        const alpha = a * (1 - i / count) ** 0.9;
        const ox = Math.sin(t * 0.17 + i * 0.07) * i * 0.7;
        const oy = Math.cos(t * 0.13 + i * 0.07) * i * 0.5;
        const s = g.createConicGradient(turn, cx + ox, cy + oy);
        s.addColorStop(0, `rgba(${rgb},0)`);
        s.addColorStop(0.45, `rgba(${rgb},${alpha})`);
        s.addColorStop(0.7, `rgba(${rgb},${alpha * 0.7})`);
        s.addColorStop(1, `rgba(${rgb},0)`);
        g.strokeStyle = s;
        g.beginPath();
        g.ellipse(cx + ox, cy + oy, r, r * 0.9, turn, 0, Math.PI * 2);
        g.stroke();
      }
    },
  );
}

/** The rings as orbits of points, tilted in 3D. */
export function points(c: HTMLCanvasElement) {
  const g = c.getContext("2d")!;
  let d = 1;
  run(
    c,
    () => (d = fit(c)),
    (t) => {
      const w = c.clientWidth;
      const h = c.clientHeight;
      g.setTransform(d, 0, 0, d, 0, 0);
      g.clearRect(0, 0, w, h);
      const narrow = w < 800;
      const R = narrow ? w * 0.62 : Math.min(w * 0.36, h * 0.66);
      const cx = w * (narrow ? 0.6 : 0.7);
      const cy = h * (narrow ? 0.27 : 0.5);
      const tilt = 1.02 + Math.sin(t * 0.1) * 0.08;
      const roll = -0.42;
      const [ct, st] = [Math.cos(tilt), Math.sin(tilt)];
      const [cr, sr] = [Math.cos(roll), Math.sin(roll)];
      const rings = 34;
      for (let i = 0; i < rings; i++) {
        const f = 0.2 + (i / rings) * 0.95;
        const n = Math.round(50 + f * 170);
        const spin = (t * 0.07) / f ** 1.2 + i * 0.4;
        for (let j = 0; j < n; j++) {
          const th = (j / n) * Math.PI * 2 + spin;
          const wave =
            Math.sin(th * 3 - t * 0.4 + i * 0.18) * 0.09 * f +
            Math.sin(th * 2 + t * 0.25 + i * 0.1) * 0.06;
          const px = Math.cos(th) * f;
          const py = Math.sin(th) * f;
          const y1 = py * ct - wave * st * 1.6;
          const z = py * st + wave * ct;
          const p = 1 / (1.9 - z * 0.55);
          const sx = px * p * 1.7;
          const sy = y1 * p * 1.7;
          const near = (z + 1.2) / 2.4;
          const glint = 0.5 + 0.5 * Math.sin(th - t * 0.3 + i * 0.12);
          g.globalAlpha = Math.min(1, 0.18 + near * (0.45 + 0.8 * glint ** 2));
          g.fillStyle =
            glint > 0.86 ? "#1d37a8" : i % 3 ? "#517aff" : "#8568f5";
          const size = 1 + near * 1.5;
          g.fillRect(
            cx + (sx * cr - sy * sr) * R,
            cy + (sx * sr + sy * cr) * R,
            size,
            size,
          );
        }
      }
      g.globalAlpha = 1;
    },
  );
}

const FRAG = `precision highp float;
uniform vec2 r; uniform float t, s;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return n(p)*.6+n(p*2.1+3.)*.28+n(p*4.3+7.)*.12;}
void main(){
  vec2 uv=gl_FragCoord.xy/r; vec2 p=(gl_FragCoord.xy-.5*r)/min(r.x,r.y);
  vec2 c=vec2(sin(s*2.4)*.45*max(1.,r.x/r.y*.6),cos(s*1.7)*.32);
  vec2 q=p+.35*vec2(fb(p*1.3+s+t*.05)-.5,fb(p*1.3+s*2.+9.-t*.04)-.5);
  float d=length((q-c)*vec2(1.,1.12));
  float band=fract(d*(5.+mod(s,3.))-t*.04);
  float glass=smoothstep(0.,.85,band)*(1.-smoothstep(.93,1.,band));
  float m=fb(q*1.1+s*3.+t*.03);
  // The brand navy and blue, then two tints of that blue
  vec3 navy=vec3(.075,.11,.275), blue=vec3(.318,.478,1.), soft=vec3(.63,.735,1.), pale=vec3(.925,.95,1.);
  float v=clamp(1.15-d*1.05+(m-.5)*.9+(glass-.5)*.34,0.,1.);
  if(mod(s,2.)<1.) v=1.-v*.92;
  vec3 col=mix(navy,blue,smoothstep(.0,.48,v));
  col=mix(col,soft,smoothstep(.45,.76,v)); col=mix(col,pale,smoothstep(.72,1.,v));
  col+=(h(gl_FragCoord.xy+s)-.5)*.075;
  gl_FragColor=vec4(col,1.);
}`;

/** Pale blue light seen through ribbed glass. */
const GLASS = `precision highp float;
uniform vec2 r; uniform float t, s;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){
  vec2 uv=gl_FragCoord.xy/r; float asp=r.x/r.y;
  float ribs=floor(10.+asp*16.);
  float f=fract(uv.x*ribs), k=f-.5;
  float x=(floor(uv.x*ribs)+.5)/ribs+k*(-2.6/ribs)+k*k*k*.18;
  vec2 p=vec2((x-(asp>1.?.8:.6))*asp, uv.y-(asp>1.?.5:.72));
  float w=asp>1.?.8:.4;
  p/=w;
  float a=t*.16;
  p+=.07*vec2(sin(p.y*4.+a*2.),cos(p.x*3.-a*1.6));
  float d=length(p);
  float ring=exp(-pow((d-.36-.03*sin(a))*8.5,2.));
  float ring2=exp(-pow((d-.62+.03*cos(a*1.3))*9.,2.));
  float core=exp(-d*d*38.);
  float ang=.5+.5*sin(atan(p.y,p.x)+a*2.);
  vec3 bg=vec3(.972,.98,.992), blue=vec3(.318,.478,1.), lilac=vec3(.67,.6,1.), navy=vec3(.1,.17,.55);
  vec3 col=mix(bg,mix(blue,lilac,ang),clamp(ring*1.05,0.,1.));
  col=mix(col,mix(lilac,vec3(.6,.76,1.),ang),ring2*.62);
  col=mix(col,navy,core*.85+ring*ring*(1.-ang)*.45);
  float ink=clamp(ring+ring2+core,0.,1.);
  col+=(smoothstep(.75,1.,f)*.1-smoothstep(.28,0.,f)*.075)*(.22+ink);
  col+=(h(gl_FragCoord.xy)-.5)*.03;
  gl_FragColor=vec4(col,1.);
}`;

export const glass = (c: HTMLCanvasElement) => ripple(c, GLASS);

/** The rings as ripples through a grainy blue gradient. */
export function ripple(
  c: HTMLCanvasElement,
  frag = FRAG,
  prepare?: (gl: WebGLRenderingContext) => void,
) {
  const gl = c.getContext("webgl", { preserveDrawingBuffer: true });
  if (!gl) return;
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
  gl.linkProgram(prog);
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(prog, 0, "p");
  gl.vertexAttribPointer(
    gl.getAttribLocation(prog, "p"),
    2,
    gl.FLOAT,
    false,
    0,
    0,
  );
  const u = (k: string) => gl.getUniformLocation(prog, k);
  const [ur, ut, us] = [u("r"), u("t"), u("s")];
  prepare?.(gl);
  const seed = Number(c.dataset.seed ?? 1);
  run(
    c,
    () => {
      fit(c, 1.5);
      gl.viewport(0, 0, c.width, c.height);
    },
    (t) => {
      gl.uniform2f(ur, c.width, c.height);
      gl.uniform1f(ut, t);
      gl.uniform1f(us, seed);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  );
}

export const each = (sel: string, fn: (c: HTMLCanvasElement) => void) =>
  document.querySelectorAll<HTMLCanvasElement>(sel).forEach((c) => fn(c));
