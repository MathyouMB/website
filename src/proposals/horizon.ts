import { ripple } from "./art";

const FRAG = `precision highp float;
uniform vec2 r; uniform float t, s;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){
  vec2 p=gl_FragCoord.xy/r;
  float asp=r.x/r.y, x=(p.x-.5)*max(asp,.9);
  // Signed height above the edge of a very large circle
  float R=1.75, d=length(vec2(x,p.y-.36+R))-R;
  float side=x/max(asp,.9)*2.;
  float drift=.5+.5*sin(side*2.+t*.22);
  vec3 bg=vec3(.976,.98,.988), blue=vec3(.318,.478,1.), lilac=vec3(.62,.56,1.), sky=vec3(.66,.80,1.);
  // Everything dims evenly towards the sides, so no colour is left behind.
  // On phones the arc runs off both edges instead.
  float fade=.5+.5*cos(3.14159*clamp(abs(side)*(asp<.9?.5:1.02),0.,1.));
  vec3 tint=mix(blue,lilac,drift*.5);
  float up=max(d,0.), e=max(-d,0.);
  vec3 air=mix(bg,mix(sky,lilac,drift*.6),exp(-up*5.)*.6*fade);
  air=mix(air,tint,exp(-up*17.)*.8*fade);
  // The ground starts bright at the rim, deepens just below it, then clears
  vec3 ground=mix(bg,sky,exp(-e*7.)*fade);
  ground=mix(ground,blue,exp(-pow((e-.045)/.085,2.))*.95*fade);
  ground=mix(ground,vec3(1.),exp(-e*75.)*.85*fade);
  float px=1.2/r.y;
  vec3 col=mix(ground,air,smoothstep(-px,px,d));
  col+=(h(gl_FragCoord.xy)-.5)*.028;
  gl_FragColor=vec4(col,1.);
}`;

/** A planet's edge with light coming over it. */
export const horizon = (c: HTMLCanvasElement) => ripple(c, FRAG);
