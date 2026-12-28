/* One particle world behind the whole page. Every particle has a place in every shape;
   scrolling moves it from one to the next. The name comes from a small neural network
   that was trained to draw it: the intro replays what it believed at each step. */
(() => {
const VS = `#version 300 es
precision highp float;
layout(location=0) in vec4 a;layout(location=1) in vec4 b;layout(location=2) in vec4 s;
uniform float t,mx,asp,px,dim,amt,fly;uniform vec2 sc,m,mv;uniform vec4 oA,oB;uniform vec3 sk;uniform vec3 rA,rB;uniform float spA,spB;
out vec4 col;out float soft;
vec3 rot(vec3 p,vec3 r){float c=cos(r.y),q=sin(r.y);p.xz=mat2(c,-q,q,c)*p.xz;c=cos(r.x);q=sin(r.x);p.yz=mat2(c,-q,q,c)*p.yz;c=cos(r.z);q=sin(r.z);p.xy=mat2(c,-q,q,c)*p.xy;return p;}
vec3 spin(vec3 p,float k){float r=length(p.xz),an=k*t/(.25+r*r);float c=cos(an),q=sin(an);if(abs(p.y)<.09)p.xz=mat2(c,-q,q,c)*p.xz;return p;}
vec3 flow(vec3 p){return vec3(sin(p.y*2.3+t*.4)+cos(p.z*3.1-t*.3),sin(p.z*2.1+t*.35)+cos(p.x*2.7+t*.2),sin(p.x*2.5-t*.3)+cos(p.y*2.9+t*.4));}
void main(){
 float k=clamp(mx*1.42-s.x*.42,0.,1.);k=k*k*k*(k*(k*6.-15.)+10.);
 vec3 A=rot(spin(a.xyz,spA)*sc.x,rA)+oA.xyz,B=rot(spin(b.xyz,spB)*sc.y,rB)+oB.xyz;
 float mid=sin(k*3.14159);vec3 p=mix(A,B,k);
 vec3 f=flow(p*1.15+s.yzw*.35);p+=f*mid*(.12+.16*s.y*s.y)+f*.005;
 p+=(s.yzw-.5)*mid*.14;
 p.z+=fly*(1.5+s.y*2.6);p.xy*=1.+fly*s.z*1.1;
 float D=4.-p.z;vec2 q=p.xy*2.5/D;q.x/=asp;
 vec2 d=(q-m)*vec2(asp,1.);float e=exp(-dot(d,d)*16.)*amt;
 vec2 dir=normalize(d+1e-4);vec2 sw=vec2(-dir.y,dir.x);
 q+=(dir*.13+sw*.11*sin(t*1.7+s.x*6.)+mv*(.35+s.y))*e*(.35+s.z)/vec2(asp,1.);
 vec2 kd=(q-sk.xy)*vec2(asp,1.);float kl=length(kd)+1e-4,ring=sk.z<3.?exp(-pow((kl-sk.z*1.15)*4.,2.))*exp(-sk.z*1.1):0.;q+=kd/kl*ring*(.05+.13*s.z*s.z)/vec2(asp,1.);
 gl_Position=vec4(q,0.,1.);if(D<.25)gl_Position=vec4(3.,3.,3.,1.);
 float coc=abs(D-4.)*.55+e*1.2+mid*.22+fly*1.4;
 float z=px*(1.05+s.w*1.1)*4./max(D,.6);float big=z*(1.+coc*1.5);gl_PointSize=min(big,px*26.);
 float w0=mix(a.w,b.w,step(.5,k)),heat=mix(min(a.w,1.),min(b.w,1.),k),com=w0>1.?exp(-fract(t*.2-(w0-1.))*7.)*(1.-mid):0.;
 float pulse=.72+.5*pow(max(0.,.5+.5*sin(p.x*2.6-t*2.1+p.y*1.3)),6.)+.22*step(.985,s.w)*sin(t*1.8+s.y*40.);
 vec3 lo=vec3(.045,.13,1.),hi=vec3(.50,.74,1.),ho=vec3(1.,.20,.07);
 vec3 c=mix(lo,hi,clamp(s.y*s.y*.95+(p.z)*.22+e*.8,0.,1.));c=mix(c,vec3(1.,.62,.42)*1.5,com);c=mix(c,mix(ho*1.7,vec3(1.9,1.1,.7),com),clamp(heat+mid*step(.93,s.z)*.9,0.,1.));
 float w=dim*pulse*(1.+e*1.4+heat*(w0>1.?-.35:.5)+com*3.6+ring*1.1)/(1.+coc*coc*3.2+coc*1.6);col=vec4(c*w,1.);soft=clamp(coc,0.,1.);
}`;
const FS = `#version 300 es
precision highp float;in vec4 col;in float soft;uniform float gain;out vec4 o;
void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);if(r>1.)discard;float a=mix(exp(-r*3.2),(1.-r)*.75,soft);o=vec4(col.rgb*a*gain,1.);}`;
const QV = `#version 300 es
in vec2 p;out vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0,1);}`;
const FADE = `#version 300 es
precision highp float;in vec2 u;uniform sampler2D A;uniform float k,z;out vec4 o;void main(){vec2 v=(u-.5)*(1.-z)+.5;vec3 c=texture(A,v).rgb;if(!(c.r+c.g+c.b<900.))c=vec3(0);o=vec4(max(c*k-.0015,0.),1.);}`;
const BLUR = `#version 300 es
precision highp float;in vec2 u;uniform sampler2D A;uniform vec2 d;uniform float th;out vec4 o;
void main(){vec3 c=vec3(0);float w=0.;for(int i=-6;i<=6;i++){float g=exp(-float(i*i)/14.);c+=min(texture(A,u+d*float(i)).rgb,vec3(6.))*g;w+=g;}c/=w;o=vec4(max(c-th,0.),1.);}`;
const HOLE = `#version 300 es
precision highp float;in vec2 u;uniform vec2 ctr;uniform float t,asp,zoom,roll,inc,q;out vec4 o;
float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float gas(vec2 p,float r,float a){float c=cos(a),s=sin(a);p=mat2(c,-s,s,c)*p;vec3 v=vec3(p*.34,r*2.3);return ns(v)*.5+ns(v*vec3(2.1,2.1,2.6)+7.)*.3+ns(v*vec3(4.3,4.3,6.1)+3.)*.2;}
vec4 disc(vec3 p,vec3 rd){float r=length(p.xz);if(r<2.75||r>13.)return vec4(0);
 float w=2.6/pow(r,1.5),a=mod(t,14.),b=mod(t+7.,14.),k=abs(a/7.-1.);float n=mix(gas(p.xz,r,-w*a),gas(p.xz+40.,r,-w*b),k);
 n=smoothstep(.26,.8,n);float fall=smoothstep(2.75,3.3,r)*smoothstep(13.,5.,r);
 vec3 tan=normalize(vec3(p.z,0.,-p.x));float be=.62/sqrt(r*.42),D=1./(1.-be*dot(tan,-rd));D=min(D*D,2.4);
 vec3 c=mix(vec3(1.5,1.25,1.05),vec3(1.7,.42,.10),smoothstep(3.,4.7,r));c=mix(c,vec3(.10,.24,1.25),smoothstep(4.8,8.2,r));
 float e=fall*(.16+1.5*n*n)*(7./(r*.9));return vec4(c*e*D*.5,clamp(fall*(.25+n)*1.1,0.,.93));}
void main(){vec2 p=((u*2.-1.)*vec2(asp,1.)-ctr)/zoom;float c=cos(roll),s=sin(roll);p=mat2(c,s,-s,c)*p;
 vec3 ro=vec3(0.,sin(inc),-cos(inc))*16.,f=normalize(-ro),x=vec3(1,0,0),y=cross(f,x);vec3 v=normalize(p.x*x+p.y*y+2.5*f),P=ro;vec3 L=cross(P,v);float h2=dot(L,L);
 vec3 col=vec3(0);float T=1.,hit=0.;P+=v*(6.+.25*h3(vec3(gl_FragCoord.xy,fract(t)*91.)));
 int N=int(q);for(int i=0;i<N;i++){float r2=dot(P,P),r=sqrt(r2);if(r<1.){hit=1.;break;}if(r>24.&&dot(P,v)>0.)break;
  float d=clamp((r-.8)*.13,.035,1.1);v+=-1.5*h2*P/(r2*r2*r)*d;vec3 Q=P+v*d;
  if(P.y*Q.y<0.){vec3 X=mix(P,Q,P.y/(P.y-Q.y));vec4 g=disc(X,normalize(v));col+=T*g.rgb;T*=1.-g.a;if(T<.02)break;}
  col+=T*vec3(1.,.42,.16)*.0022*d/(.05+pow(abs(r-1.5),2.)*3.);P=Q;}
 if(hit<.5){vec3 d=normalize(v)*150.,i=floor(d);float g=h3(i);vec3 w=fract(d)-.5;col+=T*step(.9965,g)*exp(-dot(w,w)*26.)*mix(vec3(.45,.6,1.4),vec3(1.3,1.1,1.),h3(i+5.))*1.6;}
 o=vec4(min(col,vec3(14.)),1.);}`;
const COPY = `#version 300 es
precision highp float;in vec2 u;uniform sampler2D A;uniform float k;out vec4 o;void main(){o=vec4(texture(A,u).rgb*k,1.);}`;
const OUT = `#version 300 es
precision highp float;in vec2 u;uniform sampler2D A,B,C;uniform float t,ca,asp,ray,rs,fl;uniform vec2 lt;out vec4 o;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 v=u-.5;float r=dot(v,v);vec2 e=v*(.0005+r*.004)*ca;
 vec3 c=vec3(texture(A,u+e).r,texture(A,u).g,texture(A,u-e).b);
 c+=texture(B,u).rgb*.42+texture(C,u).rgb*.68;
 if(ray>.01){vec2 d=(u-lt)*.052,q=u-d*h(u*511.+fract(t))*1.;vec3 g=vec3(0);float w=1.;for(int i=0;i<18;i++){g+=texture(B,q).rgb*w;q-=d;w*=.93;}c+=g*ray*.085;}
 vec3 an=vec3(0);for(int i=-5;i<=5;i++){an+=max(texture(C,u+vec2(float(i)*.045,0.)).rgb-.10,0.)*exp(-float(i*i)*.09);}c+=an*vec3(.16,.32,1.)*.05;
 if(rs>.01&&u.y<fl){float d=fl-u.y,z=1.-d/fl;vec2 q=vec2(u.x+(sin(d*210./(1.+d*9.)+t*1.6)+sin(d*90.-t*2.3+u.x*9.))*.0022*(1.+d*16.),fl+d*1.12);
  vec3 m=texture(A,q).rgb*.55+texture(B,q).rgb*1.1+texture(C,q).rgb*.5;c+=m*rs*z*z*.46;c+=vec3(.05,.10,.34)*exp(-d*70.)*rs*exp(-v.x*v.x*9.);}
 vec2 g=v*vec2(asp,1.);c+=vec3(.006,.012,.05)*exp(-dot(g,g)*2.2);
 c*=1.-r*.75;c=1.-exp(-c*1.5);c=pow(c,vec3(.88));
 c+=(h(u*917.+fract(t)*3.)-.5)*.018;o=vec4(c+vec3(.010,.012,.022),1.);}`;

/* the shapes, as plain maths, so a worker can build them without holding up the page */
const geo = () => {
const R = (() => { let s = 7; return () => (s = s * 16807 % 2147483647) / 2147483647; })();
const V = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const ball = r => { const z = R() * 2 - 1, a = R() * 6.2832, q = Math.sqrt(1 - z * z); return [q * Math.cos(a) * r, z * r, q * Math.sin(a) * r]; };
const add = (a, b) => a.map((v, i) => v + b[i]);
const fill = (N, f) => { const o = new Float32Array(N * 4); for (let i = 0; i < N; i++) { const p = f(i, i / N); o.set([p[0], p[1], p[2], p[3] || 0], i * 4); } return o; };
const wires = (N, nodes, edges, share, nr, er) => {
  const L = edges.map(([a, b]) => Math.hypot(...nodes[a].p.map((v, i) => v - nodes[b].p[i]))), S = L.reduce((x, y) => x + y, 0), cum = []; L.reduce((x, y, i) => cum[i] = x + y, 0);
  return fill(N, () => {
    if (R() < share) { const n = nodes[R() * nodes.length | 0]; return [...add(n.p, ball((n.r || nr) * Math.cbrt(.35 + .65 * R()))), n.h || 0]; }
    const q = R() * S; let i = cum.findIndex(c => c >= q); if (i < 0) i = 0; const [a, b, h, dh] = edges[i], v = R(); return [...add(V(nodes[a].p, nodes[b].p, v), ball(er * R() * (h ? 1.5 : 1))), h ? h + v * (dh || 0) : 0];
  });
};

const clampi = (v, a, b) => Math.min(b, Math.max(a, v));
const shapes = {
  year: N => { // 365 beads on a coil of twelve turns
    const at = u => { const a = u * 75.398, r = .92 + .1 * Math.sin(u * 3.1416); return [Math.cos(a) * r, u * 2.3 - 1.15, Math.sin(a) * r]; };
    return fill(N, () => { if (R() < .16) { const u = R(); return [...add(at(u), ball(.006 * R())), 1 + u * .999]; } return add(at((R() * 365 | 0) / 364), ball(.034 * Math.cbrt(.4 + .6 * R()))); });
  },
  chart: N => { // stock so far, then the forecast
    const h = [1.5, 1.32, 1.4, 1.12, 1.2, .9, .82, .6, .42, .26], X = i => (i - 4.5) * .29, top = x => { const i = clampi((x / .29) + 4.5, 0, 8.999), k = i | 0; return -.8 + h[k] + (h[k + 1] - h[k]) * (i - k); };
    return fill(N, () => { const q = R(); if (q < .13) { const u = R(), x = X(0) + u * 2.61; return [...add([x, top(x) + .24, .2], ball(.016 * R())), 1 + u * .999]; } if (q < .17) { const x = R() * 3.2 - 1.6; return [x, -.8, R() * 1 - .5]; }
      const i = R() * 10 | 0, s = [0, 1, 2].map(() => R() * 2 - 1), k = R() * 3 | 0; s[k] = s[k] < 0 ? -1 : 1; if (R() < .6) { const j = (k + 1 + (R() * 2 | 0)) % 3; s[j] = s[j] < 0 ? -1 : 1; } return [X(i) + s[0] * .1, -.8 + (s[1] * .5 + .5) * h[i], s[2] * .1]; });
  },
  digit: N => { // pixels in, two hidden layers, one answer out
    const g = ['..####..', '.##..##.', '.....##.', '...###..', '.....##.', '.....##.', '.##..##.', '..####..'], nodes = [], edges = [], on = [], ids = [];
    g.forEach((r, y) => [...r].forEach((c, x) => { if (c === '#') on.push([-1.3, .84 - y * .24, (x - 3.5) * .24]); }));
    [[-.35, 4], [.45, 4]].forEach(([x, n], l) => { ids[l] = []; for (let i = 0; i < n * n; i++) { ids[l].push(nodes.length); nodes.push({ p: [x, ((i / n | 0) - 1.5) * .42, (i % n - 1.5) * .42], r: .05 }); } });
    ids[2] = []; for (let i = 0; i < 10; i++) { ids[2].push(nodes.length); nodes.push({ p: [1.25, .99 - i * .22, 0], r: i === 3 ? .085 : .05, h: i === 3 ? 1.95 : 0 }); }
    for (const p of on) { nodes.push({ p, r: .001 }); edges.push([nodes.length - 1, ids[0][R() * 16 | 0], 0]); }
    for (const a of ids[0]) for (let k = 0; k < 4; k++) edges.push([a, ids[1][R() * 16 | 0], 0]); for (const a of ids[1]) { edges.push([a, ids[2][R() * 10 | 0], 0]); if (R() < .4) for (let k = 0; k < 3; k++) edges.push([a, ids[2][3], 1.4, .5]); }
    const w = wires(N, nodes, edges, .3, .05, .004); for (let i = 0; i < N * .3; i++) { const lit = R() < .62, s = ball(1), k = R() * 3 | 0, c = lit ? on[R() * on.length | 0] : [-1.3, .84 - (R() * 8 | 0) * .24, ((R() * 8 | 0) - 3.5) * .24], e = lit ? .095 : .1; const m = [0, 1, 2].map(j => (R() * 2 - 1) * e * (j ? 1 : .3)); if (!lit) m[1 + (R() * 2 | 0)] = (R() < .5 ? -1 : 1) * e; w.set([c[0] + m[0], c[1] + m[1], c[2] + m[2], lit && R() < .75 ? .9 : 0], i * 4); }
    return w;
  },
  pages: N => fill(N, () => { // lecture notes, with the answer lit up
    const i = R() * 6 | 0, z = (i - 2.5) * .36, ox = (i - 2.5) * .16, W = .72, H = .98, q = R(); let x, y, h = 0;
    if (q < .3) { [x, y] = R() < .42 ? [(R() * 2 - 1) * W, (R() < .5 ? -1 : 1) * H] : [(R() < .5 ? -1 : 1) * W, (R() * 2 - 1) * H]; }
    else if (q < .4) { x = (R() * 2 - 1) * W; y = (R() * 2 - 1) * H; }
    else { const l = R() * 11 | 0, len = .55 + .45 * Math.abs(Math.sin(l * 2.3 + i * 1.7)); const u = R(); x = -W * .82 + u * W * 1.64 * len; y = H * .82 - l * .163 + (R() - .5) * .03; if (i === 5 && (l === 4 || l === 5)) { h = 1 + (l - 4 + u) / 2.01; y += (R() - .5) * .05; } }
    return [x + ox, y, z + Math.sin(x * 1.6 + i) * .05, h]; }),
  code: N => { // </>
    const seg = [[-.62, .72, -1.38, 0, 0], [-1.38, 0, -.62, -.72, 0], [.62, .72, 1.38, 0, 0], [1.38, 0, .62, -.72, 0], [-.26, -.98, .26, .98, 1]];
    return fill(N, () => { const s = seg[R() < .26 ? 4 : R() * 4 | 0], u = R(), a = R() * 6.2832, r = .105 * (R() < .75 ? 1 : Math.sqrt(R())), dx = s[2] - s[0], dy = s[3] - s[1], l = Math.hypot(dx, dy); let k = Math.cos(a) * r, z = Math.sin(a) * r; return [s[0] + dx * u - dy / l * k, s[1] + dy * u + dx / l * k, z * 1.5, s[4] ? 1 + u * .999 : 0]; });
  },
  hand: N => { // 21 landmarks, the way a hand tracker sees them
    const P = [[0, -1], [-.38, -.74], [-.68, -.42], [-.9, -.14], [-1.05, .1], [-.34, .02], [-.42, .42], [-.46, .68], [-.49, .92], [-.08, .08], [-.09, .54], [-.09, .83], [-.09, 1.1], [.17, .03], [.22, .44], [.26, .71], [.28, .95], [.4, -.1], [.53, .2], [.6, .4], [.66, .6]].map(([x, y], i) => [x, y, i % 4 === 0 && i ? .14 : i > 4 ? .04 * (i % 4) : .1]);
    const E = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]], hot = [4, 5, 6, 7];
    const nodes = P.map((p, i) => ({ p, r: .052, h: [0, 5, 6, 7, 8].includes(i) ? 1 + [0, 5, 6, 7, 8].indexOf(i) / 4.01 : 0 })), edges = E.flatMap(([a, b], i) => { const j = hot.indexOf(i); return Array(3).fill([a, b, j < 0 ? 0 : 1 + j / 4.01, 1 / 4.01]); });
    const w = wires(N, nodes, edges, .42, .05, .009); for (let i = 0; i < N * .34; i++) { const [a, b] = E[R() * E.length | 0], c = ball(.125 - .035 * R()); w.set([...add(V(P[a], P[b], R()), [c[0], c[1], c[2] * .8]), 0], i * 4); } return w;
  },
  globe: N => { // the web, with a search crossing it
    const on = (la, lo, r = 1.12) => [Math.cos(la) * Math.cos(lo) * r, Math.sin(la) * r, Math.cos(la) * Math.sin(lo) * r], pts = Array.from({ length: 34 }, () => on(Math.asin(R() * 1.7 - .85), R() * 6.2832)), arc = [];
    for (let i = 0; i < 33; i++) { const a = pts[i], b = pts[i + 1], d = Math.hypot(...a.map((v, k) => v - b[k])); if (d < 1.7) arc.push([a, b, d]); }
    return fill(N, () => { const q = R(); if (q < .5) { return R() < .5 ? on(((R() * 11 | 0) - 5) * .2618, R() * 6.2832) : on(R() * 3.1416 - 1.5708, (R() * 24 | 0) * .2618); } if (q < .62) return add(pts[R() * 34 | 0], ball(.045));
      if (q < .74) return ball(1.1); const j = R() * arc.length | 0, [a, b, d] = arc[j], u = R(), p = V(a, b, u), l = Math.hypot(...p), r = 1.12 + Math.sin(u * 3.1416) * d * .28, hot = j < 5; return [...add(p.map(v => v / l * r), ball(.007)), hot ? 1 + (j + u) / 5.01 : 0]; });
  },
  voice: N => fill(N, () => { // a sentence, spoken in a circle
    const a = R() * 6.2832, b = Math.round(a / 6.2832 * 132) / 132 * 6.2832, e = .5 + .5 * Math.sin(b * 3 + 1), amp = .06 + .52 * Math.abs(Math.sin(b * 11) * Math.cos(b * 4.5 + .6)) * (.35 + e * .65), q = R();
    if (q < .72) { const r = 1.02, y = (R() * 2 - 1) * amp; return [Math.cos(b) * r + (R() - .5) * .012, y, Math.sin(b) * r + (R() - .5) * .012]; }
    if (q < .84) return [...add([Math.cos(a) * 1.02, 0, Math.sin(a) * 1.02], ball(.01)), 1 + a / 6.2832 * .999];
    const p = ball(.44 + .05 * Math.sin(a * 6)); return p; }),
  dust: N => fill(N, () => { const p = ball(1); const r = .6 + 3.2 * Math.cbrt(R()); return [p[0] * r * 1.7, p[1] * r, p[2] * r * .9 - .6, R() < .015 ? .9 : 0]; }),
  net: N => {
    const l = [6, 10, 12, 10, 4], nodes = [], edges = [], at = [];
    l.forEach((n, i) => { at.push(nodes.length); for (let j = 0; j < n; j++) { const a = j / n * 6.2832 + i * .4, r = .35 + n * .062; nodes.push({ p: [(i - 2) * .68, Math.cos(a) * r, Math.sin(a) * r] }); } });
    for (let i = 0; i < 4; i++) for (let a = 0; a < l[i]; a++) for (let b = 0; b < l[i + 1]; b++) if (R() < .62) edges.push([at[i] + a, at[i + 1] + b, 0]);
    const path = [1, 4, 7, 3, 1].map((j, i) => at[i] + j); path.forEach((n, i) => { nodes[n].h = 1 + i / 4.01; if (i) for (let k = 0; k < 7; k++) edges.push([path[i - 1], n, 1 + (i - 1) / 4.01, 1 / 4.01]); });
    return wires(N, nodes, edges, .36, .06, .005);
  },
  crates: N => {
    const box = []; for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) for (let z = 0; z < 3; z++) { if (R() < .2) continue; const h = .17 + R() * .07; box.push([(x - 1.5) * .62, (y - 1) * .66 - .27 + h, (z - 1) * .62, .2 + R() * .05, h, .2, 0]); }
    const front = box.filter(b => b[2] > .5); front[front.length >> 1][6] = 1;
    const hot = box.find(b => b[6]);
    return fill(N, () => {
      const q = R(); if (q < .1) { const y = (R() * 3 | 0) - 1; return [(R() * 2 - 1) * 1.28, y * .66 - .29, (R() * 2 - 1) * .98]; }
      if (q < .15) { return [(R() < .5 ? -1 : 1) * 1.28, R() * 2.1 - .97, (R() < .5 ? -1 : 1) * .98]; }
      const b = q > .94 ? hot : box[R() * box.length | 0], s = [0, 1, 2].map(() => R() * 2 - 1), k = R() * 3 | 0; s[k] = s[k] < 0 ? -1 : 1; if (R() < .68) { const j = (k + 1 + (R() * 2 | 0)) % 3; s[j] = s[j] < 0 ? -1 : 1; }
      return [b[0] + s[0] * b[3], b[1] + s[1] * b[4], b[2] + s[2] * b[5], b[6]];
    });
  },
  tree: N => {
    const nodes = [], edges = []; let hot = 0;
    const grow = (p, d, an, len, par, h) => { const i = nodes.length; nodes.push({ p, r: .075 - d * .008, h: h && 1 + d / 6.01 }); if (par != null) for (let k = 0; k < (h ? 5 : Math.max(1, 4 - d)); k++) edges.push([par, i, h && 1 + (d - 1) / 6.01, h && 1 / 6.01]); if (d === 6) return;
      const side = [1, 0, 1, 1, 0, 1][d]; for (const s of [0, 1]) { const a = an + 1.57 + (d % 2 ? .5 : 0), w = (s ? 1 : -1) * len; grow([p[0] + Math.cos(a - 1.57 * (d % 2 ? .75 : 1)) * w * 1.15, p[1] - .33, p[2] + Math.sin(a - 1.57 * (d % 2 ? .75 : 1)) * w], d + 1, an + .55, len * .63, i, h && s === side ? 1 : 0); } };
    grow([0, 1.02, 0], 0, 0, .86, null, 1); return wires(N, nodes, edges, .42, .05, .006);
  },
  land: N => {
    const f = (x, z) => .42 * Math.sin(x * 1.7 + .6) * Math.cos(z * 1.5) + .2 * Math.sin(x * 3.1 - z * 2.3) + .1 * Math.cos(z * 4.7 + x) + .13 * (x * x * .5 + z * z * .7) - .35;
    let p = [-1.35, -.95], v = [0, 0]; const tr = []; for (let i = 0; i < 420; i++) { const e = .01, g = [(f(p[0] + e, p[1]) - f(p[0] - e, p[1])) / .02, (f(p[0], p[1] + e) - f(p[0], p[1] - e)) / .02]; v = [v[0] * .93 - g[0] * .0022, v[1] * .93 - g[1] * .0022]; p = [p[0] + v[0], p[1] + v[1]]; tr.push([...p]); }
    const end = tr.at(-1), G = 74;
    return fill(N, () => { const q = R(); if (q < .055) { const j = R() * tr.length | 0, a = tr[j]; return [...add([a[0], f(...a) + .035, a[1]], ball(.02 * R())), 1 + j / tr.length * .999]; } if (q < .085) return [...add([end[0], f(...end) + .1, end[1]], ball(.075)), 1];
      let x = R() * 3.8 - 1.9, z = R() * 3 - 1.5; if (q < .8) { if (R() < .5) x = Math.round(x * G / 3.8) * 3.8 / G; else z = Math.round(z * G / 3.8) * 3.8 / G; } return [x, f(x, z), z]; });
  },
  door: N => {
    const w = .56, h = 1.16, y0 = -1.0;
    return fill(N, () => { const q = R();
      if (q < .3) { const s = R() * (2 * h + 2 * w + .4), j = ball(.022 * R()); const p = s < 2 * h ? [R() < .5 ? -w : w, y0 + R() * 2 * h * .93, 0] : [(R() * 2 - 1) * w, y0 + 2 * h * .93, 0]; return [...add(p, j), 1]; }
      if (q < .52) { const z = R() ** 1.5 * 2.3, k = 1 + z * .75; return [(R() * 2 - 1) * w * k, y0 + .005, z, R() < .72 * (1 - z / 2.6) ? .85 : 0]; }
      if (q < .62) { const z = -R() * 2.6, a = R() * 4 | 0, k = R() * 2 - 1, u = Math.round(z * 4) / 4; return [a < 2 ? (a ? 1 : -1) * w : k * w, a < 2 ? y0 + (k + 1) * h * .93 : a === 2 ? y0 : y0 + 2 * h * .93, u]; }
      if (q < .9) { let x = (R() * 2 - 1) * 2.7, z = R() * 3.6 - 1.3; if (R() < .5) x = Math.round(x * 5) / 5; else z = Math.round(z * 5) / 5; return [x, y0, z]; }
      return [(R() * 2 - 1) * 2.4, R() * 2.6 - 1, R() * 2 - 1.2]; });
  },
  hole: N => fill(N, () => { const q = R(), a = R() * 6.2832;
    if (q < .66) { const r = .86 + 2.9 * R() ** 3.1; return [Math.cos(a) * r, (R() - .5) * .045 * r, Math.sin(a) * r, r < 1.02 ? .95 : r < 1.3 && R() < .4 ? .7 : 0]; }
    if (q < .9) { const r = .87 + .3 * R() ** 2.6; return [Math.cos(a) * r, Math.sin(a) * r * .985 + (Math.abs(Math.sin(a) * r) < .1 ? .1 : 0), .02, r < .9 ? .85 : 0]; }
    const p = ball(1.6 + 2 * R()); return [p[0] * 1.4, Math.abs(p[1]) < .1 ? .2 : p[1], p[2]]; })
};
const fromNet = (N, d, W, H, f, deep) => {
  const at = (x, y) => d[(((f / 5 | 0) * H + y) * W * 5 + (f % 5) * W + x) * 4], ok = [];
  for (let y = 1; y < H - 2; y++) for (let x = 1; x < W - 2; x++) if (Math.max(at(x, y), at(x + 1, y), at(x, y + 1), at(x + 1, y + 1)) > 127) ok.push([x, y]);
  if (!ok.length) return shapes.dust(N);
  return fill(N, () => { for (let k = 0; ; k++) { const [x, y] = ok[R() * ok.length | 0], a = R(), b = R(), v = (at(x, y) * (1 - a) + at(x + 1, y) * a) * (1 - b) + (at(x, y + 1) * (1 - a) + at(x + 1, y + 1) * a) * b;
    if (v < 127.5 && k < 40) continue; const edge = v < 141; if (!edge && R() < .72 && k < 40) continue;
    return [(x + a + .5) / W * 2 - 1, -((y + b + .5) / H * 2 - 1) * H / W, (R() * 2 - 1) * deep, R() < .012 ? 1 : 0]; } });
};
return { shapes, fromNet };
};
const G = geo();

window.FX = class {
  constructor(cv, N, { dpr = 1.5, still = false } = {}) {
    const g = this.g = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: still }); if (!g) throw Error('no webgl2');
    this.hdr = !!(g.getExtension('EXT_color_buffer_float') || g.getExtension('EXT_color_buffer_half_float')); g.getExtension('OES_texture_float_linear');
    Object.assign(this, { cv, N, n: N, dpr, m: [9, 9], M: [9, 9], mv: [0, 0], amt: 0, over: 0, buf: {}, trail: .8, dt: 1, ca: 1, sk: [0, 0, 9], ray: 0, light: [.5, .5], refl: 0, floor: .33, warp: 0, hole: 0, hs: { ctr: [0, 0], zoom: 1, roll: .16, inc: .15 }, hq: 110, hd: 2, tall: null });
    const mk = (v, f) => { const P = g.createProgram(); [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]].forEach(([k, s]) => { const h = g.createShader(k); g.shaderSource(h, s); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(h)); g.attachShader(P, h); }); if (v === QV) g.bindAttribLocation(P, 0, 'p'); g.linkProgram(P); const c = {}; return { P, u: n => c[n] ??= g.getUniformLocation(P, n) }; };
    this.pt = mk(VS, FS); this.fade = mk(QV, FADE); this.blur = mk(QV, BLUR); this.out = mk(QV, OUT); this.hp = mk(QV, HOLE); this.copy = mk(QV, COPY);
    this.quad = g.createVertexArray(); g.bindVertexArray(this.quad); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    this.va = g.createVertexArray(); g.bindVertexArray(this.va); const sd = new Float32Array(N * 4).map(Math.random); this.up(sd, 's'); g.enableVertexAttribArray(0); g.enableVertexAttribArray(1); g.enableVertexAttribArray(2); g.vertexAttribPointer(2, 4, g.FLOAT, false, 0, 0);
    this.up(G.shapes.dust(N), 'dust'); if (still) return;
    try { this.w = new Worker(URL.createObjectURL(new Blob([`const G=(${geo})();onmessage=({data:{k,N,a}})=>{const d=a?G.fromNet(N,...a):G.shapes[k](N);postMessage({k,d},[d.buffer])}`]))); this.w.onmessage = ({ data: { k, d } }) => { this.up(d, k); this.wait?.[k]?.(); }; this.w.onerror = () => { this.w = null; for (const k in this.wait) this.wait[k](1); }; } catch { this.w = null; }
  }
  up(d, k) { const g = this.g; this.buf[k] ||= g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, this.buf[k]); g.bufferData(g.ARRAY_BUFFER, d, g.STATIC_DRAW); }
  /* build a shape in the worker; draw() makes it on the spot if it is needed sooner */
  ask(k) { if (this.w && !this.buf[k]) this.w.postMessage({ k, N: this.N }); }
  need(k) { if (!this.buf[k] && G.shapes[k]) this.up(G.shapes[k](this.N), k); return this.buf[k]; }
  net(k, a) { return this.w ? new Promise(r => { (this.wait ||= {})[k] = bad => { if (bad) this.up(G.fromNet(this.N, ...a), k); r(); }; this.w.postMessage({ k, N: this.N, a }); }) : this.up(G.fromNet(this.N, ...a), k); }
  async name() {
    const tall = this.asp < .8; if (this.tall === tall) return; this.tall = tall;
    const i = new Image(); i.src = tall ? 'tall.webp' : 'wide.webp'; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data, W = i.width / 5, H = i.height / 6; await Promise.all([[2, 'n0', .5], [9, 'n1', .22], [29, 'name', .045]].map(([f, k, z]) => this.net(k, [d, W, H, f, z]))); this.ready = true;
  }
  size() {
    const { cv, g } = this, s = Math.min(devicePixelRatio || 1, this.dpr), w = Math.round(cv.clientWidth * s), h = Math.round(cv.clientHeight * s); if (!w || !h) return; this.asp = w / h; if (w === cv.width && h === cv.height && this.T) return;
    cv.width = w; cv.height = h; this.s = h / 900; this.T?.forEach(t => { g.deleteTexture(t.t); g.deleteFramebuffer(t.f); });
    const mk = (a, b) => { const t = g.createTexture(); a = Math.max(2, a | 0); b = Math.max(2, b | 0); g.bindTexture(g.TEXTURE_2D, t); this.hdr ? g.texImage2D(g.TEXTURE_2D, 0, g.RGBA16F, a, b, 0, g.RGBA, g.HALF_FLOAT, null) : g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, a, b, 0, g.RGBA, g.UNSIGNED_BYTE, null); for (const [p, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, p, v); const f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); g.clearColor(0, 0, 0, 1); g.clear(g.COLOR_BUFFER_BIT); return { t, f, w: a, h: b }; };
    this.T = [mk(w, h), mk(w, h), mk(w / 4, h / 4), mk(w / 4, h / 4), mk(w / 14, h / 14), mk(w / 14, h / 14), mk(w / this.hd, h / this.hd)]; this.name();
  }
  pass(p, src, dst, set) { const g = this.g; g.useProgram(p.P); g.bindFramebuffer(g.FRAMEBUFFER, dst?.f || null); g.viewport(0, 0, dst?.w || this.cv.width, dst?.h || this.cv.height); src.forEach((t, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t.t); g.uniform1i(p.u('ABC'[i]), i); }); set?.(p.u); g.bindVertexArray(this.quad); g.drawArrays(g.TRIANGLES, 0, 3); }
  /* a, b: scenes {k, o:[x,y,z], r:[x,y,z], sc, sp, d} */
  draw(a, b, mix, t, fly = 0) {
    if (!this.T || !this.need(a.k) || !this.need(b.k)) return; const { g, T } = this, tr = Math.pow(this.trail, this.dt);
    const pm = [...this.m]; if (this.over && this.m[0] > 8) this.m = [...this.M]; this.m = this.m.map((v, i) => v + (this.M[i] - v) * .16); this.mv = this.mv.map((v, i) => v * .86 + (pm[0] > 8 ? 0 : (this.m[i] - pm[i])) * .5); this.amt += ((this.over ? 1 : 0) - this.amt) * .07;
    const [cur, old] = this.flip ? [T[1], T[0]] : [T[0], T[1]]; this.flip = !this.flip; g.disable(g.BLEND);
    this.pass(this.fade, [old], cur, u => { g.uniform1f(u('k'), Math.pow(Math.min(.9, this.trail + (this.trail && this.warp * 4)), this.dt)); g.uniform1f(u('z'), this.warp); });
    if (this.hole > .01) { const H = this.hs; this.pass(this.hp, [], T[6], u => { for (const [n, v] of [['t', t], ['asp', this.asp], ['zoom', H.zoom], ['roll', H.roll], ['inc', H.inc], ['q', this.hq]]) g.uniform1f(u(n), v); g.uniform2f(u('ctr'), ...H.ctr); }); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); this.pass(this.copy, [T[6]], cur, u => g.uniform1f(u('k'), (1 - tr) * this.hole)); g.disable(g.BLEND); }
    const u = this.pt.u; g.useProgram(this.pt.P); g.bindVertexArray(this.va); [a, b].forEach((q, i) => { g.bindBuffer(g.ARRAY_BUFFER, this.buf[q.k]); g.vertexAttribPointer(i, 4, g.FLOAT, false, 0, 0); });
    const F = (n, v) => g.uniform1f(u(n), v); F('t', t); F('mx', mix); F('asp', this.asp); F('px', this.s * 1.5); F('amt', this.amt); F('fly', fly); F('spA', a.sp || 0); F('spB', b.sp || 0); F('dim', a.d + (b.d - a.d) * mix); F('gain', (1 - tr) * 1.05 * Math.sqrt(90000 / this.n) * (this.bright || 1));
    g.uniform2f(u('sc'), a.sc, b.sc); g.uniform2f(u('m'), ...this.m); g.uniform2f(u('mv'), ...this.mv); g.uniform3f(u('sk'), ...this.sk); g.uniform4f(u('oA'), ...a.o, 0); g.uniform4f(u('oB'), ...b.o, 0); g.uniform3f(u('rA'), ...a.r); g.uniform3f(u('rB'), ...b.r);
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); g.drawArrays(g.POINTS, 0, this.n); g.disable(g.BLEND);
    const bl = (s, d, x, y, th) => this.pass(this.blur, [s], d, u => { g.uniform2f(u('d'), x / d.w, y / d.h); g.uniform1f(u('th'), th); });
    bl(cur, T[2], 1, 0, .02); bl(T[2], T[3], 0, 1, 0); bl(T[3], T[4], 1.2, 0, 0); bl(T[4], T[5], 0, 1.2, 0);
    this.pass(this.out, [cur, T[3], T[5]], null, u => { g.uniform1f(u('t'), t); g.uniform1f(u('ca'), this.ca + this.warp * 40); g.uniform1f(u('ray'), this.ray); g.uniform1f(u('rs'), this.refl); g.uniform1f(u('fl'), this.floor); g.uniform2f(u('lt'), ...this.light); g.uniform1f(u('asp'), this.asp); });
  }
};
})();
