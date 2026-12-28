/*
  Draws everything on the stage as light.

  Every bar, node and line is one item: a rounded box with a position, size and colour. When a step
  changes an item, it glides to its new place on a spring. That is why a bar can turn into a node when
  you switch from sorting to graphs: it is the same item with a new shape to settle into.

  On top of that sit thousands of specks of dust. Each one belongs to an item, but follows where that
  item was a moment ago. The recent past is kept in a small texture, one row for every 1/60 second, so
  the graphics card can look it up by itself.
*/

const SLOTS = 300, FLOATS = 16, PAST = 32;        // items, numbers per item, moments remembered
const X = 0, Y = 1, W = 2, H = 3, ROUND = 4, TURN = 5, ALPHA = 6, GLOW = 7, RED = 8, KIND = 11, FILL = 12;
export const BAR = 0, NODE = 1, LINE = 2;

const HEAD = `#version 300 es
precision highp float;precision highp int;
`;
const ITEM_VS = HEAD + `
layout(location=0) in uint slot;
uniform highp sampler2D D;uniform vec2 size;
out vec2 p,at;flat out vec4 g,m,c,e;
void main(){
  int i=int(slot)*4;
  g=texelFetch(D,ivec2(i,${PAST}),0);m=texelFetch(D,ivec2(i+1,${PAST}),0);c=texelFetch(D,ivec2(i+2,${PAST}),0);e=texelFetch(D,ivec2(i+3,${PAST}),0);
  vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  p=q*(g.zw+2.+50.*step(.01,m.w));
  float s=sin(m.y),k=cos(m.y);
  at=g.xy+vec2(p.x*k-p.y*s,p.x*s+p.y*k);
  gl_Position=vec4(at.x/size.x*2.-1.,1.-at.y/size.y*2.,0.,1.);
}`;
const ITEM_FS = HEAD + `
in vec2 p,at;flat in vec4 g,m,c,e;uniform float px,sweep;out vec4 o;
float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return min(max(q.x,q.y),0.)+length(max(q,0.))-r;}
void main(){
  float up=-p.y,kind=clamp(c.w,0.,1.),r=min(min(g.z,g.w),up>0.?m.x:mix(1.5,m.x,kind));
  float d=box(p,g.zw,r),inside=clamp(.5-d/px,0.,1.),v=clamp(.5+.5*up/max(g.w,.01),0.,1.);
  float rim=smoothstep(1.8,.3,abs(d+1.)),side=p.x/max(g.z,.01)*.5+.5;
  vec3 bar=c.rgb*((.07+.72*v*v)*mix(1.16,.8,side)*e.x+rim*mix(.16,.95,v));    // a column of light, dark at the floor
  vec3 node=vec3(.012,.018,.06)+c.rgb*(e.x*(.5+.38*v)+rim);
  vec3 col=c.w>1.5?c.rgb*(.85+m.w):mix(bar,node,kind);
  float wave=(at.x-sweep)/80.;col*=1.+1.5*exp(-wave*wave);
  vec3 halo=c.rgb*m.w*exp(-max(d,0.)*.08)*.3*(1.-inside);
  o=vec4((col*inside+halo)*m.z,inside*m.z*(c.w>1.5?1.:.93));
}`;
const DUST_VS = HEAD + `
layout(location=0) in uint from;layout(location=1) in uint to;layout(location=2) in vec4 s;
uniform highp sampler2D D;uniform int now;uniform float part,mixv,t,dpr,sweep;uniform vec2 size;
out vec3 col;
const int R=${PAST};
vec4 past(int i,float d){float q=part-d,f=floor(q);int k=now+int(f);return mix(texelFetch(D,ivec2(i,((k%R)+R)%R),0),texelFetch(D,ivec2(i,(((k+1)%R)+R)%R),0),q-f);}
void find(uint slot,out vec2 p,out vec4 look){
  if(slot>=${SLOTS}u){                                             // free dust, drifting in the dark
    p=vec2(fract(s.x+t*(s.z-.5)*.006),fract(s.y-t*(.001+.004*s.w)))*size;look=vec4(vec3(.16,.27,.8)*(.2+.8*s.z*s.z),.5);return;
  }
  int i=int(slot)*4;float d=1.+s.w*s.w*22.;
  vec4 g=past(i,d),m=past(i+1,d),c=past(i+2,d);vec2 v=g.xy-past(i,d+1.).xy;float speed=length(v);
  float u=fract(s.x+t*(.05+.09*s.y)),h=fract(s.y+t*(.02+.045*s.z)),a=s.x*6.2832+t*(.2+.35*s.y)*(s.z>.5?1.:-1.);
  vec2 bar=vec2((s.x*2.-1.)*max(g.z-2.,0.),(1.-2.*h)*g.w),orb=vec2(cos(a),sin(a))*g.z*(1.04+.55*s.w*s.w),q;
  float fade;
  if(c.w>1.5){q=vec2((u*2.-1.)*g.z,(s.z-.5)*(g.w+4.));fade=sin(u*3.1416)*(.12+1.5*m.w);}
  else{float k=clamp(c.w,0.,1.);q=mix(bar,orb,k);fade=mix(sin(h*3.1416)*.55,.3+.9*m.w,k);}
  float si=sin(m.y),co=cos(m.y);p=g.xy+vec2(q.x*co-q.y*si,q.x*si+q.y*co);
  p+=(s.zx-.5)*min(speed,14.)*2.6;
  float wave=(p.x-sweep)/90.,lift=exp(-wave*wave);p.y-=lift*s.z*s.z*70.;
  look=vec4(c.rgb,m.z*(fade*(.42+mix(.25,.95,clamp(c.w,0.,1.))*m.w)+min(speed,12.)*.075+lift*.9));
}
void main(){
  vec2 a,b;vec4 x,y;float k=clamp(mixv*1.6-s.w*.6,0.,1.);k=k*k*k*(k*(k*6.-15.)+10.);
  find(to,b,y);if(k<1.)find(from,a,x);else{a=b;x=y;}
  vec2 p=mix(a,b,k);p+=vec2(sin(s.x*40.+t),cos(s.y*40.-t))*sin(k*3.1416)*(16.+60.*s.z);
  vec4 l=mix(x,y,k);col=l.rgb*l.a;
  gl_Position=vec4(p.x/size.x*2.-1.,1.-p.y/size.y*2.,0.,1.);gl_PointSize=dpr*(1.5+2.2*s.z*s.z);
}`;
const DUST_FS = HEAD + `in vec3 col;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;o=vec4(col*exp(-dot(q,q)*3.)*.75,0.);}`;
const QUAD_VS = HEAD + `out vec2 u;void main(){u=vec2(gl_VertexID<<1&2,gl_VertexID&2);gl_Position=vec4(u*2.-1.,0.,1.);}`;
const BLUR_FS = HEAD + `in vec2 u;uniform sampler2D A;uniform vec2 d;out vec4 o;void main(){vec3 c=texture(A,u).rgb*.227;
c+=(texture(A,u+d*1.385).rgb+texture(A,u-d*1.385).rgb)*.316;c+=(texture(A,u+d*3.231).rgb+texture(A,u-d*3.231).rgb)*.0703;o=vec4(min(c,vec3(8.)),1.);}`;
const LAST_FS = HEAD + `
in vec2 u;uniform sampler2D A,B,C;uniform vec2 size,mid;uniform vec4 floorAt;uniform float t;out vec4 o;
float grain(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){
  vec2 p=vec2(u.x,1.-u.y)*size;
  vec3 c=texture(A,u).rgb+texture(B,u).rgb*.34+texture(C,u).rgb*.5;
  float deep=p.y-floorAt.x,wide=exp(-pow((p.x-floorAt.z)/floorAt.w,4.));
  if(floorAt.y>.01&&deep>0.){                                     // a wet floor: the scene again, upside down and rippling
    float w=(sin(deep*.42+t*1.5)+sin(deep*.19-t*1.1+p.x*.018))*(.5+deep*.045);
    vec2 q=vec2(p.x+w,floorAt.x-deep*1.25)/size;q.y=1.-q.y;
    c+=(texture(A,q).rgb*.55*exp(-deep*.02)+texture(B,q).rgb*.75+texture(C,q).rgb*.3)*exp(-deep*.026)*.62*floorAt.y;
  }
  c+=vec3(.10,.19,.62)*exp(-abs(deep)*.55)*wide*.42*floorAt.y;
  vec2 g=(p-mid)/size.y;c+=vec3(.007,.014,.055)*exp(-dot(g,g)*3.);
  c=1.-exp(-c*1.55);c+=(grain(u*917.+fract(t))-.5)*.012;
  o=vec4(vec3(.012,.016,.043)+c*(1.-vec3(.012,.016,.043)),1.);
}`;

/* Moves a value to its goal the way a well damped spring would, however long the frame took. */
function spring(now, speed, i, j, goal, stiff, dt) {
  const e = Math.exp(-stiff * dt), d = now[i] - goal, k = (speed[j] + stiff * d) * dt;
  now[i] = goal + (d + k) * e;
  speed[j] = (speed[j] - stiff * k) * e;
}

export class Stage {
  constructor(canvas, words, { dust = 34000, dpr = 2 } = {}) {
    this.canvas = canvas; this.words = words; this.pen = words.getContext('2d'); this.maxDpr = dpr; this.dust = dust;
    this.now = new Float32Array(SLOTS * FLOATS); this.old = new Float32Array(SLOTS * FLOATS); this.goal = new Float32Array(SLOTS * FLOATS);
    this.speed = new Float32Array(SLOTS * 4); this.item = new Array(SLOTS).fill(null); this.tags = new Map();
    this.order = new Uint16Array(SLOTS); this.tick = 0; this.part = 0; this.mix = 1; this.time = 0; this.sweep = -9999;
    this.floor = { y: 0, on: 0, goal: 0, x: 0, w: 1 }; this.stiff = 14; this.mood = 0;
    try { this.begin(); } catch (e) { console.warn('Drawing without WebGL:', e.message); this.gl = null; }
    this.resize();
  }

  begin() {
    const g = this.gl = this.canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
    if (!g) throw Error('no WebGL2');
    if (!g.getExtension('EXT_color_buffer_float') && !g.getExtension('EXT_color_buffer_half_float')) throw Error('no float buffers');
    const make = (vs, fs) => {
      const P = g.createProgram(), at = {};
      for (const [type, source] of [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]]) {
        const s = g.createShader(type); g.shaderSource(s, source); g.compileShader(s);
        if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(s));
        g.attachShader(P, s);
      }
      g.linkProgram(P);
      return { P, u: name => (at[name] ??= g.getUniformLocation(P, name)) };
    };
    this.items = make(ITEM_VS, ITEM_FS); this.specks = make(DUST_VS, DUST_FS); this.blur = make(QUAD_VS, BLUR_FS); this.last = make(QUAD_VS, LAST_FS);
    this.data = g.createTexture(); g.bindTexture(g.TEXTURE_2D, this.data);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA32F, SLOTS * 4, PAST + 1, 0, g.RGBA, g.FLOAT, null);
    for (const k of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, k, g.NEAREST);
    this.none = g.createVertexArray();
    this.itemVao = g.createVertexArray(); g.bindVertexArray(this.itemVao); this.orderBuffer = g.createBuffer();
    g.bindBuffer(g.ARRAY_BUFFER, this.orderBuffer); g.bufferData(g.ARRAY_BUFFER, this.order.byteLength, g.DYNAMIC_DRAW);
    g.enableVertexAttribArray(0); g.vertexAttribIPointer(0, 1, g.UNSIGNED_SHORT, 0, 0); g.vertexAttribDivisor(0, 1);
    this.dustVao = g.createVertexArray(); g.bindVertexArray(this.dustVao); this.home = [0, 1].map(k => {
      const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Uint16Array(this.dust).fill(65535), g.DYNAMIC_DRAW);
      g.enableVertexAttribArray(k); g.vertexAttribIPointer(k, 1, g.UNSIGNED_SHORT, 0, 0); return b;
    });
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array(this.dust * 4).map(Math.random), g.STATIC_DRAW);
    g.enableVertexAttribArray(2); g.vertexAttribPointer(2, 4, g.FLOAT, false, 0, 0); g.bindVertexArray(null);
    this.where = new Uint16Array(this.dust).fill(65535); this.count = this.dust;
  }

  resize() {
    const { canvas, gl: g } = this, dpr = Math.min(devicePixelRatio || 1, this.maxDpr), w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    this.size = [w, h]; this.dpr = dpr;
    for (const c of [canvas, this.words]) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    if (!g) return;
    this.sheets?.forEach(s => { g.deleteTexture(s.t); g.deleteFramebuffer(s.f); });
    this.sheets = [1, 4, 4, 13, 13].map(k => {
      const s = { w: Math.max(2, canvas.width / k | 0), h: Math.max(2, canvas.height / k | 0), t: g.createTexture(), f: g.createFramebuffer() };
      g.bindTexture(g.TEXTURE_2D, s.t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA16F, s.w, s.h, 0, g.RGBA, g.HALF_FLOAT, null);
      for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v);
      g.bindFramebuffer(g.FRAMEBUFFER, s.f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, s.t, 0);
      return s;
    });
  }

  /* Say what should be on stage. Everything glides there by itself. */
  show({ items, tags = [], floor }) {
    const next = new Array(SLOTS).fill(null);
    let changed = false;
    for (const it of items) {
      const i = it.slot, o = i * FLOATS, g = this.goal;
      next[i] = it;
      if (!this.item[i]) changed = true;
      const line = it.kind === LINE;
      g.set([it.x ?? 0, it.y ?? 0, it.w ?? 0, it.h ?? 1, it.round ?? 5, 0, it.alpha ?? 1, it.glow ?? 0, ...it.color, it.kind, it.fill ?? 1], o);
      if (!this.item[i] && this.now[o + ALPHA] < .02) {           // new on stage: grow out of the floor, or fade in
        this.now.set(g.subarray(o, o + FLOATS), o); this.now[o + ALPHA] = 0; this.speed.fill(0, i * 4, i * 4 + 4);
        if (it.kind === BAR) { this.now[o + Y] += it.h; this.now[o + H] = 0; }
        if (it.kind === NODE) this.now[o + W] = this.now[o + H] = it.w * .3;
        if (line) this.now[o + KIND] = LINE;
        this.old.set(this.now.subarray(o, o + FLOATS), o);
      }
      if (line) this.now[o + KIND] = LINE;
    }
    if (this.item.some((it, i) => it && !next[i])) changed = true;
    this.item = next;
    const seen = new Set(tags.map(x => x.key));
    for (const x of tags) { const old = this.tags.get(x.key); this.tags.set(x.key, { x: x.x, y: x.y, alpha: 0, vx: [0], vy: [0], ...old, goal: x }); }
    for (const [key, x] of this.tags) if (!seen.has(key)) x.goal = null;
    if (floor) Object.assign(this.floor, { x: floor.x, w: floor.w, goal: 1, y: this.floor.on < .05 ? floor.y : this.floor.y, to: floor.y }); else this.floor.goal = 0;
    if (changed) this.gather();
  }

  /* Share the dust out again: big items get more of it, and some always stays free. */
  gather() {
    if (!this.gl) return;
    const g = this.gl, pull = [], free = .1;
    let sum = 0;
    this.item.forEach((it, i) => { if (it) { sum += it.dust ?? Math.sqrt(((it.w || 40) + 6) * ((it.h || 2) + 6)); pull.push([sum, i]); } });
    g.bindBuffer(g.ARRAY_BUFFER, this.home[0]); g.bufferSubData(g.ARRAY_BUFFER, 0, this.where);
    for (let n = 0, k = 0; n < this.dust; n++) {
      if (Math.random() < free || !sum) { this.where[n] = 65535; continue; }
      const at = Math.random() * sum; let lo = 0, hi = pull.length - 1;
      while (lo < hi) { k = (lo + hi) >> 1; if (pull[k][0] < at) lo = k + 1; else hi = k; }
      this.where[n] = pull[lo][1];
    }
    g.bindBuffer(g.ARRAY_BUFFER, this.home[1]); g.bufferSubData(g.ARRAY_BUFFER, 0, this.where);
    this.mix = 0;
  }

  move(dt, calm) {
    const { now, goal, speed, item } = this, stiff = calm ? 400 : this.stiff, soft = 1 - Math.exp(-dt * Math.max(9, stiff * .8));
    for (let i = 0; i < SLOTS; i++) {
      const o = i * FLOATS, it = item[i];
      if (!it) { now[o + ALPHA] *= Math.exp(-dt * 9); if (now[o + ALPHA] < .004) now[o + ALPHA] = 0; else if (now[o + KIND] > 1.5) this.join(i, o, this.gone?.[i]); continue; }
      if (it.kind !== LINE) {
        for (let k = 0; k < 4; k++) spring(now, speed, o + k, i * 4 + k, goal[o + k], it.quick ? 60 : stiff, dt);
        // A bar on the move hops over the others. The one going right passes in front.
        it.hop = calm || it.kind === NODE ? 0 : Math.min(26, Math.abs(speed[i * 4]) * .03) * (speed[i * 4] > 0 ? 1 : .25);
      }
      for (const k of [ROUND, ALPHA, GLOW, RED, RED + 1, RED + 2, FILL]) now[o + k] += (goal[o + k] - now[o + k]) * soft;
      if (it.kind !== LINE) now[o + KIND] += (Math.min(1, goal[o + KIND]) - now[o + KIND]) * soft;
    }
    this.gone ||= [];
    for (let i = 0; i < SLOTS; i++) if (item[i]?.kind === LINE) { this.join(i, i * FLOATS, item[i]); this.gone[i] = item[i]; now[i * FLOATS + H] += (goal[i * FLOATS + H] - now[i * FLOATS + H]) * soft; }
  }

  /* A line runs between two items or two points, wherever they are right now. */
  join(i, o, it) {
    if (!it) return;
    const n = this.now, end = e => (typeof e === 'number' ? [n[e * FLOATS], n[e * FLOATS + 1]] : [e.x, e.y]), [a, b] = [end(it.from), end(it.to)];
    n[o] = (a[0] + b[0]) / 2; n[o + 1] = (a[1] + b[1]) / 2; n[o + 2] = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2; n[o + TURN] = Math.atan2(b[1] - a[1], b[0] - a[0]);
  }

  frame(dt, calm = false) {
    this.time += dt;
    this.old.set(this.now);
    this.move(dt, calm);
    this.mix = Math.min(1, calm ? 1 : this.mix + dt / 1.5);
    const f = this.floor;
    f.on += (f.goal - f.on) * (1 - Math.exp(-dt * 6)); if (f.to) f.y += (f.to - f.y) * (1 - Math.exp(-dt * 8));
    if (this.sweep > -9999) { this.sweep += dt * this.size[0] * .95; if (this.sweep > this.size[0] * 1.3) this.sweep = -9999; }
    if (this.gl) this.light(dt); else this.plain();
    this.write(dt, calm);
  }

  light(dt) {
    const g = this.gl, { now, old } = this, [w, h] = this.size, live = new Float32Array(now);
    this.item.forEach((it, i) => { if (it?.hop) live[i * FLOATS + 1] -= it.hop; });
    // Remember the recent past in steps of 1/60 second, filling in between when a frame was slow.
    const row = (r, d) => g.texSubImage2D(g.TEXTURE_2D, 0, 0, r, SLOTS * 4, 1, g.RGBA, g.FLOAT, d);
    g.activeTexture(g.TEXTURE3); g.bindTexture(g.TEXTURE_2D, this.data);
    this.part += Math.min(dt * 60, PAST);
    const ticks = Math.floor(this.part), between = this.between ||= new Float32Array(now.length);
    for (let k = 1; k <= ticks; k++) { const a = k / ticks; for (let i = 0; i < now.length; i++) between[i] = (this.shown?.[i] ?? live[i]) * (1 - a) + live[i] * a; this.tick++; row(this.tick % PAST, between); }
    if (ticks) this.shown = live;
    this.part -= ticks;
    row(PAST, live);

    let n = 0;
    const depth = i => (this.item[i]?.kind ?? now[i * FLOATS + KIND]) >= 1.5 ? -5 : (this.item[i]?.z ?? 0) + (this.speed[i * 4] > 2 ? 2 : 0);
    for (let i = 0; i < SLOTS; i++) if (now[i * FLOATS + ALPHA] > .004) this.order[n++] = i;
    this.order.subarray(0, n).sort((a, b) => depth(a) - depth(b) || a - b);
    g.bindBuffer(g.ARRAY_BUFFER, this.orderBuffer); g.bufferSubData(g.ARRAY_BUFFER, 0, this.order);

    const [scene, b1, b2, c1, c2] = this.sheets, onto = s => { g.bindFramebuffer(g.FRAMEBUFFER, s?.f ?? null); g.viewport(0, 0, s?.w ?? this.canvas.width, s?.h ?? this.canvas.height); };
    onto(scene); g.clearColor(0, 0, 0, 1); g.clear(g.COLOR_BUFFER_BIT); g.enable(g.BLEND);
    let p = this.items; g.useProgram(p.P); g.bindVertexArray(this.itemVao); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
    g.uniform1i(p.u('D'), 3); g.uniform2f(p.u('size'), w, h); g.uniform1f(p.u('px'), 1 / this.dpr); g.uniform1f(p.u('sweep'), this.sweep);
    g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, n);
    p = this.specks; g.useProgram(p.P); g.bindVertexArray(this.dustVao); g.blendFunc(g.ONE, g.ONE);
    g.uniform1i(p.u('D'), 3); g.uniform1i(p.u('now'), this.tick); g.uniform1f(p.u('part'), this.part); g.uniform1f(p.u('mixv'), this.mix); g.uniform1f(p.u('t'), this.time);
    g.uniform1f(p.u('dpr'), this.dpr); g.uniform1f(p.u('sweep'), this.sweep); g.uniform2f(p.u('size'), w, h);
    g.drawArrays(g.POINTS, 0, this.count);
    g.disable(g.BLEND); g.bindVertexArray(this.none);
    const pass = (prog, from, to, set) => { g.useProgram(prog.P); onto(to); from.forEach((s, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, s.t); g.uniform1i(prog.u('ABC'[i]), i); }); set(prog.u); g.drawArrays(g.TRIANGLES, 0, 3); };
    const soften = (a, b, x, y) => pass(this.blur, [a], b, u => g.uniform2f(u('d'), x / b.w, y / b.h));
    soften(scene, b1, 1, 0); soften(b1, b2, 0, 1); soften(b2, c1, 1.3, 0); soften(c1, c2, 0, 1.3);
    const f = this.floor;
    pass(this.last, [scene, b2, c2], null, u => { g.uniform2f(u('size'), w, h); g.uniform2f(u('mid'), f.x || w / 2, h * .45); g.uniform4f(u('floorAt'), f.y, f.on, f.x, Math.max(1, f.w)); g.uniform1f(u('t'), this.time); });
  }

  /* No WebGL: the same items as flat shapes. */
  plain() {
    const { pen: c, dpr } = this;
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, ...this.size);
    const list = this.item.map((it, i) => [it, i]).filter(([it]) => it).sort(([a], [b]) => (a.kind === LINE ? -5 : a.z ?? 0) - (b.kind === LINE ? -5 : b.z ?? 0));
    for (const [it, i] of list) {
      const n = this.now.subarray(i * FLOATS, i * FLOATS + FLOATS), rgb = [0, 1, 2].map(k => Math.round(Math.min(1, n[RED + k]) * 235));
      c.save(); c.globalAlpha = n[ALPHA]; c.translate(n[X], n[Y] - (it.hop || 0)); c.rotate(n[TURN]);
      c.beginPath(); c.roundRect(-n[W], -n[H], n[W] * 2, n[H] * 2, Math.min(n[ROUND], n[W], n[H]));
      c.fillStyle = `rgba(${rgb},${it.kind === LINE ? 1 : .15 + .7 * n[FILL]})`; c.strokeStyle = `rgb(${rgb})`; c.fill(); if (it.kind !== LINE) c.stroke(); c.restore();
    }
  }

  write(dt, calm) {
    const { pen: c, dpr } = this;
    if (this.gl) { c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, ...this.size); }
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    const text = (s, x, y, size, color, alpha, weight = 600, halo = 0) => {
      c.globalAlpha = alpha; c.font = `${weight} ${size}px Gabarito, system-ui, sans-serif`;
      if (halo) { c.strokeStyle = '#03040b'; c.lineWidth = halo; c.strokeText(s, x, y); }
      c.fillStyle = color; c.fillText(s, x, y);
    };
    this.item.forEach((it, i) => {
      if (!it?.text) return;
      const o = i * FLOATS, n = this.now, a = Math.min(1, n[o + ALPHA] * 1.15), y = n[o + Y] - (it.hop || 0);
      if (it.text.over) text(it.text.over, n[o], y - n[o + H] - it.text.size * .78, it.text.size, it.text.color, a);
      if (it.text.in) text(it.text.in, n[o], y + it.text.size * .05, it.text.size, it.text.color, a, 700);
      if (it.text.mid) text(it.text.mid, n[o], y, it.text.size, it.text.color, a, 600, 6);
    });
    for (const [key, x] of this.tags) {
      const to = x.goal, k = 1 - Math.exp(-dt * 12);
      x.alpha += ((to ? to.alpha ?? 1 : 0) - x.alpha) * k;
      if (!to) { if (x.alpha < .01) { this.tags.delete(key); continue; } } else { const at = [x.x, x.y]; spring(at, x.vx, 0, 0, to.x, calm || to.quick ? 400 : this.stiff, dt); spring(at, x.vy, 1, 0, to.y, calm || to.quick ? 400 : this.stiff, dt); [x.x, x.y] = at; x.last = to; }
      const l = x.last;
      if (l) { c.textAlign = l.align || 'center'; text(l.text, x.x, x.y, l.size || 15, l.color || '#a9b4dc', x.alpha, l.weight || 600, l.halo || 0); c.textAlign = 'center'; }
    }
    c.globalAlpha = 1;
  }

  /* Where an item is right now, for tests. */
  at(slot) { const o = slot * FLOATS; return { x: this.now[o], y: this.now[o + 1], w: this.now[o + 2], h: this.now[o + 3], alpha: this.now[o + ALPHA] }; }
}
