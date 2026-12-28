{
const D = window.DATA, $ = s => document.querySelector(s), root = document.documentElement;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* content */
const day = D.leetcodeStart ? Math.floor((Date.now() - new Date(D.leetcodeStart + 'T00:00')) / 864e5) + 1 : 0; if (day > 0) D.projects.find(p => p.shape === 'year').status = `Day ${Math.min(day, 365)} of 365`;
const cards = D.projects.map(p => `<section class="proj" data-k="${esc(p.shape)}"><div><span class="st">${esc(p.status)}</span><h3>${esc(p.title)}</h3><p>${esc(p.text)}</p>${p.url ? `<a class="go" href="${esc(p.url)}">${esc(p.link || 'Open it')}</a>` : ''}</div></section>`);
cards.splice(-1, 0, `<section class="plan" id="plan" data-k="plan" style="--n:${D.plan.length}"><div><h2>Building next</h2><p>${esc(D.planNote)}</p><ol>${D.plan.map(p => `<li><h3><button>${esc(p.title)}</button></h3><div><div><p>${esc(p.text)}</p><span>${esc(p.tools)}</span></div></div></li>`).join('')}</ol></div></section>`);
$('#work').innerHTML = cards.join('');
$('#pit').innerHTML = D.skills.map(s => `<li>${esc(s)}</li>`).join('');
$('#years').innerHTML = D.journey.map(j => `<li class="${j.year === 'Next' ? 'next' : ''}"><b>${esc(j.year)}</b><div><h3>${esc(j.title)}</h3><p>${esc(j.text)}</p></div></li>`).join('');
$('#yr').textContent = new Date().getFullYear(); $('#mail').textContent = D.email;
document.querySelectorAll('[data-link]').forEach(a => a.href = a.dataset.link === 'github' ? `https://github.com/${D.github}` : D[a.dataset.link]);
$('#copy').onclick = async () => {
  try { await navigator.clipboard.writeText(D.email); $('#copied').textContent = 'Copied'; setTimeout(() => $('#copied').textContent = 'Copy', 2000); }
  catch { location.href = `mailto:${D.email}`; }
};
fetch(`https://api.github.com/users/${D.github}/repos?sort=pushed&per_page=20`).then(r => r.ok ? r.json() : []).then(l => {
  l = l.filter(r => !r.fork && r.name !== D.github && r.name !== `${D.github}.github.io`).slice(0, 5);
  if (!l.length) return;
  $('#repoList').innerHTML = l.map(r => `<a href="${esc(r.html_url)}"><b>${esc(r.name)}</b><span>${esc(r.description || r.language)}</span></a>`).join('');
  $('#repos').hidden = false; ScrollTrigger.refresh();
}).catch(() => {});

/* menu */
const mb = $('#menuBtn'), menu = $('#menu');
const setMenu = on => { menu.classList.toggle('on', on); mb.setAttribute('aria-expanded', on); mb.textContent = on ? 'Close' : 'Menu'; };
mb.onclick = () => setMenu(!menu.classList.contains('on'));
addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

/* scroll */
gsap.registerPlugin(ScrollTrigger);
let lenis = null;
if (!calm) { lenis = new Lenis({ lerp: .075, wheelMultiplier: .9 }); lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
const glide = t => lenis ? lenis.scrollTo(t, { duration: 2.2, easing: x => x < .5 ? 8 * x ** 4 : 1 - (-2 * x + 2) ** 4 / 2 }) : scrollTo(0, typeof t === 'number' ? t : t.offsetTop);
document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const t = $(a.getAttribute('href')); if (!t) return;
  setMenu(false); if (lenis) { e.preventDefault(); glide(t); history.replaceState(null, '', a.getAttribute('href')); }
}));
let last = 0; addEventListener('scroll', () => { const y = scrollY; if (Math.abs(y - last) > 6) { $('#bar').classList.toggle('up', y > last && y > 200 && !menu.classList.contains('on')); last = y; } }, { passive: true });

/* the planner: scroll walks the list, and the particles build whichever project is open */
const plan = $('#plan'), items = [...plan.querySelectorAll('li')];
const span = () => { const y = plan.getBoundingClientRect().top + scrollY; return { y, step: (plan.offsetHeight - innerHeight) / (items.length - 1) }; };
let open = -1; const pick = () => { const { y, step } = span(), i = clamp(Math.round((scrollY - y) / step), 0, items.length - 1); if (i === open) return; open = i; items.forEach((l, j) => { l.classList.toggle('on', j === i); l.querySelector('button').setAttribute('aria-expanded', j === i); }); };
items.forEach((l, i) => l.querySelector('button').onclick = () => { const { y, step } = span(); glide(y + i * step); });
addEventListener('scroll', pick, { passive: true }); addEventListener('resize', pick); pick();

/* one loop: anything on screen gets a frame */
const live = [];
const run = (el, fn) => { const o = { fn, on: false }; new IntersectionObserver(e => o.on = e.at(-1).isIntersecting).observe(el); live.push(o); };
gsap.ticker.add(t => { for (const o of live) if (o.on) o.fn(t); });

/* the particle world */
const phone = matchMedia('(max-width:820px)').matches;
try {
  const N = phone ? 45000 : 140000, fx = new FX($('#fx'), N, { dpr: phone ? 1.6 : 1.5 }); if (phone) { fx.hd = 2.4; fx.hq = 80; } window.fx = fx;
  $('#count').textContent = N.toLocaleString('en-IN'); if (calm) fx.trail = 0;
  const place = {
    name: (w, a) => ({ o: [0, 0, 0], r: [0, 0, 0], sc: a * 1.6, d: .95 }),
    net: (w, a) => ({ o: w ? [a * .7, .05, -.3] : [0, .1, -.9], r: [.15, -.5, 0], sc: w ? 1.15 : .9, d: w ? .6 : .5, y: .16 }),
    crates: (w, a) => ({ o: w ? [a * .78, -.05, 0] : [0, .62, -.3], r: [.42, .62, 0], sc: w ? 1.02 : Math.min(.72, a * 1.25), d: 1, y: .12 }),
    tree: (w, a) => ({ o: w ? [a * .92, .06, -.1] : [0, .62, -.3], r: [.16, .3, 0], sc: w ? 1.08 : Math.min(.8, a * 1.35), d: 1, y: .2 }),
    land: (w, a) => ({ o: w ? [a * .98, -.1, 0] : [0, .62, -.2], r: [.55, .55, 0], sc: w ? .84 : Math.min(.68, a * 1.1), d: 1, y: .08 }),
    door: (w, a) => ({ o: w ? [a * .74, 0, .1] : [0, .78, -.4], r: [.1, -.42, 0], sc: w ? 1.12 : .6, d: 1.05, y: .05 }),
    dust: (w, a) => ({ o: [0, 0, 0], r: [.1, .4, 0], sc: Math.max(1, a * .75), d: .42, y: .03 }),
    hole: (w, a) => ({ o: [0, 0, 0], r: [.1, .4, 0], sc: Math.max(1, a * .75), d: .3 })
  };
  const side = (sc, r, x = .9, d = 1, y = .22) => (w, a) => ({ o: w ? [a * (x - .16), 0, -.1] : [0, .9, -.3], r, sc: w ? sc : Math.min(.6, a * 1.02) * sc, d, y });
  Object.assign(place, { year: side(1.02, [.3, .2, -.12], .9), chart: side(.88, [.22, -.42, 0], .87), digit: side(.86, [.12, -.88, 0], .88, 1, .1), pages: side(.98, [.12, -.62, 0], .88), code: side(.86, [.1, -.35, 0], .87), hand: side(1.02, [0, -.25, .04]), globe: side(1.02, [.3, 0, -.2], .9, 1, .5), voice: side(1.12, [.5, 0, -.14], .9, 1, .5) });
  let stops = [];
  const measure = () => {
    fx.size(); const vh = innerHeight, list = [...document.querySelectorAll('[data-k]')];
    stops = list.flatMap(e => { if (e === plan) { const { y, step } = span(); return D.plan.map((p, i) => ({ k: p.shape, a: y + (i - (i ? .2 : 0)) * step, b: y + (i + .2) * step })); } const r = e.getBoundingClientRect(), y = r.top + scrollY; return { k: e.dataset.k, a: y, b: Math.max(y, y + r.height - vh) }; });
    stops.forEach((s, i) => { if (s.k === 'dust') s.b = stops[i + 1].a - vh * .4; if (s.k === 'hole') s.a += vh * .75; });
  };
  new ResizeObserver(measure).observe(document.body); addEventListener('resize', measure); measure();
  addEventListener('pointermove', e => { fx.over = 1; fx.M = [e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2]; });
  addEventListener('pointerdown', e => { fx.over = 1; fx.M = fx.m = [e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2]; });
  for (const n of ['pointercancel', 'blur']) addEventListener(n, () => fx.over = 0); addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') fx.over = 0; }); root.addEventListener('pointerleave', () => fx.over = 0);

  const boom = (x, y) => { if (!calm) { fx.sk = [x, y, 0]; } }; let vy = 0, oy = scrollY, last = performance.now();
  addEventListener('click', e => { if (!e.target.closest('a,button,li')) boom(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); });
  const intro = { v: calm ? 3 : 0 }; let began = calm, sy = scrollY, px = 0, py = 0, slow = 0, tp = 0;
  const scene = (k, t) => { const w = fx.asp > .95, s = place[k](w, fx.asp); s.k = k === 'hole' ? 'dust' : k; s.r = [s.r[0] - py * .1, s.r[1] + Math.sin(t * .22) * (s.y || 0) + px * .16, s.r[2]]; return s; };
  gsap.ticker.add(time => {
    if (document.hidden || !fx.T) return; root.classList.add('gl'); const t = calm ? 4 : time;
    if (fx.ready && !began) { began = true; for (const s of stops) fx.ask(s.k); gsap.to(intro, { v: 3, duration: 5.2, ease: 'sine.inOut', delay: .1, onComplete: () => { if (scrollY < innerHeight * .4) boom(0, 0); } }); }
    if (!calm) { const dt = time - tp; tp = time; slow = dt > .026 && dt < .3 ? slow + 1 : Math.max(0, slow - .5); if (slow > 45 && fx.n > 26000) { fx.n = fx.n * .82 | 0; slow = 0; } }
    sy = scrollY; const now = performance.now(), dt = Math.min(20, (now - last) * .06); last = now; fx.dt = dt; if (fx.sk[2] < 9) fx.sk[2] += Math.min(3, dt) / 60; vy += (Math.abs(sy - oy) / innerHeight / Math.max(.4, dt) - vy) * (1 - Math.pow(.88, dt)); oy = sy; fx.warp = calm ? 0 : Math.min(.008, vy * .16);
    const [mx, my] = fx.M[0] > 8 || phone ? [0, 0] : fx.M; px += (mx - px) * (1 - Math.pow(.97, dt)); py += (my - py) * (1 - Math.pow(.97, dt));
    const w = fx.asp > .95, near = (k, f = 1) => { const s = stops.find(s => s.k === k); return s ? gsap.utils.clamp(0, 1, 1 - Math.max(s.a - sy, sy - s.b) / (innerHeight * f)) : 0; }, top = near('name', .6), dr = near('door', .7), ho = near('hole', .9);
    fx.refl = top * gsap.utils.clamp(0, 1, intro.v - 1.6); fx.floor = w ? .335 : .345; fx.ray = Math.max(top * .5, dr * .5, ho * .08);
    fx.light = ho > .3 ? [w ? .73 : .5, w ? .5 : .68] : dr > .1 ? [w ? .73 : .5, w ? .52 : .74] : [.5 + px * .16, .5 + py * .1];
    fx.hole = ho * ho * (3 - 2 * ho); fx.hs = { ctr: [(w ? fx.asp * .46 : 0) + px * .03, (w ? .02 : .4) + (1 - fx.hole) * -.5], zoom: (w ? 1.12 : Math.min(1, fx.asp * 1.75)) * (.45 + .55 * fx.hole), roll: w ? .2 : .26, inc: .15 + py * .05 };
    if (intro.v < 3 && sy < innerHeight * .5) { const L = ['dust', 'n0', 'n1', 'name'], i = Math.min(2, intro.v | 0), at = k => { const s = scene(k === 'dust' ? 'dust' : 'name', t); s.k = k; if (k === 'n0') s.d = .6; return s; }; return fx.draw(at(L[i]), at(L[i + 1]), intro.v - i, t); }
    if (!fx.ready) return fx.draw(scene('dust', t), scene('dust', t), 0, t);
    let i = 0; while (i < stops.length - 1 && sy >= stops[i + 1].a) i++;
    const A = stops[i], B = stops[Math.min(i + 1, stops.length - 1)], m = B === A ? 0 : gsap.utils.clamp(0, 1, (sy - A.b) / Math.max(1, B.a - A.b));
    const a = scene(A.k, t), b = scene(B.k, t); if (A.k !== 'name' && A.b > A.a) { const q = gsap.utils.clamp(0, 1, (sy - A.a) / (A.b - A.a)); a.r[1] += (q - .0) * .5; b.r[1] += 0; }
    fx.draw(a, b, m, t, A.k === 'name' ? Math.sin(m * Math.PI) * .34 : 0);
  });
} catch (e) { console.warn(e); $('#fx').remove(); }

/* skills you can throw */
if (!calm && window.Matter) {
  const { Engine, Bodies, Body, Composite, Constraint } = Matter, pit = $('#pit'), els = [...pit.children];
  let eng, bs = [], w = 0, drag = null, dropped = false;
  const build = () => {
    root.classList.add('phys'); w = pit.clientWidth; const h = pit.clientHeight;
    eng = Engine.create({ gravity: { y: .8 } }); const o = { isStatic: true, friction: .6 };
    Composite.add(eng.world, [Bodies.rectangle(w / 2, h + 50, w * 3, 100, o), Bodies.rectangle(-50, 0, 100, h * 8, o), Bodies.rectangle(w + 50, 0, 100, h * 8, o)]);
    bs = els.map((el, i) => { const a = el.offsetWidth, b = el.offsetHeight, X = a / 2 + 10 + ((i * .618) % 1) * Math.max(0, w - a - 20); const y = Bodies.rectangle(X, -80 - i * b * 1.25, a, b, { chamfer: { radius: b / 2 - 1 }, restitution: .16, friction: .3, frictionAir: .014, density: .0012, angle: Math.sin(i * 9) * .35 }); Object.assign(y, { a, b }); return y; });
    Composite.add(eng.world, bs); place(); 
  };
  const place = () => bs.forEach((b, i) => els[i].style.transform = `translate(${b.position.x - b.a / 2}px,${b.position.y - b.b / 2}px) rotate(${b.angle}rad)`);
  document.fonts.ready.then(() => {
    build(); ScrollTrigger.refresh();
    new IntersectionObserver(e => { if (e.at(-1).isIntersecting) dropped = true; }, { threshold: .3 }).observe(pit);
    new ResizeObserver(() => { if (Math.abs(pit.clientWidth - w) > 2) build(); }).observe(pit);
    run(pit, () => { if (!dropped) return; Engine.update(eng, 1000 / 60); for (const b of bs) if (b.position.y > pit.clientHeight + 200) Body.setPosition(b, { x: w / 2, y: -100 }); place(); });
  });
  const pt = e => { const r = pit.getBoundingClientRect(); return { x: clamp(e.clientX - r.left, 0, r.width), y: clamp(e.clientY - r.top, 0, r.height) }; };
  els.forEach((el, i) => {
    el.addEventListener('pointerdown', e => { const b = bs[i], p = pt(e); el.setPointerCapture(e.pointerId); const dx = p.x - b.position.x, dy = p.y - b.position.y, c = Math.cos(-b.angle), s = Math.sin(-b.angle); drag = Constraint.create({ pointA: p, bodyB: b, pointB: { x: dx, y: dy }, stiffness: .12, damping: .1, length: 0 }); Composite.add(eng.world, drag); });
    el.addEventListener('pointermove', e => { if (drag) drag.pointA = pt(e); });
    for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, () => { if (drag) Composite.remove(eng.world, drag); drag = null; });
  });
}

/* type */
if (!calm) {
  const split = (el, by) => { const w = el.textContent; el.setAttribute('aria-label', w); el.innerHTML = w.split(' ').map(x => `<span class="ln" aria-hidden="true">${by === 'c' ? [...x].map(c => `<i>${esc(c)}</i>`).join('') : `<i>${esc(x)}</i>`}</span>`).join(' '); return el.querySelectorAll('i'); };
  gsap.utils.toArray('h2,.proj h3').forEach(h => { h.setAttribute('role', 'heading'); h.setAttribute('aria-level', h.tagName[1]); gsap.from(split(h, 'c'), { yPercent: 112, duration: 1.5, ease: 'expo.out', stagger: .014, scrollTrigger: { trigger: h, start: 'top 88%', toggleActions: 'play none none reverse' } }); });
  const big = $('#big'); big.innerHTML = big.textContent.split(' ').map(w => `<span>${esc(w)}</span>`).join(' ');
  gsap.fromTo('#big span', { opacity: .13 }, { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: '.about', start: 'top 45%', end: 'bottom 130%', scrub: .4 } });
  gsap.utils.toArray('.proj').forEach(p => { const d = p.firstElementChild; gsap.from(d.querySelectorAll('.st,p,.go'), { opacity: 0, y: 26, duration: 1.4, ease: 'expo.out', stagger: .1, scrollTrigger: { trigger: p, start: 'top 40%', toggleActions: 'play none none reverse' } }); gsap.to(d, { opacity: 0, y: -60, ease: 'none', scrollTrigger: { trigger: p, start: 'bottom 105%', end: 'bottom 55%', scrub: true } }); });
  gsap.to('.foot', { opacity: 0, y: -60, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: '45% top', scrub: true } });
  gsap.utils.toArray('.journey li').forEach(l => gsap.from(l.querySelector('b'), { xPercent: 30, ease: 'none', scrollTrigger: { trigger: l, start: 'top bottom', end: 'top 45%', scrub: .5 } }));
}
}
