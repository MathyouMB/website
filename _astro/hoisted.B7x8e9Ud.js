import"./hoisted.CWma4JOd.js";const U=document.querySelector(".top"),pt=()=>U.classList.toggle("scrolled",scrollY>8);addEventListener("scroll",pt,{passive:!0});pt();const it=U.classList.contains("late")&&document.querySelector("main h1, h1");it&&new IntersectionObserver(([t])=>U.classList.toggle("named",!t.isIntersecting&&t.boundingClientRect.top<innerHeight/2),{rootMargin:`-${U.offsetHeight}px 0px 0px 0px`}).observe(it);const S=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;function qt(t,o){const e=t.getContext("2d"),n=o(e);let[c,i,a]=[0,0,0];const s=l=>{t.isConnected&&c&&i&&n.draw(l/1e3,c,i)},d=l=>{s(l),a=requestAnimationFrame(d)};new ResizeObserver(()=>{const l=Math.min(devicePixelRatio||1,2);c=t.clientWidth,i=t.clientHeight,t.width=c*l,t.height=i*l,e.setTransform(l,0,0,l,0,0),n.setup?.(c,i),s(performance.now())}).observe(t),!S()&&new IntersectionObserver(([l])=>{cancelAnimationFrame(a),l.isIntersecting&&(a=requestAnimationFrame(d))}).observe(t)}function It(t){const o={x:-1e4,y:-1e4};let e=[],n=0,c=0;const i=a=>{const s=t.getBoundingClientRect();return{x:a.clientX-s.left,y:a.clientY-s.top}};return t.addEventListener("pointermove",a=>Object.assign(o,i(a))),t.addEventListener("pointerleave",()=>o.x=o.y=-1e4),t.addEventListener("click",a=>{S()||a.target.closest("a, button")||(e=[...e,{...i(a),t:n}].slice(-4))}),{mouse:o,step(a){n=a,c=t.clientWidth,e=e.filter(s=>a-s.t<4.5)},move(a,s,d,l){const m=Math.min(1,Math.max(.5,c/1100));for(const f of e){const r=n-f.t,h=1-Math.exp(-r*7),v=Math.min(1,Math.max(0,(r-.5)/3.8)),u=h*(1-v*v*(3-2*v)),[p,E]=[a-f.x,s-f.y],x=Math.hypot(p,E)||1,k=210+130*Math.sin(d*7+l*3)+95*Math.sin(l*12-d*5),y=u*k*m*1.25*Math.exp(-x/620)/x;a+=p*y-E*y*.35,s+=E*y+p*y*.35}return[a,s]}}}const W=Math.PI*2,g=t=>{const o=Math.sin(t*12.9898+78.233)*43758.5453;return o-Math.floor(o)},M=t=>Math.sqrt(-2*Math.log(g(t)+1e-6))*Math.cos(W*g(t+.5)),L=4,Q=()=>2+4.4/L,dt=()=>.04+.35/L,vt=({core:t=0,reach:o=1.4}={})=>(e,n)=>{const c=L,i=dt();if(g(e+.1)<t){const f=Math.abs(M(e+3))*.16,r=g(e+5)*W;return[Math.cos(r)*f,M(e+7)*.085,Math.sin(r)*f,.95-f]}const a=(g(e+1)+n*.0035)%1,s=a**.72*o,d=M(e+2)*(i+i*.5/(s+.2)),l=e%c*(W/c)+s*Q()+d,m=Math.min(1,a*14,(1-a)*9);return[Math.cos(l)*s,M(e+4)*.1*Math.exp(-s*1.8),Math.sin(l)*s,Math.max(.12,1-Math.abs(d)*2.4)*m]},Nt=(t,o=1.4)=>{let n=new Float32Array(0);return(c,i,a)=>{if(n.length<a*5){n=new Float32Array(a*5);for(let r=0;r<a;r++){const h=g(r+.1)<t,v=Math.abs(M(r+3))*.16,u=g(r+5)*W;n.set(h?[1,Math.cos(u)*v,M(r+7)*.085,Math.sin(u)*v,.95-v]:[0,g(r+1),M(r+2)*dt(),M(r+4)*.1,0],r*5)}}const s=c*5;if(n[s])return[n[s+1],n[s+2],n[s+3],n[s+4]];const d=(n[s+1]+i*.0035)%1,l=d**.72*o,m=n[s+2]*(1+.5/(l+.2)),f=c%L*(W/L)+l*Q()+m;return[Math.cos(f)*l,n[s+3]*Math.exp(-l*1.8),Math.sin(f)*l,Math.max(.12,1-Math.abs(m)*2.4)*Math.min(1,d*14,(1-d)*9)]}},D="#14226b",Z="#517aff",Lt="#8568f5",G=(t,o)=>t>.84?g(o+70)<.42?D:"#3459e0":o%7===0?Lt:o%3?Z:"#3459e0",rt=t=>(o,e,n,c)=>{const i=o.canvas.clientWidth<560,a=i?t*.45:t,s=i?.7:1,d="{}[]()<>/=;:+*&|!?#01",l=15*Math.max(c,190)/330,m=Q();o.textAlign="center",o.textBaseline="middle";let f=0;const r=Math.round((260+a*900)*(i?.35:1));for(let h=0;h<L;h++)for(let v=-2;v<=2;v++){const u=Math.abs(v);let p=.07+g(h*9+v+30)*.03;for(;p<1.45;){const E=l*(.42+.58*Math.min(1,p/1.1))*(1-u*.12);f++;const x=h*(W/L)+p*m+v*(.05+.03/(p+.3))*(1+a*.6)+M(f+3)*a*(.05+.04/(p+.3)),k=p+M(f+11)*a*.045,[y,j]=e(Math.cos(x)*k,M(f+17)*a*.03,Math.sin(x)*k),R=Math.min(1,p*9,(1.45-p)*3.5);if(p+=E*1.05/c/Math.hypot(1,p*m),g(f+9)<a*.3)continue;const Y=E*(1+(g(f+21)-.5)*a*.9);o.font=`${u?400:600} ${Y.toFixed(1)}px GeistMonovf, monospace`,o.fillStyle=G(u?.5:.9,f),o.globalAlpha=s*R*(u===0?1:u===1?.7:.4),o.fillText(d[(f*7+Math.floor(n*.5+g(f)*20))%d.length],y,j)}}o.font=`400 ${(l*.6).toFixed(1)}px GeistMonovf, monospace`;for(let h=0;h<r;h++){const v=X(h,n,r),[u,p]=e(v[0]*1.05,v[1],v[2]*1.05);o.fillStyle=Z,o.globalAlpha=(.25+a*.3)*Math.min(1,v[3]*6),o.fillText(d[(h*5+Math.floor(n*.3))%d.length],u,p)}},X=vt({core:.04}),z={"Close up":{place:Nt(.08),stars:2e4,phone:11500,solid:.25,ink:(t,o)=>t>.8?g(o+70)<.5?D:"#3459e0":o%9===0?D:o%3?Z:"#3459e0",tip:.7,scale:2.15,x:.83,y:.56,size:1.15,speed:.6},"Code spiral":{place:X,tip:.6,roll:-.5,draw:rt(0)},"Code spiral loose":{place:X,tip:.6,roll:-.5,draw:rt(.45)},"Close up light":{place:vt({core:.09}),stars:13e3,tip:.7,scale:2.15,x:.9,y:.56,phoneY:.56,size:1.15,speed:.6}};z["Code spiral loose, in and out"]={...z["Code spiral loose"],scale:2.15,x:.9,y:.56,from:"Code spiral loose",over:30,back:!0,wait:12};const lt=(t,o,e)=>{const n=o<800,c=t.x!==void 0,i=t.scale??1;return[n?Math.min(o*.74,e*.54)*(c?1.55:Math.min(1,i)):Math.min(o*.283,e*.48)*i,n?o*(c?.82:.56):o/2+((t.x??.71)-.5)*Math.min(o,1600),e*(n?t.phoneY??(c?.42:.48):t.y??.5)]},Wt=(t,o,e,n,c,i)=>{const[a,s]=[Math.cos(n),Math.sin(n)],[d,l]=[Math.cos(c),Math.sin(c)],[m,f]=[Math.cos(i),Math.sin(i)];return(r,h,v)=>{const u=r*a+v*s,p=-r*s+v*a,E=h*d-p*l,x=h*l+p*d,k=3.8/(3.8-x);return[t+(u*m-E*f)*k*e,o-(u*f+E*m)*k*e,Math.min(1,Math.max(0,(x+1.2)/2.4)),k]}},Rt=(t,o,e)=>Math.min(1,t*8,e+(1-e)*(.12+(.2+.8*t)*(.4+.6*o))),Yt=(t,o)=>Math.min(o?1.05:1.5,Math.max(1,t/250));let ft=!0;function Ht(t,o){const e=ft&&!S();ft=!1;const n=performance.now(),c=z[o],{stars:i=7200,place:a,tip:s=.72,roll:d=-.35,speed:l=1,size:m=1,ink:f=G}=c,r=c.from?z[c.from]:c,h=t.closest(".hero")??t.parentElement,{step:v,move:u}=It(h);qt(t,p=>({draw(E,x,k){const y=S()?8:E+8,j=x<800,R=c.from?c.back&&j?0:c.back?(()=>{const w=c.over??40,T=c.wait??0,N=(y-8)%(T+w*2);return N<T?0:.5-.5*Math.cos((N-T)*Math.PI/w)})():Math.min(1,Math.max(0,(y-11)/(c.over??40))):1,Y=R*R*(3-2*R),I=(w,T)=>w+(T-w)*Y,[ut,xt,bt]=lt(r,x,k),[gt,yt,kt]=lt(c,x,k),V=1-(1-(e?Math.min(1,(performance.now()-n)/2800):1))**3,P=I(ut,gt)*(.8+.2*V),wt=I(xt,yt),Et=I(bt,kt);v(y);const Mt=I(r.speed??1,l),At=l?Math.sin(y*.12)*.07:0,Tt=Wt(wt,Et,P,-y*.075*Mt-(1-V)*1.6,I(r.tip??.72,s)+At,d),ot=(w,T,N)=>{const[C,F,O,B]=Tt(w,T,N),[A,b]=u(C,F,w,N);return[A,b,O,B]};if(p.clearRect(0,0,x,k),p.globalAlpha=1,c.draw)c.draw(p,ot,y,P);else{const w=x<560,T=Yt(P,w)*(w?1:I(r.size??1,m)),N=A=>{const b=A.stars??7200;return w?A.phone??Math.min(b,8500):b},C=Math.round(I(N(r),N(c))),F=I(r.solid??0,c.solid??0),O=r.ink??G;let B="";for(let A=0;A<C;A++){const b=a(A,y,i);if(b[3]<.02)continue;const[$,_,nt]=ot(b[0],b[1],b[2]);if($<-5||_<-5||$>x+5||_>k+5)continue;const ct=(Y<1&&g(A+5)>=Y?O:f)(b[3],A,Math.hypot(b[0],b[2]));ct!==B&&(p.fillStyle=B=ct);const at=V<1?Math.min(1,Math.max(0,(V*1.8-Math.hypot(b[0],b[2]))/.3)):1;if(!at)continue;p.globalAlpha=at*Rt(b[3],nt,F);const st=(.9+nt*1.35)*T;p.fillRect($,_,st,st)}}p.globalAlpha=1}}))}const mt=document.querySelector(".art"),Vt=matchMedia("(max-width: 640px)").matches,J=mt.dataset.code??(Vt?"Close up light":"Close up"),tt=document.createElement("canvas");tt.className=J.startsWith("Close up")||J.endsWith("in and out")?"galaxy close":"galaxy";mt.append(tt);Ht(tt,J);const Bt=document.querySelectorAll(".scene nav a"),H=document.querySelector(".stack"),Ut=document.querySelectorAll(".plane");Bt.forEach((t,o)=>{const e=n=>{H.classList.toggle("busy",n),Ut.forEach(c=>c.classList.toggle("on",n&&c.matches(`.p${o}`)))};["pointerenter","focus"].forEach(n=>t.addEventListener(n,()=>e(!0))),["pointerleave","blur"].forEach(n=>t.addEventListener(n,()=>e(!1)))});const St=matchMedia("(prefers-reduced-motion: reduce)").matches;!St&&H.closest(".big")&&(H.classList.add("wait"),new IntersectionObserver(([t],o)=>{t.isIntersecting&&(H.classList.remove("wait"),o.disconnect())},{threshold:.35}).observe(H));const zt=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;function jt(t,o,e){let n=0;const c=i=>{e(i/1e3+20),n=requestAnimationFrame(c)};new ResizeObserver(()=>{o(),e(performance.now()/1e3+20)}).observe(t),!zt()&&new IntersectionObserver(([i])=>{cancelAnimationFrame(n),i.isIntersecting&&(n=requestAnimationFrame(c))}).observe(t)}function Pt(t,o=2){const e=Math.min(devicePixelRatio||1,o);return t.width=Math.max(1,t.clientWidth*e),t.height=Math.max(1,t.clientHeight*e),e}function Ct(t,o){const e=t.getContext("webgl",{preserveDrawingBuffer:!0});if(!e)return;const n=e.createProgram(),c=(m,f)=>{const r=e.createShader(m);e.shaderSource(r,f),e.compileShader(r),e.attachShader(n,r)};c(e.VERTEX_SHADER,"attribute vec2 p;void main(){gl_Position=vec4(p,0,1);}"),c(e.FRAGMENT_SHADER,o),e.linkProgram(n),e.useProgram(n),e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.bindAttribLocation(n,0,"p"),e.vertexAttribPointer(e.getAttribLocation(n,"p"),2,e.FLOAT,!1,0,0);const i=m=>e.getUniformLocation(n,m),[a,s,d]=[i("r"),i("t"),i("s")],l=Number(t.dataset.seed??1);jt(t,()=>{Pt(t,1.5),e.viewport(0,0,t.width,t.height)},m=>{e.uniform2f(a,t.width,t.height),e.uniform1f(s,m),e.uniform1f(d,l),e.drawArrays(e.TRIANGLES,0,3)})}const Ft=["agent","code","fault","key","emoji","telemetry","cap","review"],Ot=`precision highp float;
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
`,$t=[`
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
  put(c,disc(p-o-e,.172),WHITE); put(c,disc(p-o-e*1.35,.1),BLUE); put(c,disc(p-o-e*1.5,.044),NAVY);`,`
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
  squares(c,p-ends[0],.1+.005*sin(t*.9),BLUE,WHITE,NAVY);`,`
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
  }`,`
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
  put(c,mark(b,.17,3),BLUE); put(c,mark(b,.08,3),WHITE); put(c,mark(b,.035,3),NAVY);`,`
  float R=.43; vec2 e=vec2(abs(p.x),p.y);
  float z=.0538, way=p.x/.8;
  if(p.x<0.){
    for(int j=3;j>0;j--) put(c,disc(p,R+float(j)*.11+.012*sin(t*.6-float(j))),mix(PAPER,j==2?WHITE:TINT,.75-.15*float(j)));
    put(c,disc(p,R),WHITE);
    put(c,length((e-vec2(.15,.11))/vec2(1.,1.5))-.042,NAVY);
    put(c,p.y<-.06?abs(length(p-vec2(0.,-.03))-.235)-.027:length(e-vec2(.233,-.06))-.027,NAVY);
  } else {
    vec2 g=floor(p/z), m=(g+.5)*z, q=p-m, a=vec2(m.x,m.y);
    float k=h(g+33.), beat=.5+.5*sin(t*.8+k*30.);
    float eye=length((a-vec2(.16,.11))/vec2(1.,1.5))-.05;
    float grin=a.y<-.05?abs(length(a-vec2(0.,-.03))-.235)-.03:length(a-vec2(.235,-.05))-.03;
    float size=z*.5;
    if(length(m)<R){
      put(c,box(q,vec2(size),0.),k>.84?TINT:k>.62?mix(TINT,WHITE,.55):WHITE);
      if(min(eye,grin)<0.) put(c,box(q,vec2(size),0.),k>.8?NAVY:BLUE);
    } else {
      float far=(length(m)-R)/.5;
      float keep=size*(1.-far)*(.55+.35*beat);
      if(k>.35+.3*far) put(c,box(q,vec2(max(keep,.004)),0.),k>.9?BLUE:k>.8?NAVY:k>.6?WHITE:TINT);
    }
  }`,`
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
  c=mix(was,c,in1(max(d3,-d2)+.02));`,`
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
  }`,`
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
  for(int j=0;j<3;j++){float n=float(j)-1.; put(c,disc(q-vec2(n*.085,.012*max(0.,sin(t*2.-n))),.025),WHITE);}`],_t=t=>`${Ot}
void main(){
  // The middle always fits, and wider cards show more at the sides
  float fit=max(1.,1.55*r.y/r.x)/r.y;
  px=fit*1.2;
  vec2 p=(gl_FragCoord.xy-.5*r)*fit;
  vec3 c=PAPER;
  ${t}
  // Printed grain, a little stronger on the dark inks
  float grain=fract(sin(dot(gl_FragCoord.xy+s,vec2(12.9898,78.233)))*43758.5453)-.5;
  c+=grain*mix(.085,.045,c.g);
  gl_FragColor=vec4(c,1.);
}`,Dt=t=>Ct(t,_t($t[Math.max(0,Ft.indexOf(t.dataset.scene))])),et=document.querySelector(".latest");et.querySelectorAll("canvas").forEach(Dt);const q=et.querySelector(".cards"),K=[...et.querySelectorAll(".arrows button")],Gt=t=>{const[o,e]=q.children,n=e.offsetLeft-o.offsetLeft,c=n-o.offsetWidth,i=q.clientWidth-2*o.offsetLeft,a=Math.max(1,Math.floor((i+c+2)/n)),s=matchMedia("(prefers-reduced-motion: reduce)").matches;q.scrollBy({left:t*n*a,behavior:s?"auto":"smooth"})},ht=()=>{K[0].disabled=q.scrollLeft<8,K[1].disabled=q.scrollLeft>q.scrollWidth-q.clientWidth-8};K.forEach(t=>t.addEventListener("click",()=>Gt(Number(t.dataset.by))));q.addEventListener("scroll",ht,{passive:!0});new ResizeObserver(ht).observe(q);
