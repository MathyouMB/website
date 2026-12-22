import { ripple } from "./shader";

/**
 * The art on the cards for the latest work: flat geometry in the stack's
 * colours, which runs past each card's edges. Each scene is about one piece.
 */
export const scenes = [
  "agent", // an agent wired to the three facts its action depends on
  "code", // careers in software: many paths, one climbing a step at a time
  "fault", // tests on something broken on purpose
  "key", // a key into one permission made of many small ones
  "emoji", // a face, half of it in measurements
  "telemetry", // logs, metrics and traces, overlapping
  "cap", // books in steps, with a cap on top
  "review", // lines of code with a comment
  "pitch", // players where they stand now, and the ball's way there
] as const;
export type Scene = (typeof scenes)[number];
/** The scene drawn for each piece that has its own */
export const pictures: Record<string, Scene> = {
  "Can AI Agents Identify What State Their Actions Depend On?": "agent",
  "Fields in Computer Science: What Is Software Engineering?": "code",
  "Declarative Test-Native Software Fault Injection": "fault",
  "Fine-Grained Personal Access Tokens": "key",
  "Evaluating Emoji Semantics: A Comparison of Computational Embeddings and Human Valence Judgements":
    "emoji",
  "A Beginner's Guide to Observability: Logs, Metrics, and Traces Explained":
    "telemetry",
  "Carleton Computer Science: Maximizing Your Honours Project": "cap",
  "Code Review Strategies Every Team Should Be Using": "review",
  "State vs. Path: Evaluating Outcome-Predictive Validity in Multi-Agent Tactical Precedent Retrieval":
    "pitch",
};
const START = `precision highp float;
uniform vec2 r; uniform float t, s;
float px;
const vec3 PAPER=vec3(.918,.932,.960), WHITE=vec3(.995), NAVY=vec3(.066,.100,.262), BLUE=vec3(.302,.463,1.), TINT=vec3(.765,.806,.895);
float h(vec2 p){p=fract(p*vec2(.1031,.1130)+.17);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*91.7);}
// Distances to flat shapes, below zero inside
float disc(vec2 p,float a){return length(p)-a;}
float box(vec2 p,vec2 b,float c){vec2 d=abs(p)-b+c;return length(max(d,0.))+min(max(d.x,d.y),0.)-c;}
float line(vec2 p,vec2 a,vec2 b,float w){vec2 u=p-a,v=b-a;return length(u-v*clamp(dot(u,v)/dot(v,v),0.,1.))-w;}
float in1(float d){return clamp(.5-d/px,0.,1.);}
void put(inout vec3 c,float d,vec3 ink){c=mix(c,ink,in1(d));}
// One mark of the field the scenes share, in a shape of the scene's own:
// 0 dots, 1 squares, 2 strokes, 3 diamonds, 4 crosses, 5 dashes, 6 ticks. Room is how
// far its middle is from anything it has to leave space for
float mark(vec2 q,float a,int kind){
  if(kind==1) return box(q,vec2(a*.86),a*.22);
  if(kind==2) return box(q,vec2(a*.3,a*1.05),a*.3);
  if(kind==3) return (abs(q.x)+abs(q.y))*.7071-a*.82;
  if(kind==4) return min(box(q,vec2(a,a*.3),a*.15),box(q,vec2(a*.3,a),a*.15));
  if(kind==5) return box(q,vec2(a*1.3,a*.32),a*.32);
  if(kind==6) return min(line(q,vec2(-.75,.05)*a,vec2(-.2,-.5)*a,a*.27),line(q,vec2(-.2,-.5)*a,vec2(.85,.6)*a,a*.27));
  return disc(q,a);
}
void field(inout vec3 c,vec2 q,vec2 g,float room,int kind){
  if(room<.06) return;
  float k=h(g+40.);
  if(k>.88) put(c,mark(q,.046,kind),NAVY);
  else if(k>.62) put(c,mark(q,.046,kind),WHITE);
  else put(c,mark(q,.02+.026*h(g+71.)+.006*sin(t*.9+k*40.),kind),TINT);
}
// A square with two more inside it
void squares(inout vec3 c,vec2 p,float a,vec3 one,vec3 two,vec3 three){
  if(a<.002) return;
  put(c,box(p,vec2(a),a*.16),one); put(c,box(p,vec2(a*.55),a*.1),two); put(c,box(p,vec2(a*.24),a*.05),three);
}
// A circle with two more inside it
void rings(inout vec3 c,vec2 p,float a,vec3 one,vec3 two,vec3 three){
  if(a<.002) return;
  put(c,disc(p,a),one); put(c,disc(p,a*.55),two); put(c,disc(p,a*.26),three);
}
`;

const SCENES = [
  // An agent among many facts, tied to the three its action depends on
  `
  vec2 o=vec2(-.4,0.);
  vec2 f[3]; f[0]=vec2(.1875,.3125); f[1]=vec2(.5625,.0625); f[2]=vec2(.1875,-.3125);
  vec2 g=floor(p/.125), q=p-(g+.5)*.125, m=(g+.5)*.125;
  float near=min(length(m-f[0]),min(length(m-f[1]),length(m-f[2])));
  float wire=min(line(m,o,f[0],0.),min(line(m,o,f[1],0.),line(m,o,f[2],0.)));
  if(near>.14&&length(m-o)>.36&&wire>.06){
    float k=h(g+40.);
    float a=.02+.026*h(g+71.)+.006*sin(t*.9+k*40.);
    if(k>.86) put(c,disc(q,.046),NAVY);
    else if(k>.6) put(c,disc(q,.046),WHITE);
    else put(c,disc(q,a),TINT);
  }
  for(int i=0;i<3;i++){
    put(c,line(p,o,f[i],.011),NAVY);
    put(c,disc(p-mix(o,f[i],fract(t*.16+float(i)*.37)),.022),BLUE);
  }
  for(int i=0;i<3;i++){
    float a=.103+.005*sin(t*.9+float(i)*2.);
    put(c,disc(p-f[i],a),BLUE); put(c,disc(p-f[i],.056),WHITE); put(c,disc(p-f[i],.026),NAVY);
  }
  put(c,disc(p-o,.31),NAVY);
  vec2 e=vec2(.055+.03*sin(t*.33),.055*sin(t*.47));
  put(c,disc(p-o-e,.172),WHITE); put(c,disc(p-o-e*1.35,.1),BLUE); put(c,disc(p-o-e*1.5,.044),NAVY);`,
  // Software engineering as a career: many ways to go from the same start, and
  // one path climbing a step at a time
  `
  vec2 o=vec2(-.62,-.3);
  vec2 g=floor(p/.125), m=(g+.5)*.125;
  float room=9., wire=9.;
  vec2 ends[4]; ends[0]=vec2(.31,.31); ends[1]=vec2(.56,.06); ends[2]=vec2(.56,-.19); ends[3]=vec2(.31,-.44);
  // Each path goes along, then up, in even steps
  for(int i=3;i>=0;i--){
    vec2 e=ends[i], a=o;
    float n=float(4-i), dx=(e.x-o.x)/n, dy=(e.y-o.y)/n, d=9.;
    for(int j=0;j<4;j++){
      if(float(j)>=n) break;
      vec2 b=a+vec2(dx,0.), b2=b+vec2(0.,dy);
      d=min(d,min(line(p,a,b,0.),line(p,b,b2,0.)));
      room=min(room,min(line(m,a,b,0.),line(m,b,b2,0.)));
      a=b2;
    }
    put(c,d-(i==0?.014:.01),i==0?BLUE:i==2?NAVY:mix(NAVY,TINT,.45));
  }
  for(int i=0;i<4;i++) room=min(room,box(m-ends[i],vec2(i==0?.12:.06),0.));
  room=min(room,box(m-o,vec2(.07),0.));
  field(c,p-m,g+vec2(19.,52.),room-.03,1);
  // Someone on the way up
  float n=4., dx=(ends[0].x-o.x)/n, dy=(ends[0].y-o.y)/n;
  float go=fract(t*.07)*n*2., step=floor(go/2.), f=fract(go/2.)*2.;
  vec2 at=o+vec2(dx,dy)*step+(f<1.?vec2(dx*f,0.):vec2(dx,dy*(f-1.)));
  put(c,box(p-at,vec2(.022),.006),WHITE); put(c,box(p-at,vec2(.016),.004),BLUE);
  for(int i=1;i<4;i++) squares(c,p-ends[i],.045,i==2?NAVY:WHITE,i==2?WHITE:TINT,i==2?NAVY:NAVY);
  squares(c,p-o,.05,NAVY,WHITE,NAVY);
  squares(c,p-ends[0],.1+.005*sin(t*.9),BLUE,WHITE,NAVY);`,
  // Fault injection: something is broken on purpose, and the tests show it
  `
  vec2 o=vec2(-.06,0.);
  vec2 g=floor(p/.125), m=(g+.5)*.125, away=m-o;
  float far=length(away/vec2(1.6,1.)), wave=0.;
  for(int i=0;i<2;i++){
    float front=.3+.6*fract(t*.13+float(i)*.5);
    wave+=exp(-pow((far-front)*13.,2.))*(1.-smoothstep(.45,.85,front));
  }
  vec2 q=p-m-vec2(0.,.012*wave*sign(away.y+.001));
  float slab=box(p-o,vec2(.5,.25),.03);
  if(slab>.07||abs(p.y)>.35){
    field(c,q,g+vec2(23.,7.),1.,6);
    if(wave>.3) put(c,mark(q,.05*smoothstep(.3,.8,wave),6),BLUE);
  }
  // One slab, cut on a slant, the halves slipping past each other
  float slip=.035+.03*sin(t*.7);
  for(int k=0;k<2;k++){
    float n=k==0?1.:-1.;
    vec2 v=p-o-vec2(-.07*n*slip/.035*.5,0.)-vec2(.0,n*slip);
    float cut=(v.x-v.y*.45)*n+.012;
    float d=max(box(v,vec2(.5,.25),.03),-cut);
    put(c,d,NAVY);
    vec3 was=c;
    // A test result in each place: a tick, or a cross where it breaks
    vec2 cellv=floor(v/.09+.5), u=v-cellv*.09;
    float at=((cellv.x*.09)-(cellv.y*.09)*.45)*n+.012;
    bool hit=abs(at)<.06&&fract(t*.35+cellv.y*.21)<.7;
    float a2=.026;
    float tick=min(line(u,vec2(-.75,.05)*a2,vec2(-.2,-.5)*a2,.0065),line(u,vec2(-.2,-.5)*a2,vec2(.85,.6)*a2,.0065));
    float cross=min(line(u,vec2(-.018),vec2(.018),.0075),line(u,vec2(-.018,.018),vec2(.018,-.018),.0075));
    if(hit) {put(c,box(u,vec2(.032),.008),BLUE); put(c,cross,WHITE);}
    else put(c,tick,h(cellv+vec2(n*7.,3.))>.8?TINT:WHITE);
    c=mix(was,c,in1(max(d+.04,abs(v.y)-.2)));
  }`,
  // Fine-grained access: one big permission made of many small ones, with only
  // a few of them given
  `
  vec2 o=vec2(.1875,0.), g=floor(p/.125), m=(g+.5)*.125, q=p-m;
  float R=.46, far=(abs(m.x-o.x)+abs(m.y-o.y));
  vec2 a=vec2(-.5625,0.);
  put(c,(abs(p.x-o.x)+abs(p.y-o.y))*.7071-R*.7071,NAVY);
  if(far>R+.07) field(c,q,g+vec2(61.,18.),min(abs(m.x-a.x)+abs(m.y-a.y)-.17,line(m,a,o,0.)-.06),3);
  else if(far<R-.08){
    float k=h(g+vec2(17.,3.));
    float on=smoothstep(.45,.65,.5+.5*sin(t*.4+k*6.3+g.x*1.7+g.y*2.9));
    // Not given: a faint mark. Given: it opens up
    put(c,mark(q,.022,3),mix(NAVY,TINT,.45));
    if(k>.42) {put(c,mark(q,.058*on,3),k>.72?BLUE:WHITE); put(c,mark(q,.024*on,3),k>.72?WHITE:NAVY);}
  }
  // What was asked for, and the one link to it
  // A key, sliding in a little way
  float in2=.045*smoothstep(-.4,.4,sin(t*.6));
  vec2 kp=p-vec2(in2,0.), b=kp-a;
  float tip=o.x-R+.1;
  put(c,box(kp-vec2((a.x+tip)*.5,0.),vec2((tip-a.x)*.5,.026),.008),BLUE);
  for(int i=0;i<3;i++){
    float n=float(i), x=tip-.05-n*.07;
    put(c,box(kp-vec2(x,-.045-.012*mod(n,2.)),vec2(.018,.03+.012*mod(n,2.)),.004),BLUE);
  }
  put(c,mark(b,.17,3),BLUE); put(c,mark(b,.08,3),WHITE); put(c,mark(b,.035,3),NAVY);`,
  // A feeling on one side, and its measurements on the other
  `
  float R=.43; vec2 e=vec2(abs(p.x),p.y);
  float z=.0538, way=p.x/.8;
  // A blink every few seconds, and a scan line sweeping down the measured half
  float bl=1.-.88*smoothstep(.0,.04,fract(t*.22)-.9)*smoothstep(.1,.06,fract(t*.22)-.9);
  float scan=.55-fract(t*.16)*1.1;
  if(p.x<0.){
    for(int j=3;j>0;j--) put(c,disc(p,R+float(j)*.11+.012*sin(t*.6-float(j))),mix(PAPER,j==2?WHITE:TINT,.75-.15*float(j)));
    put(c,disc(p,R),WHITE);
    put(c,length((e-vec2(.15,.11))/vec2(1.,1.5*bl))-.042,NAVY);
    put(c,p.y<-.06?abs(length(p-vec2(0.,-.03))-.235)-.027:length(e-vec2(.233,-.06))-.027,NAVY);
  } else {
    vec2 g=floor(p/z), m=(g+.5)*z, q=p-m, a=vec2(m.x,m.y);
    float k=h(g+33.), beat=.5+.5*sin(t*.8+k*30.);
    float eye=length((a-vec2(.16,.11))/vec2(1.,1.5*bl))-.05;
    float grin=a.y<-.05?abs(length(a-vec2(0.,-.03))-.235)-.03:length(a-vec2(.235,-.05))-.03;
    float size=z*.5;
    if(length(m)<R){
      put(c,box(q,vec2(size),0.),k>.84?TINT:k>.62?mix(TINT,WHITE,.55):WHITE);
      if(min(eye,grin)<0.) put(c,box(q,vec2(size),0.),k>.8?NAVY:BLUE);
      // The scan lights the row it passes
      float near=1.-smoothstep(0.,z*1.6,abs(m.y-scan));
      if(near>.3) put(c,box(q,vec2(size*(.55+.45*near)),z*.12),min(eye,grin)<0.?NAVY:BLUE);
    } else {
      float far=(length(m)-R)/.5;
      float keep=size*(1.-far)*(.35+.6*beat);
      if(k>.35+.3*far) put(c,box(q,vec2(max(keep,.004)),0.),k>.9?BLUE:k>.8?NAVY:k>.6?WHITE:TINT);
    }
  }`,
  // Observability: logs, metrics and traces each show a part, and where they
  // overlap it becomes clear
  `
  vec2 g=floor(p/.125), m=(g+.5)*.125;
  vec2 b=vec2(.27);
  float d1=box(p-vec2(-.36,-.05),b,.05), d2=box(p-vec2(0.,0.),b,.05), d3=box(p-vec2(.36,.05),b,.05);
  float room=min(box(m-vec2(-.36,-.05),b,.05),min(box(m,b,.05),box(m-vec2(.36,.05),b,.05)));
  field(c,p-m,g+vec2(5.,44.),room,4);
  put(c,d1,NAVY); put(c,d3,TINT); put(c,d2,WHITE);
  put(c,max(d1,d2),BLUE); put(c,max(d3,d2),BLUE);
  // Logs: one dot for each thing that happened
  float z=.0625; vec2 l=floor(p/z), q=p-(l+.5)*z;
  float k=h(l+vec2(50.,9.));
  vec3 was=c; put(c,disc(q,.009+.011*smoothstep(-.2,.6,sin(t*1.1+k*40.))),WHITE);
  vec2 mid=(l+.5)*z;
  if(max(box(mid-vec2(-.36,-.05),b,.05),-box(mid,b,.05))>-.03) c=was;
  // Metrics: a level that rises and falls
  for(int i=0;i<5;i++){
    float n=float(i), x=(i<2?.024+n*.047:.065+n*.047)*sign(p.x);
    float tall=.11+.05*sin(x*13.+t*.8)+.025*sin(x*37.-t*.6);
    put(c,line(p,vec2(x,-tall),vec2(x,tall),.0125),i<2?NAVY:WHITE);
  }
  // Traces: steps that follow each other
  float v=p.x-t*.02+l.y*.045, n=floor(v/.19);
  was=c; put(c,line(vec2(v-(n+.5)*.19,q.y),vec2(-.055,0.),vec2(.02+.035*h(vec2(n,l.y+20.)),0.),.013),h(vec2(n+8.,l.y+30.))>.5?NAVY:WHITE);
  c=mix(was,c,in1(max(d3,-d2)+.02));`,
  // An honours project: something small that grows, a step at a time
  `
  vec2 g=floor(p/.125), m=(g+.5)*.125;
  float x[6], top[6], w[6];
  x[0]=-.66; top[0]=-.33; w[0]=.025;
  x[1]=-.55; top[1]=-.26; w[1]=.035;
  x[2]=-.42; top[2]=-.16; w[2]=.05;
  x[3]=-.25; top[3]=-.02; w[3]=.07;
  x[4]=-.03; top[4]=.16; w[4]=.1;
  x[5]=.37; top[5]=.3; w[5]=.2;
  float room=9., go=fract(t*.09)*6.;
  for(int i=0;i<6;i++) room=min(room,box(m-vec2(x[i],(top[i]-.5)*.5),vec2(w[i],(top[i]+.5)*.5),0.));
  field(c,p-m,g+vec2(83.,31.),room,5);
  for(int i=0;i<6;i++){
    float n=float(i), lift=.025*exp(-pow((go-n)*3.,2.));
    float tp=top[i]+lift;
    float d=box(p-vec2(x[i],(tp-.6)*.5),vec2(w[i],(tp+.6)*.5),min(w[i],.05));
    // Each step is a pile of books
    float bk=.11, row=floor((p.y+.6)/bk), y=p.y+.6-(row+.5)*bk;
    float ink=h(vec2(n*3.+1.,row+4.));
    vec3 cover=i==4&&row==floor((tp+.6)/bk)-1.?BLUE:ink<.45?NAVY:ink<.75?WHITE:TINT;
    vec3 was=c;
    put(c,d,cover);
    put(c,bk*.5-.007-abs(y),PAPER);
    c=mix(was,c,in1(d));
    if(i<5){
      // A signal hops from each step up to the next
      float f=go-n;
      if(f>0.&&f<1.){
        vec2 a=vec2(x[i],top[i]+.035), e=vec2(x[i+1],top[i+1]+.035);
        put(c,disc(p-mix(a,e,f)-vec2(0.,.12*f*(1.-f)*4.),.022),BLUE);
      }
    }
  // A cap on the top step
  vec2 q=p-vec2(x[5],top[5]+.07+.008*sin(t*.8));
  put(c,box(q-vec2(0.,-.045),vec2(.1,.05),.015),NAVY);
  put(c,(abs(q.x)/.23+abs(q.y)/.07-1.)*.06,NAVY);
  float sway=.015*sin(t*1.2);
  put(c,line(q,vec2(0.),vec2(.17,-.015),.006),BLUE);
  put(c,line(q,vec2(.17,-.015),vec2(.17+sway,-.11),.006),BLUE);
  put(c,box(q-vec2(.17+sway,-.135),vec2(.014,.03),.008),BLUE);
  }`,
  // Lines of code, with a reader stopping at the ones that changed
  `
  put(c,p.x+.62,TINT);
  put(c,-p.x-.62,WHITE);
  float z=.1, i=floor(p.y/z+.5), y=p.y-i*z;
  bool hot=i==0.||i==-1.;
  float edge=abs(p.y+.05)-.1;
  put(c,edge,NAVY);
  put(c,max(edge,p.x+.62),BLUE);
  put(c,line(vec2(p.x,y),vec2(-.71,0.),vec2(-.68,0.),.011),hot?WHITE:NAVY);
  if(hot) put(c,max(abs(p.x+.695)-.011,abs(y)-.026),WHITE);
  float a=-.52+.08*mod(abs(i+1.),3.);
  for(int j=0;j<5;j++){
    float n=float(j), l=.035+.12*h(vec2(i+11.,n+4.)), k=h(vec2(i+6.,n+21.));
    float shown=hot?smoothstep(0.,.07,fract(t*.06)*2.2-.1*n-(i==0.?0.:.35)):1.;
    if(n<2.+3.*h(vec2(i+2.,17.))&&shown>0.) put(c,line(vec2(p.x,y),vec2(a,0.),vec2(a+l*shown,0.),.021),hot?(k>.5?BLUE:WHITE):k>.55?NAVY:k>.45?BLUE:TINT);
    a+=l+.075;
  }
  // The comment is a circle with one square corner
  vec2 q=p-vec2(.47,.18+.008*sin(t*.8));
  float bub=min(disc(q,.2),box(q-vec2(-.1),vec2(.1),0.));
  put(c,bub-.016,WHITE); put(c,bub,BLUE);
  for(int j=0;j<3;j++){float n=float(j)-1.; put(c,disc(q-vec2(n*.085,.012*max(0.,sin(t*2.-n))),.025),WHITE);}`,
  // State vs. path: a pitch with the players where they stand now, and the
  // passes the ball took to get there
  `
  vec2 g=floor(p/.125), m=(g+.5)*.125;
  vec2 B=vec2(.62,.36);
  field(c,p-m,g+vec2(37.,12.),box(m,B,.04)-.04,0);
  put(c,box(p,B,.04),NAVY);
  // The markings, faint
  vec3 ln=mix(NAVY,TINT,.3);
  vec2 L=B-.045;
  put(c,abs(box(p,L,.01))-.0045,ln);
  put(c,max(abs(p.x)-.0045,abs(p.y)-L.y),ln);
  put(c,abs(disc(p,.1))-.0045,ln);
  put(c,abs(box(vec2(abs(p.x),p.y)-vec2(L.x-.07,0.),vec2(.07,.15),0.))-.0045,ln);
  // The path: one pass after another
  vec2 w[5]; w[0]=vec2(-.47,-.2); w[1]=vec2(-.3,.13); w[2]=vec2(-.09,-.07); w[3]=vec2(.12,.17); w[4]=vec2(.33,-.03);
  float go=fract(t*.075)*4.;
  for(int i=0;i<4;i++){
    float d=line(p,w[i],w[i+1],0.), f=clamp(go-float(i),0.,1.);
    vec2 u=w[i+1]-w[i], q=p-w[i];
    float along=dot(q,u)/dot(u,u);
    // Dashes behind the ball, a faint line still to come
    float dash=step(.5,fract(along*length(u)/.045));
    put(c,d-.006,along<f?mix(WHITE,ln,dash*.75):ln);
  }
  for(int i=0;i<4;i++) put(c,disc(p-w[i],.016),WHITE);
  // The state: two sides in their shape right now
  vec2 a[5]; a[0]=vec2(.2,.25); a[1]=vec2(.43,.1); a[2]=vec2(.24,-.12); a[3]=vec2(.45,-.24); a[4]=vec2(.04,.02);
  vec2 b[5]; b[0]=vec2(-.22,.24); b[1]=vec2(-.4,-.04); b[2]=vec2(-.17,-.24); b[3]=vec2(.04,-.22); b[4]=vec2(.3,.26);
  for(int i=0;i<5;i++){
    float n=float(i);
    a[i]+=.018*vec2(sin(t*.5+n*1.9),cos(t*.43+n*2.6));
    b[i]+=.018*vec2(sin(t*.47+n*2.3+1.),cos(t*.51+n*1.4));
  }
  for(int i=0;i<4;i++) put(c,line(p,a[i],a[i+1],.004),mix(BLUE,NAVY,.35));
  for(int i=0;i<5;i++){
    put(c,disc(p-b[i],.036),WHITE); put(c,disc(p-b[i],.015),NAVY);
    put(c,disc(p-a[i],.038),BLUE); put(c,disc(p-a[i],.014),WHITE);
  }
  // The ball, on its way along the passes
  float leg=floor(go), f=fract(go);
  vec2 at=w[0];
  for(int i=0;i<4;i++) if(float(i)==leg) at=mix(w[i],w[i+1],smoothstep(0.,1.,f));
  put(c,disc(p-at,.034+.006*sin(t*3.)),BLUE); put(c,disc(p-at,.022),WHITE);`,
];

const shader = (scene: string) => `${START}
void main(){
  // The middle always fits, and wider cards show more at the sides
  float fit=max(1.,1.55*r.y/r.x)/r.y;
  px=fit*1.2;
  vec2 p=(gl_FragCoord.xy-.5*r)*fit;
  vec3 c=PAPER;
  ${scene}
  // Printed grain, a little stronger on the dark inks
  float grain=fract(sin(dot(gl_FragCoord.xy+s,vec2(12.9898,78.233)))*43758.5453)-.5;
  c+=grain*mix(.085,.045,c.g);
  gl_FragColor=vec4(c,1.);
}`;

/** Draws the scene named in the canvas's data-scene */
export const card = (c: HTMLCanvasElement) =>
  ripple(
    c,
    shader(SCENES[Math.max(0, scenes.indexOf(c.dataset.scene as Scene))]),
  );

/** The whole fragment shader for a scene, for drawing it somewhere else */
export const frag = (scene: string) =>
  shader(SCENES[Math.max(0, scenes.indexOf(scene as Scene))]);
