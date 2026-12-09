import { ripple } from "./art";
import { flat } from "./flat";

/**
 * Scenes in cut, grainy paper, in the brand navy, blue and tints of that blue.
 * They work at any shape, from a square thumbnail to a wide blog header: the
 * scene always fits and the paper behind it fills the rest.
 *
 * Each one comes in six versions, set with data-tone on the canvas:
 * - flat, the default: the scenes as plain geometry, in flat.ts
 * - calm: fine with less blue, kept for accents, and neutral paper
 * - fine: inky with small extra details
 * - inky: solid navy, blue and tint on near-white paper
 * - soft: the same with less navy and bluer paper
 * - deep: dark backgrounds
 */
export const scenes = [
  "agent", // an AI agent among many facts, wired to the three it depends on
  "code", // a city being built between code brackets
  "fault", // services inside a test's braces, with a storm hitting one of them
  "key", // a key in front of the list of permissions it grants
  "emoji", // faces from sad to happy, the main one half seen by a computer
  "telemetry", // three windows: logs, a metric and a trace
  "cap", // a stack of books with a cap on top, and a project page beside it
  "review", // a code change with a question and an approval on it
] as const;
export type Scene = (typeof scenes)[number];

const FRAG = `precision highp float;
uniform vec2 r; uniform float t, s, k, l;
// Chooses between the deep and soft versions. Soft tones are 0 for navy, .48
// for blue, .78 for tint and 1 for white
float pick(float deep,float soft){return l>.5?soft:deep;}
// Chooses between the soft version and the inky one, which has more navy and
// whiter paper
float inky(float soft,float more){return l>1.5?more:soft;}
// Whether to draw the small extra details
bool fine(){return l>2.5;}
// Chooses between the usual tone and the one with less blue
float calm(float usual,float less){return l>3.5?less:usual;}
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
  return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x),u.y);}
mat2 turn(float a){float c=cos(a),q=sin(a);return mat2(c,-q,q,c);}
// Distances to simple shapes, below zero inside
float seg(vec2 p,vec2 a,vec2 b){vec2 u=p-a,w=b-a;return length(u-w*clamp(dot(u,w)/dot(w,w),0.,1.));}
float box(vec2 p,vec2 b,float c){vec2 d=abs(p)-b+c;return length(max(d,0.))+min(max(d.x,d.y),0.)-c;}
float side(vec2 p,vec2 a,vec2 b){return (p.x-a.x)*(b.y-a.y)-(p.y-a.y)*(b.x-a.x);}
float tri(vec2 p,vec2 a,vec2 b,vec2 c){
  float d=min(seg(p,a,b),min(seg(p,b,c),seg(p,c,a)));
  float x=side(p,a,b), y=side(p,b,c), z=side(p,c,a);
  return x>0.&&y>0.&&z>0.||x<0.&&y<0.&&z<0.?-d:d;
}

// Tones run from 0, navy, through blue at about .45, to 1, nearly white.
// Slow layers of paper behind every scene
float ground(vec2 p,float tone,vec2 c){
  tone=min(.96,tone+inky(0.,.045));
  vec2 q=p+.3*vec2(n(p*1.5+s+t*.06)-.5,n(p*1.5+s*2.+9.-t*.05)-.5);
  float d=length(q-c), b=fract(d*4.2-t*.05);
  float glass=smoothstep(0.,.85,b)*(1.-smoothstep(.93,1.,b));
  return clamp(tone+(d-.5)*pick(-.2,.05)+(glass-.5)*pick(.2,inky(.09,.075)),0.,1.);
}
// Lays a sheet of paper: a lit rim, a drifting sheen and a soft shadow
vec2 here;
float lay(float v,float e,float tone){
  if(e>=0.) return max(0.,v-pick(.2,inky(.1,.085))*exp(-e*pick(22.,30.)));
  float sheen=pick(.055,.022)*sin(here.x*3.6-here.y*4.4-t*.7);
  return clamp(tone+sheen+pick(.12,.04)*smoothstep(.016,.002,-e),0.,1.);
}
// A small mark, with no rim or shadow
float ink(float v,float e,float tone){return e<0.?tone:v;}
// A line that draws itself, waits, then leaves the way it came in
float drawn(vec2 p,vec2 a,float to,float size,float start){
  float c=mod(t-start,9.), x=mix(a.x,to,smoothstep(0.,1.1,c)), from=mix(a.x,to,smoothstep(7.8,8.9,c));
  return seg(p,vec2(min(from,x-.001),a.y),vec2(x,a.y))-size*smoothstep(0.,.06,x-from)+(x-from<.004?1.:0.);
}
// A window with a title bar
float window(float v,vec2 p,vec2 b,float tone,float bar){
  float e=box(p,b,.045);
  v=lay(v,e,tone);
  if(e<0.&&p.y>b.y-.085) v=bar;
  for(int i=0;i<3;i++) v=ink(v,length(p-vec2(-b.x+.05+float(i)*.045,b.y-.043))-.013,bar>.5?.1:.95);
  return v;
}

float fact(float v,vec2 p,vec2 c,float size,float on){
  float d=length(p-c-.012*vec2(sin(t*.6+c.x*9.),cos(t*.5+c.y*9.)))-size;
  v=lay(v,d,mix(pick(.2,.78),pick(.9,.48),on));
  v=lay(v,d+size*.38,mix(pick(.28,.97),pick(.5,1.),on));
  return on>.5?ink(v,d+size*.7,pick(1.,.02)):v;
}
float wire(float v,vec2 p,vec2 a,vec2 b,float o){
  if(p.x<a.x||p.x>b.x) return v;
  float m=(p.x-a.x)/(b.x-a.x), y=mix(a.y,b.y,smoothstep(0.,1.,m));
  float steep=6.*m*(1.-m)*(b.y-a.y)/(b.x-a.x);
  // Pulses run from each fact to the agent
  return lay(v,abs(p.y-y)/sqrt(1.+steep*steep)-.017,pick(.42,.48)+pick(.5,-.46)*pow(.5+.5*cos(p.x*13.+t*2.6+o),8.));
}
float agent(vec2 p){
  float v=ground(p,pick(.14,.9),vec2(-.3,0.));
  if(fine()){
    float far=min(min(seg(p,vec2(.06,.4),vec2(.72,.36)),seg(p,vec2(.72,.36),vec2(.93,.06))),min(seg(p,vec2(.93,.06),vec2(.7,-.36)),seg(p,vec2(.7,-.36),vec2(.16,-.4))));
    far=min(far,min(seg(p,vec2(-.72,.34),vec2(-.76,-.1)),min(seg(p,vec2(.47,-.06),vec2(.7,-.36)),seg(p,vec2(.47,-.06),vec2(.93,.06)))));
    v=ink(v,far-.0035,.74);
  }
  // Facts it doesn't need
  v=fact(v,p,vec2(-.72,.34),.06,0.); v=fact(v,p,vec2(.06,.4),.045,0.);
  v=fact(v,p,vec2(.72,.36),.075,0.); v=fact(v,p,vec2(.47,-.06),.05,0.);
  v=fact(v,p,vec2(.7,-.36),.06,0.); v=fact(v,p,vec2(.16,-.4),.05,0.);
  v=fact(v,p,vec2(-.76,-.1),.04,0.); v=fact(v,p,vec2(.93,.06),.05,0.);
  // And the three it does
  vec2 a=vec2(-.06,.0);
  v=wire(v,p,a,vec2(.36,.28),0.); v=wire(v,p,a,vec2(.68,.12),2.); v=wire(v,p,a,vec2(.4,-.26),4.);
  v=fact(v,p,vec2(.36,.28),.1,1.); v=fact(v,p,vec2(.68,.12),.085,1.); v=fact(v,p,vec2(.4,-.26),.115,1.);
  if(fine()) for(int i=0;i<3;i++){
    // A small moon circles each fact it depends on
    float f=float(i), z=i==0?.135:i==1?.117:.152, w=t*(.5+f*.12)+f*2.;
    vec2 c=p-(i==0?vec2(.36,.28):i==1?vec2(.68,.12):vec2(.4,-.26));
    v=ink(v,abs(length(c)-z)-.0028,.7);
    v=ink(v,length(c-z*vec2(cos(w),sin(w)))-.0125,.03);
  }
  vec2 q=p-vec2(-.34,.012*sin(t*.9));
  // Shoulders, neck and chest
  v=lay(v,box(q-vec2(0.,-.52),vec2(.36,.2),.15),pick(.4,inky(.48,.03)));
  v=lay(v,box(q-vec2(0.,-.5),vec2(.17,.12),.05),pick(.16,inky(.04,.48)));
  for(int i=0;i<3;i++) v=ink(v,length(q-vec2(float(i)*.085-.085,-.44))-.021,.5+.45*sin(t*2.+float(i)*2.));
  v=lay(v,box(q-vec2(0.,-.28),vec2(.085,.08),.02),pick(.22,.04));
  if(fine()){
    vec2 m=vec2(abs(q.x),q.y);
    v=ink(v,min(abs(q.y+.25),abs(q.y+.285))-.005+(abs(q.x)>.07?1.:0.),.48);
    v=ink(v,abs(length(m-vec2(.255,-.43))-.03)-.006,.48);
  }
  // Head
  v=lay(v,seg(q,vec2(0.,.2),vec2(0.,.35))-.016,.5);
  v=lay(v,length(q-vec2(0.,.375))-.042,pick(.95,.48));
  v=lay(v,box(q-vec2(0.,.0),vec2(.335,.085),.04),pick(.3,.04));
  v=lay(v,box(q,vec2(.285,.235),.11),pick(.62,calm(.48,.98)));
  v=lay(v,box(q-vec2(0.,.0),vec2(.235,.18),.085),pick(.08,.03));
  if(fine()){
    vec2 m=vec2(abs(q.x),q.y);
    v=ink(v,length(m-vec2(.24,.195))-.0105,.8);
    v=ink(v,length(m-vec2(.24,-.195))-.0105,.8);
    v=ink(v,min(abs(q.y-.03),abs(q.y+.03))-.005+(m.x<.295||m.x>.325?1.:0.),.48);
    // Light on the visor
    if(box(q,vec2(.225,.17),.08)<0.) v=ink(v,min(abs(q.x*.8+q.y-.2)-.02,abs(q.x*.8+q.y-.265)-.008),.14);
  }
  float open=1.-.88*smoothstep(.97,1.,sin(t*1.1));
  vec2 look=vec2(.04,.02+.03*sin(t*.5));
  for(int i=0;i<2;i++){
    vec2 e=q-look-vec2(float(i)*.19-.095,0.);
    v=ink(v,(length(e/vec2(1.,open))-.046)*open,.97);
  }
  return ink(v,seg(q-look,vec2(-.045,-.1),vec2(.045,-.1))-.012,.5);
}

float tower(float v,vec2 p,float x,float w,float top,float tone,float o){
  // Rises and settles as if still being built
  top+=.02*sin(t*.6+o);
  vec2 q=p-vec2(x,0.);
  v=lay(v,max(abs(q.x)-w,q.y-top),tone);
  vec2 g=vec2(w*2./3.,.085), u=vec2(q.x+w,top-.035-q.y), c=floor(u/g);
  if(abs(q.x)<w-.012&&c.y>=0.&&q.y>-.33){
    float lit=step(.45,fract(h(c+o)+t*.03));
    v=ink(v,box(fract(u/g)*g-g*.5,vec2(g.x*.27,.024),.006),lit>.5?(tone>.6?pick(.16,1.):pick(.97,1.)):tone+(tone>.6?-.16:.14));
  }
  return v;
}
// The soft version of the city has fewer, clearer buildings, with one going up
float block(float v,vec2 p,float x,float w,float top,float tone,float pane,float cols,float o){
  vec2 q=p-vec2(x,0.);
  v=lay(v,max(abs(q.x)-w,q.y-top),tone);
  vec2 g=vec2((w*2.-.03)/cols,.082), u=vec2(q.x+w-.015,top-.03-q.y), c=floor(u/g);
  if(u.x>0.&&c.x<cols&&c.y>=0.&&q.y>-.27){
    float lit=step(.3,fract(h(c+o)+t*.025));
    v=ink(v,box(fract(u/g)*g-g*.5,vec2(.017,.023),.005),mix(mix(tone,pane,.25),pane,lit));
  }
  return v;
}
float city(vec2 p){
  float v=ground(p,.93,vec2(.0,.1));
  v=lay(v,length(p-vec2(-.17,.2))-.13,.78);
  if(fine()){
    vec2 c=p-vec2(-.36+.02*sin(t*.2),.29);
    v=ink(v,min(min(length(c)-.032,length(c-vec2(.045,.012))-.04),box(c-vec2(.03,-.018),vec2(.085,.016),.016)),.8);
    c=p-vec2(.43-.02*sin(t*.17),.2);
    v=ink(v,min(length(c-vec2(.02,.008))-.03,box(c-vec2(.015,-.012),vec2(.065,.014),.014)),.8);
    // Roofs
    v=ink(v,min(seg(p,vec2(-.33,.03),vec2(-.33,.1))-.004,length(p-vec2(-.33,.105))-.009),.48);
    v=ink(v,min(box(p-vec2(.345,.02),vec2(.028,.022),.004),seg(p,vec2(.29,0.),vec2(.29,.05))-.004),.6);
    v=ink(v,min(box(p-vec2(-.19,.185),vec2(.03,.028),.005),min(seg(p,vec2(-.1,.16),vec2(-.1,.24))-.004,seg(p,vec2(-.118,.215),vec2(-.082,.215))-.004)),.03);
  }
  // Far, middle and near buildings
  v=block(v,p,-.3,.085,.03,calm(.66,.75),1.,2.,1.);
  v=block(v,p,.32,.085,.0,calm(.66,.75),1.,2.,2.);
  v=block(v,p,-.15,.1,.16,calm(.48,.99),calm(1.,.03),3.,3.);
  // The one being built: finished below, open frame above
  vec2 q=p-vec2(.1,0.);
  if(q.y>-.02&&q.y<.19&&abs(q.x)<.115){
    float beam=min(abs(abs(q.x)-.1),min(abs(q.x),min(abs(q.y-.175),abs(q.y-.08))));
    v=ink(v,beam-.0085,.48);
  }
  v=block(v,p,.1,.11,-.02,.03,1.,3.,4.);
  // The crane stands behind its building and swings blocks over to it
  float reach=.04+.1*sin(t*.4), low=.265+.025*sin(t*.8), sway=.01*sin(t*1.3);
  v=ink(v,seg(p,vec2(.27,-.3),vec2(.27,.4))-.0125,.03);
  v=ink(v,seg(p,vec2(-.06,.36),vec2(.38,.36))-.0125,.03);
  v=ink(v,min(seg(p,vec2(.27,.42),vec2(-.06,.365)),seg(p,vec2(.27,.42),vec2(.38,.365)))-.005,.03);
  v=ink(v,box(p-vec2(.36,.33),vec2(.028,.03),.007),.03);
  v=ink(v,seg(p,vec2(reach,.36),vec2(reach+sway,low))-.004,.03);
  v=lay(v,box(p-vec2(reach+sway,low-.027),vec2(.055,.03),.008),.48);
  if(fine()){
    // Lattice on the crane, its cab, and the braces of the open frame
    if(abs(p.x-.27)<.0125&&p.y>-.3&&p.y<.34) v=ink(v,abs(abs(fract(p.y*16.)-.5)*.05-.0125-(p.x-.27)*.5)-.0028,.7);
    if(abs(p.y-.36)<.0125&&p.x>-.05&&p.x<.36) v=ink(v,abs(abs(fract(p.x*16.)-.5)*.05-.0125-(p.y-.36)*.5)-.0028,.7);
    v=ink(v,box(p-vec2(.247,.315),vec2(.026,.028),.006),.03);
    v=ink(v,box(p-vec2(.242,.32),vec2(.013,.013),.003),1.);
    v=ink(v,min(seg(q,vec2(-.1,-.015),vec2(0.,.08)),seg(q,vec2(0.,.08),vec2(.1,.175)))-.004,.6);
  }
  // Ground
  v=lay(v,p.y+.3-.018*sin(p.x*4.+1.),.78);
  v=lay(v,p.y+inky(.4,.42)-.018*sin(p.x*4.6+3.),inky(.48,.03));
  if(fine()){
    // Trees along the hill, and a road
    for(int i=0;i<2;i++){
      float x=i==0?-.425:.445, big=i==0?.033:.028;
      float y=-.3+.018*sin(x*4.+1.);
      vec2 c=p-vec2(x+.003*sin(t+x*9.),y+big*1.75);
      v=ink(v,seg(p,vec2(x,y-.01),vec2(x,y+big*1.5))-.0045,.03);
      v=ink(v,length(c/vec2(1.,1.25))-big,i==0?.03:.48);
    }
    float road=p.y+.46-.018*sin(p.x*4.6+3.);
    v=ink(v,max(abs(road)-.0045,abs(fract(p.x*7.+t*.04)-.5)-.28),.78);
  }
  // Brackets
  vec2 m=vec2(abs(p.x)+.01*sin(t*.9),p.y-.02);
  return lay(v,min(seg(m,vec2(.69,0.),vec2(.53,.25)),seg(m,vec2(.69,0.),vec2(.53,-.25)))-.05,.48);
}
float code(vec2 p){
  float v=ground(p,.8,vec2(0.,.05));
  v=lay(v,length(p-vec2(.2,.2))-.21,pick(.97,.78));
  v=tower(v,p,-.37,.07,.0,pick(.62,.72),1.); v=tower(v,p,-.08,.085,.22,pick(.6,.68),2.); v=tower(v,p,.34,.08,.08,pick(.62,.7),3.);
  v=tower(v,p,-.23,.1,.1,pick(.42,.48),4.); v=tower(v,p,.2,.095,-.04,pick(.4,.48),5.);
  v=tower(v,p,.04,.085,-.1,pick(.1,.04),6.); v=tower(v,p,-.36,.075,-.17,pick(.12,.04),7.);
  // A crane adding the next block
  float swing=.02*sin(t*1.1), reach=-.1+.1*sin(t*.35);
  v=lay(v,seg(p,vec2(.38,-.4),vec2(.38,.37))-.015,.06);
  v=lay(v,seg(p,vec2(-.2,.34),vec2(.5,.34))-.015,.06);
  v=ink(v,min(seg(p,vec2(.38,.43),vec2(-.2,.345)),seg(p,vec2(.38,.43),vec2(.5,.345)))-.006,.06);
  v=lay(v,box(p-vec2(.47,.31),vec2(.035,.035),.008),.06);
  v=ink(v,seg(p,vec2(reach,.34),vec2(reach+swing,.24))-.005,.06);
  v=lay(v,box(p-vec2(reach+swing,.2),vec2(.06,.042),.01),.46);
  // Hills in front
  v=lay(v,p.y+.35-.035*sin(p.x*4.+1.),pick(.42,.78));
  v=lay(v,p.y+.42-.03*sin(p.x*5.+3.),pick(.13,.48));
  vec2 q=vec2(abs(p.x)+.012*sin(t*.9),p.y);
  float c=min(seg(q,vec2(.7,0.),vec2(.54,.3)),seg(q,vec2(.7,0.),vec2(.54,-.3)));
  v=lay(v,c-.062,pick(.1,.48));
  return lay(v,c-.026,pick(.46,.48));
}

// Half of a lightning bolt. The other half is the same, turned around
float spike(vec2 p){return tri(p,vec2(.11,.44),vec2(-.2,-.055),vec2(.05,-.055));}
float server(float v,vec2 q,float o,float hit,float struck){
  v=lay(v,box(q,vec2(.155,.285),.035),mix(pick(.1,inky(.48,.03)),pick(.24,inky(.04,.48)),struck));
  if(fine()){
    vec2 m=vec2(abs(q.x),q.y);
    v=ink(v,box(m-vec2(.1,-.294),vec2(.026,.012),.004),.03);
    v=ink(v,max(box(q-vec2(0.,.266),vec2(.06,.007),.002),.16-abs(fract(q.x*45.)-.5)),struck>.5?1.:.48);
  }
  for(int i=0;i<4;i++){
    vec2 u=q-vec2(0.,.195-float(i)*.13);
    v=lay(v,box(u,vec2(.125,.05),.018),pick(mix(.45,.6,struck)-.3*hit,1.-.5*hit));
    float blink=.55+.42*sin(t*(1.5+fract(o*.37+float(i)*.6))+o*3.+float(i)*2.);
    v=ink(v,length(u-vec2(-.085,0.))-.017,pick(hit>.3?.05:mix(blink,.95,.4),hit>.3?.04:.48-.4*blink));
    v=ink(v,seg(u,vec2(-.02,.014),vec2(.09,.014))-.007,pick(.14,.7));
    v=ink(v,seg(u,vec2(-.02,-.014),vec2(.06,-.014))-.007,pick(.14,.7));
  }
  return v;
}
float fault(vec2 p){
  float v=ground(p,pick(.6,.9),vec2(0.,.35));
  float hit=exp(-mod(t,5.)*2.6);
  v=lay(v,p.y+.39-.02*sin(p.x*4.),pick(.3,.78));
  // The services, joined by cables
  for(int i=0;i<2;i++){
    float x=float(i)*.4-.2, d=p.x-x;
    if(abs(d)<.1) v=lay(v,abs(p.y+.17+.06*(1.-d*d*100.))-.012,pick(.12,.04));
  }
  v=server(v,p-vec2(-.4,-.14),1.,0.,0.);
  v=server(v,p-vec2(.4,-.14),2.,0.,0.);
  v=server(v,p-vec2(.012*hit*sin(t*30.),-.14),3.,hit,1.);
  if(fine()){
    // The healthy ones pass
    for(int i=0;i<2;i++){
      vec2 c=p-vec2(i==0?-.275:.525,.135);
      v=lay(v,length(c)-.05,1.);
      v=ink(v,length(c)-.04,.48);
      v=ink(v,min(seg(c,vec2(-.017,0.),vec2(-.004,-.014)),seg(c,vec2(-.004,-.014),vec2(.019,.014)))-.006,1.);
    }
    // Rain, only where there's sky
    vec2 g=turn(-.2)*p*vec2(17.,9.)+vec2(0.,t*1.6);
    vec2 c=floor(g), f=fract(g)-.5;
    if(abs(p.x)<.34&&p.y>.16&&p.y<.27) v=ink(v,max(abs(f.x)-.07,abs(f.y)-.26)+(h(c)>.7?1.:0.),.5);
  }
  // Every few seconds the storm strikes, and the service recovers
  float drift=.015*sin(t*.5);
  vec2 b=turn(-.06)*(p-vec2(.02,.06))/.56;
  float bolt=min(spike(b),spike(-b))*.56;
  v=lay(v,bolt-pick(.014,.022),pick(.08,1.));
  v=lay(v,bolt,pick(.9+.1*hit,inky(.48-.3*hit,.03+.45*hit)));
  vec2 c=(p-vec2(drift,.29))*1.2;
  float back=min(length(c-vec2(-.2,.09))-.12,min(length(c-vec2(.2,.1))-.13,length(c-vec2(.02,.14))-.14));
  v=lay(v,back/1.2,pick(.4+.3*hit,.74-.2*hit));
  float cloud=min(min(length(c-vec2(-.25,.01))-.085,length(c-vec2(-.11,.06))-.125),min(length(c-vec2(.1,.06))-.14,length(c-vec2(.26,.005))-.09));
  cloud=min(cloud,box(c-vec2(0.,-.03),vec2(.33,.055),.055));
  v=lay(v,cloud/1.2,pick(.13,.05)+.25*hit);
  if(fine()){
    // Light along the top of the cloud, and sparks where the bolt lands
    v=ink(v,max(abs(length(c-vec2(.1,.06))-.112)-.007,.1-dot(normalize(c-vec2(.1,.06)),normalize(vec2(.5,1.)))*.12),.48);
    v=ink(v,max(abs(length(c-vec2(-.11,.06))-.098)-.007,.1-dot(normalize(c-vec2(-.11,.06)),normalize(vec2(-.6,1.)))*.12),.48);
    for(int i=0;i<5;i++){
      float a=-2.7+float(i)*.55;
      vec2 w=vec2(cos(a),sin(a)), o=vec2(-.06,-.17);
      v=ink(v,seg(p,o+w*(.04+.05*(1.-hit)),o+w*(.075+.06*(1.-hit)))-.0075*smoothstep(.04,.3,hit),.03);
    }
  }
  // The test's curly braces
  vec2 m=abs(p);
  float brace=min(seg(m,vec2(.62,.4),vec2(.665,.355)),seg(m,vec2(.665,.355),vec2(.665,.07)));
  return lay(v,min(brace,seg(m,vec2(.665,.07),vec2(.725,0.)))-.027,pick(.97,.48));
}

float key(vec2 p){
  float v=ground(p,pick(.16,.9),vec2(-.35,0.));
  vec2 w=p-vec2(.14,.0);
  v=lay(v,box(w-vec2(.05,.035),vec2(.55,.4),.045),pick(.3,.76));
  v=window(v,w,vec2(.55,.4),pick(.88,1.),pick(.45,inky(.48,.03)));
  // Permissions, each switched on or off separately
  for(int i=0;i<5;i++){
    float f=float(i), y=.235-f*.135;
    float on=smoothstep(-.25,.25,sin(t*.55+f*2.3));
    v=ink(v,abs(w.y-y+.067)-.0025+(abs(w.x)>.5?1.:0.),.74);
    v=ink(v,seg(w,vec2(-.45,y),vec2(.02+.12*sin(f*2.4),y))-.02,pick(.16,.76));
    v=lay(v,seg(w,vec2(.35,y),vec2(.43,y))-.04,mix(pick(.68,.78),pick(.42,.48),on));
    v=lay(v,length(w-vec2(mix(.35,.43,on),y))-.03,1.);
    if(fine()){
      v=ink(v,seg(w,vec2(-.45,y-.036),vec2(-.16+.1*sin(f*3.1),y-.036))-.006,.84);
      v=ink(v,length(w-vec2(.27,y))-.014,mix(.8,.03,on));
    }
  }
  if(fine()){
    v=ink(v,seg(w,vec2(.2,.357),vec2(.47,.357))-.019,.25);
    v=ink(v,abs(length(w-vec2(.205,.359))-.007)-.0025,1.);
    v=ink(v,seg(w,vec2(.235,.357),vec2(.33+.04*sin(t*.6),.357))-.0045,.7);
  }
  // The key
  vec2 q=turn(.5)*(p-vec2(-.31,-.1+.008*sin(t)));
  float ring=abs(length(q-vec2(-.2,0.))-.125)-.06;
  float e=min(ring,seg(q,vec2(-.02,0.),vec2(.5,0.))-.045);
  for(int i=0;i<4;i++){
    float f=float(i), l=.135+.03*sin(t*.9+f*2.2);
    e=min(e,box(q-vec2(.2+f*.092,-l*.5),vec2(.027,l*.5),.012));
  }
  v=lay(v,e-.018,pick(.08,1.));
  v=lay(v,e,pick(.5,.05));
  v=lay(v,abs(length(q-vec2(-.2,0.))-.125)-.026,pick(.8,.48));
  v=lay(v,seg(q,vec2(.02,0.),vec2(.46,0.))-.012,pick(.8,.48));
  if(!fine()) return v;
  // Collars on the shaft, light on the ring, and a tag that swings from it
  v=ink(v,min(abs(q.x-.005),abs(q.x-.035))-.006+(abs(q.y)>.045?1.:0.),1.);
  float a=atan(q.y,q.x+.2);
  v=ink(v,abs(length(q-vec2(-.2,0.))-.135)-.0045+(abs(a-1.9)>.55?1.:0.),1.);
  vec2 from=vec2(-.31,-.1)+turn(-.5)*vec2(-.2,0.)+vec2(-.06,-.11);
  vec2 g=turn(.18+.12*sin(t*1.2))*(p-from);
  v=ink(v,seg(g,vec2(0.,.0),vec2(0.,-.045))-.004,.03);
  v=lay(v,box(g-vec2(0.,-.1),vec2(.045,.06),.014),1.);
  v=ink(v,length(g-vec2(0.,-.06))-.009,.03);
  v=ink(v,min(seg(g,vec2(-.022,-.1),vec2(.022,-.1)),seg(g,vec2(-.022,-.125),vec2(.008,-.125)))-.0055,.48);
  // The pointer that sets a permission
  vec2 m=p-vec2(.6+.012*sin(t*.55),-.235+.01*sin(t*.8));
  float arrow=min(tri(m,vec2(0.,0.),vec2(.015,-.088),vec2(.07,-.05)),seg(m,vec2(.036,-.06),vec2(.057,-.1))-.01);
  v=lay(v,arrow-.011,1.);
  return ink(v,arrow,.03);
}

// mood runs from -1, sad, to 1, happy
float face(float v,vec2 p,float size,float mood,float tone){
  vec2 q=p/size, m=vec2(abs(q.x),q.y);
  v=lay(v,(length(q)-1.)*size,tone);
  v=lay(v,(length(q-vec2(0.,.03))-.84)*size,tone+(tone>.7?-.13:.12));
  float open=1.-.88*smoothstep(.96,1.,sin(t*1.2+size*60.));
  v=ink(v,length((m-vec2(.33,.22))/vec2(1.,1.4*open))-.12,tone<.1?1.:.07);
  float x=clamp(q.x,-.46,.46), y=-.32+mood*(x*x*1.5-.16);
  v=ink(v,length(q-vec2(x,y))-.075,tone<.1?1.:.07);
  if(!fine()) return v;
  float line=tone<.1?1.:.07;
  // Sad faces have worried brows, and happy ones blush
  if(mood<0.) v=ink(v,seg(m,vec2(.2,.53+.1*max(0.,-mood)),vec2(.46,.53-.09*max(0.,-mood)+.03*mood))-.03,line);
  if(mood>.3) v=ink(v,length((m-vec2(.62,-.1))/vec2(1.35,1.))-.085,tone>.55?.6:.74);
  if(mood<-.9){
    float fall=fract(t*.3);
    vec2 d=q-vec2(-.36,-.06-fall*.5);
    v=ink(v,min(length(d)-.085,tri(d,vec2(-.07,.03),vec2(.07,.03),vec2(0.,.19)))+(fall>.85?1.:0.),.6);
  }
  // Light on one shoulder
  return ink(v,abs(length(q)-.9)-.022+(abs(atan(q.y,q.x)-2.25)>.36?1.:0.),tone<.1?.48:1.);
}
float emoji(vec2 p){
  float v=ground(p,pick(.46,.9),vec2(0.,0.));
  // Every emoji sits somewhere between sad and happy
  for(int i=0;i<4;i++){
    float f=float(i);
    vec2 a=i==0?vec2(-.6,.25):i==1?vec2(-.57,-.27):i==2?vec2(.62,.26):vec2(.58,-.24);
    for(int j=0;j<6;j++) v=ink(v,length(p-mix(a,vec2(0.),float(j)*.11+.22))-.011,pick(.9,.48)+pick(-.5,.28)*step(.6,fract(t*.35-float(j)*.16+f*.3)));
  }
  float bob=.014*sin(t*.9);
  v=face(v,p-vec2(-.6,.25+bob),.145,-1.,pick(.2,inky(.64,.0)));
  v=face(v,p-vec2(-.57,-.27-bob),.115,-.35,pick(.36,.62));
  v=face(v,p-vec2(.62,.26-bob),.12,.4,pick(.74,.6));
  v=face(v,p-vec2(.58,-.24+bob),.165,1.,pick(.9,.48));
  v=face(v,p,.355,.75,pick(.9,calm(.48,.97)));
  // Half of the main one is what a computer sees
  float z=.071;
  vec2 i=floor(p/z), c=(i+.5)*z;
  if(p.x>0.&&length(c)<.37){
    v=face(.9,c,.355,.75,pick(.82,calm(.64,.8)))+pick(.13,.2)*sin(t*1.4+h(i)*40.);
    vec2 u=abs(fract(p/z)-.5);
    v=clamp(v-.2*smoothstep(.44,.5,max(u.x,u.y)),0.,1.);
  }
  if(fine()){
    // What the computer is looking at, and points it has already placed
    vec2 m=abs(p-vec2(.19,.0))-vec2(.225,.4);
    float corner=max(min(abs(m.x),abs(m.y)),max(m.x,m.y));
    if(p.x>.1&&m.x>-.06&&m.y>-.06) v=ink(v,corner-.0065,.03);
    for(int j=0;j<6;j++){
      float f=float(j);
      vec2 q=p-vec2(j<3?-.36-f*.17:.3+(f-3.)*.2,(j==1||j==4?.42:-.43)+.01*sin(t+f));
      v=ink(v,max(min(abs(q.x),abs(q.y))-.0035,max(abs(q.x),abs(q.y))-.016),.6);
    }
  }
  // Tiles drifting away from it
  for(int j=0;j<5;j++){
    float f=float(j), go=fract(t*.07+f*.2);
    vec2 at=vec2(.36+go*.2,.16-f*.085+.03*sin(t+f));
    v=ink(v,box(p-at,vec2(.026*(1.-go)),.003),pick(.95-.4*fract(f*.6),.48+.3*fract(f*.6)));
  }
  return v;
}

float telemetry(vec2 p){
  float v=ground(p,pick(.18,.9),vec2(.2,.1));
  float b=.008*sin(t*.8);
  // Logs
  vec2 a=p-vec2(-.35,.1+b);
  v=window(v,a,vec2(.37,.33),pick(.1,.03),pick(.4,calm(.48,.78)));
  for(int i=0;i<5;i++){
    float f=float(i), y=.17-f*.085;
    v=ink(v,length(a-vec2(-.3,y))-.015,i==2?.97:.42);
    v=ink(v,drawn(a,vec2(-.24,y),-.08+.1*fract(f*.618),.018,f*1.7),.45);
    v=ink(v,drawn(a,vec2(.07,y),.18+.13*fract(f*.618+.4),.018,f*1.7+.6),.78);
  }
  if(fine()){
    v=ink(v,seg(a,vec2(.16,.287),vec2(.29,.287))-.015,calm(.7,1.));
    v=ink(v,seg(a,vec2(-.02,.287),vec2(.06,.287))-.015,calm(.2,.48));
    for(int i=0;i<5;i++) v=ink(v,seg(a,vec2(-.345,.17-float(i)*.085),vec2(-.335,.17-float(i)*.085))-.005,.25);
  }
  // A metric
  vec2 c=p-vec2(.36,.13-b);
  v=window(v,c,vec2(.36,.27),pick(.93,1.),pick(.45,inky(.48,.03)));
  if(box(c-vec2(0.,-.045),vec2(.32,.185),.02)<0.){
    vec2 g=abs(fract(c*vec2(11.,14.))-.5);
    v=max(g.x,g.y)>.47?.8:v;
    float w=-.04+.06*sin(c.x*13.+t*1.1)+.035*sin(c.x*27.+t*.8), e=c.y-w;
    float w2=w-.06+.02*sin(c.x*9.-t);
    v=ink(v,e,.66); v=ink(v,c.y-w2,.45);
    v=ink(v,abs(e)*.62-.009,.1);
  }
  if(fine()){
    // The limit, the latest reading, and the figures above the graph
    v=ink(v,max(abs(c.y-.085)-.003,abs(fract(c.x*18.)-.5)-.27)+(abs(c.x)>.31?1.:0.),.03);
    float x=.2, y=-.04+.06*sin(x*13.+t*1.1)+.035*sin(x*27.+t*.8);
    v=ink(v,abs(c.x-x)-.002+(c.y>y||c.y<-.22?1.:0.),1.);
    v=ink(v,length(c-vec2(x,y))-.025,1.);
    v=ink(v,length(c-vec2(x,y))-.0165,.03);
    v=ink(v,seg(c,vec2(.2,.227),vec2(.3,.227))-.013,.48);
    v=ink(v,seg(c,vec2(-.3,.16),vec2(-.2,.16))-.009,.03);
    v=ink(v,seg(c,vec2(-.165,.16),vec2(-.11,.16))-.009,.7);
  }
  // A trace
  vec2 q=p-vec2(.03,-.27+b);
  v=window(v,q,vec2(.53,.18),pick(.52,calm(.48,1.)),pick(.1,.03));
  for(int i=0;i<4;i++){
    float f=float(i), y=.05-f*.058;
    v=ink(v,drawn(q,vec2(-.46+f*.19,y),i==0?.46:-.16+f*.19+.1*fract(f*.7),.019,f*2.25+1.),i==0||i==2?pick(.08,.03):pick(.97,calm(1.,.48)));
  }
  if(fine()){
    v=ink(v,max(abs(fract(q.x*14.)-.5)-.04,abs(q.y-.109)-.009)+(q.x<-.3||q.x>.48?1.:0.),.6);
  }
  // Follows the trace along
  float x=-.48+.96*fract(t*.11);
  return ink(v,box(q-vec2(x,-.045),vec2(.003,.12),.003),pick(.97,calm(1.,.03)));
}

float book(float v,vec2 p,float w,float tone){
  v=lay(v,box(p,vec2(w,.052),.016),tone);
  v=ink(v,box(p-vec2(.03,0.),vec2(w-.01,.033),.004),.95);
  if(abs(p.y)<.03&&p.x>-w+.06&&p.x<w+.015) v=abs(fract(p.y*62.)-.5)>.34?.78:v;
  v=ink(v,box(p-vec2(-w+.035,0.),vec2(.035,.052),.016),tone);
  if(fine()) v=ink(v,min(abs(p.y-.027),abs(p.y+.027))-.0045+(p.x<-w+.004||p.x>-w+.066?1.:0.),tone>.3?1.:.6);
  return v;
}
float cap(vec2 p){
  float v=ground(p,pick(.82,.9),vec2(-.16,.16));
  v=lay(v,length(p-vec2(-.16,.14))-.36,pick(.95,.78));
  v=lay(v,p.y+.385,pick(.4,.76));
  v=lay(v,p.y+.43,pick(.13,inky(.48,.03)));
  // The project itself, pinned up behind the books
  vec2 q=turn(-.1+.012*sin(t*.7))*(p-vec2(.47,-.03));
  v=lay(v,box(q-vec2(.035,-.02),vec2(.215,.31),.02),calm(.45,.76));
  v=lay(v,box(q,vec2(.215,.31),.02),.99);
  v=ink(v,seg(q,vec2(-.14,.235),vec2(.08,.235))-.021,.1);
  v=lay(v,box(q-vec2(0.,.085),vec2(.155,.09),.02),pick(.45,inky(.45,.03)));
  vec2 l=(q-vec2(0.,.085))/.19;
  v=ink(v,min(spike(l),spike(-l)),.8+.2*sin(t*1.8));
  for(int i=0;i<5;i++) v=ink(v,seg(q,vec2(-.14,-.055-float(i)*.048),vec2(.14-.1*fract(float(i)*.618),-.055-float(i)*.048))-.0095,calm(.5,.74));
  if(fine()){
    v=ink(v,box(turn(.12)*(q-vec2(0.,.305)),vec2(.055,.02),.003),.74);
    v=ink(v,abs(box(q-vec2(0.,.085),vec2(.143,.078),.014))-.002,.48);
  }
  // Books
  v=book(v,p-vec2(-.17,-.333),.35,pick(.1,.04));
  v=book(v,p-vec2(-.13,-.228),.3,pick(.46,calm(.48,.72)));
  v=book(v,p-vec2(-.2,-.123),.315,pick(.2,.04));
  v=book(v,p-vec2(-.15,-.018),.25,pick(.5,.48));
  if(fine()){
    // A ribbon marking a page
    vec2 g=p-vec2(.085,-.16);
    v=ink(v,max(box(g,vec2(.013,.05),.001),.0-(g.y+.05-abs(g.x)*1.1)),.48);
    // Coffee, with steam
    vec2 u=p-vec2(-.645,-.325);
    v=lay(v,abs(length(u-vec2(-.052,.005))-.027)-.008,.48);
    v=lay(v,max(box(u,vec2(.052,.062),.014),0.-.062-u.y),.48);
    v=ink(v,abs(u.y-.02)-.007+(abs(u.x)>.052?1.:0.),1.);
    for(int i=0;i<2;i++){
      float f=float(i), x=-.018+f*.036+.01*sin(u.y*45.-t*2.+f*2.);
      v=ink(v,abs(u.x-x)-.0045+(u.y<.08||u.y>.15+f*.025?1.:0.),.66);
    }
  }
  // The cap
  vec2 c=p-vec2(-.17,.165+.01*sin(t*1.1));
  float under=max(box(c-vec2(0.,-.06),vec2(.17,.11),.05),-c.y-.125-.05*(1.-c.x*c.x*34.));
  v=lay(v,under,pick(.22,.48));
  vec2 m=abs(c-vec2(0.,.085));
  float rim=dot(m-vec2(.4,0.),normalize(vec2(.165,.4)));
  float board=rim<0.?rim:seg(m,vec2(.4,0.),vec2(0.,.165));
  v=lay(v,board,pick(.09,.04));
  v=ink(v,abs(board+.04)-.004,pick(.42,.48));
  float sway=.045*sin(t*1.5);
  vec2 a=vec2(0.,.085), d=vec2(.27,.05), g=vec2(.27+sway,-.13);
  v=lay(v,min(seg(c,a,d),seg(c,d,g))-.009,.97);
  v=lay(v,length((c-a)/vec2(1.5,1.))-.02,.97);
  v=lay(v,tri(c,g,g+vec2(-.032+sway*.3,-.1),g+vec2(.032+sway*.3,-.1))-.01,.6);
  return ink(v,length(c-g)-.02,.97);
}

float review(vec2 p){
  float v=ground(p,pick(.5,.9),vec2(-.2,.1));
  // The old version, behind
  vec2 o=p-vec2(-.31,.07);
  v=window(v,o,vec2(.4,.33),pick(.72,1.),pick(.4,.74));
  for(int i=0;i<5;i++) v=ink(v,seg(o,vec2(-.32,.17-float(i)*.09),vec2(-.1+.12*fract(float(i)*.618),.17-float(i)*.09))-.017,pick(.5,.78));
  // The change
  vec2 c=p-vec2(.07,-.04);
  v=window(v,c,vec2(.49,.39),pick(.09,.03),pick(.42,calm(.48,.78)));
  for(int i=0;i<7;i++){
    float f=float(i), y=.235-f*.088;
    bool gone=i==2, made=i==3||i==4;
    if((gone||made)&&abs(c.y-y)<.044&&abs(c.x)<.49) v=gone?pick(.2,.12):pick(.34,.28);
    v=ink(v,seg(c,vec2(-.435,y),vec2(-.42,y))-.008,.36);
    float from=-.35+(i==0||i==6?0.:.07), mid=from+.1+.12*fract(f*.618), to=mid+.14+.2*fract(f*.618+.45);
    if(made) v=ink(v,min(drawn(c,vec2(from,y),mid,.018,(f-3.)*1.5),drawn(c,vec2(mid+.06,y),to,.018,(f-3.)*1.5+.5)),.97);
    else{
      v=ink(v,seg(c,vec2(from,y),vec2(mid,y))-.018,gone?.08:.45);
      v=ink(v,seg(c,vec2(mid+.06,y),vec2(to,y))-.018,gone?.08:.68);
    }
  }
  if(fine()){
    v=ink(v,seg(c,vec2(-.22,.347),vec2(-.06,.347))-.017,calm(.25,1.));
    v=ink(v,seg(c,vec2(-.2,.347),vec2(-.11,.347))-.005,calm(1.,.03));
    // Minus for the line that went, plus for the two that came
    for(int i=0;i<3;i++){
      vec2 m=abs(c-vec2(-.385,.235-(float(i)+2.)*.088));
      float sign=max(m.y-.0045,m.x-.0135);
      if(i>0) sign=min(sign,max(m.x-.0045,m.y-.0135));
      v=ink(v,sign,i==0?.6:1.);
    }
    v=ink(v,box(c-vec2(-.265,-.36),vec2(.0035,.017),.001)+(fract(t*.8)>.5?1.:0.),1.);
    v=ink(v,seg(c,vec2(.465,-.2),vec2(.465,.0))-.0065,.3);
  }
  // A question, with someone typing
  vec2 q=p-vec2(.49,.19+.009*sin(t*.8));
  v=lay(v,min(box(q,vec2(.2,.125),.07),tri(q,vec2(-.17,-.2),vec2(-.15,-.06),vec2(-.03,-.09))),pick(.95,.48));
  for(int i=0;i<3;i++){
    float f=float(i), up=.02*max(0.,sin(t*3.2-f*.8));
    v=ink(v,length(q-vec2(f*.095-.095,up))-.026,pick(.1,1.));
  }
  if(fine()){
    vec2 m=q-vec2(.185,.12);
    v=lay(v,length(m)-.058,1.);
    float e=length(m)-.046;
    v=ink(v,e,.78);
    v=ink(v,max(e,min(length(m-vec2(0.,.012))-.017,length((m-vec2(0.,-.045))/vec2(1.15,1.))-.032)),.03);
  }
  // And an approval
  vec2 g=p-vec2(.5,-.22-.009*sin(t*.8+1.));
  v=lay(v,length(g)-.135,.5);
  v=lay(v,length(g)-.105,.97);
  return ink(v,min(seg(g,vec2(-.048,-.002),vec2(-.012,-.04)),seg(g,vec2(-.012,-.04),vec2(.054,.04)))-.016,.1);
}

float scene(vec2 p){
  here=p;
  if(k<.5) return agent(p);
  if(k<1.5) return l>.5?city(p):code(p);
  if(k<2.5) return fault(p);
  if(k<3.5) return key(p);
  if(k<4.5) return emoji(p);
  if(k<5.5) return telemetry(p);
  if(k<6.5) return cap(p);
  return review(p);
}
vec3 tint(float v){
  if(l>.5){
    vec3 c=mix(vec3(.075,.11,.275),vec3(.318,.478,1.),smoothstep(.04,.46,v));
    c=mix(c,l>3.5?vec3(.845,.868,.918):vec3(.773,.827,1.),smoothstep(.5,.78,v));
    return mix(c,vec3(.985,.99,1.),smoothstep(.8,1.,v));
  }
  vec3 navy=vec3(.075,.11,.275), blue=vec3(.318,.478,1.), soft=vec3(.63,.735,1.), pale=vec3(.925,.95,1.);
  vec3 c=mix(navy,blue,smoothstep(.0,.48,v));
  c=mix(c,soft,smoothstep(.45,.76,v));
  return mix(c,pale,smoothstep(.72,1.,v));
}
void main(){
  vec3 col=vec3(0.);
  // Four samples for each pixel keep every edge clean
  for(int i=0;i<4;i++){
    vec2 o=vec2(mod(float(i),2.)-.5,floor(float(i)/2.)-.5)*.5;
    vec2 p=(gl_FragCoord.xy+o-.5*r)/r.y*max(1.,1.55*r.y/r.x);
    col+=tint(scene(p))*.25;
  }
  col+=(h(gl_FragCoord.xy+s)-.5)*pick(.095,.055);
  gl_FragColor=vec4(col,1.);
}`;

/** Draws the scene named in data-scene */
export const subject = (c: HTMLCanvasElement) => {
  if ((c.dataset.tone ?? "flat") === "flat")
    return flat(c, scenes.indexOf(c.dataset.scene as Scene));
  return ripple(c, FRAG, (gl) => {
    const program = gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram;
    const k = scenes.indexOf(c.dataset.scene as Scene);
    gl.uniform1f(gl.getUniformLocation(program, "k"), k);
    const l = ["deep", "soft", "inky", "fine", "calm"].indexOf(
      c.dataset.tone ?? "",
    );
    gl.uniform1f(gl.getUniformLocation(program, "l"), l);
  });
};
