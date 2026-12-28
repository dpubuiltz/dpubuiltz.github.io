{
const D = window.DATA, $ = s => document.querySelector(s), root = document.documentElement;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* content */
const day = D.leetcodeStart ? Math.floor((Date.now() - new Date(D.leetcodeStart + 'T00:00')) / 864e5) + 1 : 0; if (day > 0) D.projects.find(p => p.shape === 'year').status = `Day ${Math.min(day, 365)} of 365`;
const cards = D.projects.map(p => `<section class="proj${p.clip ? ' clip' : ''}" data-k="${esc(p.shape)}"><div><span class="st">${esc(p.status)}</span><h3>${esc(p.title)}</h3><p>${esc(p.text)}</p>${p.url ? `<a class="go" href="${esc(p.url)}">${esc(p.link || 'Open it')}</a>` : ''}${p.clip ? `<a class="screen" href="${esc(p.url)}" tabindex="-1" aria-hidden="true"><picture><source media="(prefers-reduced-motion: reduce)" srcset="${esc(p.clip)}-still.webp"><img src="${esc(p.clip)}.webp" width="1500" height="810" loading="lazy" alt=""></picture></a>` : ''}</div></section>`);
cards.push(`<section class="plan" id="plan" data-k="plan" style="--n:${D.plan.length}"><div><h2>Building next</h2><p>${esc(D.planNote)}</p><ol>${D.plan.map(p => `<li><h3><button>${esc(p.title)}</button></h3><div><div><p>${esc(p.text)}</p><span>${esc(p.tools)}</span></div></div></li>`).join('')}</ol></div></section>`);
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
  const N = phone ? 40000 : 110000, fx = new FX($('#fx'), N, { dpr: phone ? 1.6 : 1.5 }); window.fx = fx;
  if (calm) fx.trail = 0;
  const place = {
    field: (w, a) => ({ o: [0, w ? -.74 : -.4, 0], r: [.27, 0, 0], sc: 1, d: .8, sp: 1 }),
    shore: (w, a) => ({ o: [0, w ? -.9 : .55, 0], r: [.12, 0, 0], sc: 1, d: .5, sp: 1 }), // the same lines, clear of the contact text
    net: (w, a) => ({ o: w ? [a * .98, 0, -.3] : [0, -.3, -.9], r: [.15, -.5, 0], sc: w ? .86 : .78, d: w ? .6 : .4, y: .16 }),
    tree: (w, a) => ({ o: w ? [a * .92, .06, -.1] : [0, .84, -.3], r: [.16, .3, 0], sc: w ? .86 : Math.min(.6, a * 1.02), d: 1, y: .2 }),
    land: (w, a) => ({ o: w ? [a * .98, -.1, 0] : [0, .62, -.2], r: [.55, .55, 0], sc: w ? .72 : Math.min(.62, a * 1.1), d: 1, y: .08 }),
    dust: (w, a) => ({ o: [0, 0, 0], r: [.1, .4, 0], sc: Math.max(1, a * .75), d: .2, y: .03 })
  };
  const side = (sc, r, x = .9, d = 1, y = .22) => (w, a) => ({ o: w ? [a * (x - .16), 0, -.1] : [0, .9, -.3], r, sc: w ? sc * .84 : Math.min(.6, a * 1.02) * sc, d, y });
  Object.assign(place, { year: side(1.02, [.3, .2, -.12], .9), chart: side(.88, [.22, -.42, 0], .87), digit: side(.86, [.12, -.88, 0], .88, 1, .1), cards: side(.95, [.06, -.38, 0], .88), pages: side(.98, [.12, -.62, 0], .88), code: side(.86, [.1, -.35, 0], .87), hand: side(1.02, [0, -.25, .04]), globe: side(1.02, [.3, 0, -.2], .9, 1, .5), voice: side(1.12, [.5, 0, -.14], .9, 1, .5) });
  let stops = [];
  const measure = () => {
    fx.size(); const vh = innerHeight, list = [...document.querySelectorAll('[data-k]')];
    stops = list.flatMap(e => { if (e === plan) { const { y, step } = span(); return D.plan.map((p, i) => ({ k: p.shape, a: y + (i - (i ? .2 : 0)) * step, b: y + (i + .2) * step })); } const r = e.getBoundingClientRect(), y = r.top + scrollY; return { k: e.dataset.k, a: y, b: Math.max(y, y + r.height - vh) }; });
    const [quiet, end] = stops.slice(-2); quiet.b = end.a - vh; end.b = 1e9;
  };
  new ResizeObserver(measure).observe(document.body); addEventListener('resize', measure); measure();
  addEventListener('pointermove', e => { fx.over = 1; fx.M = [e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2]; });
  addEventListener('pointerdown', e => { fx.over = 1; fx.M = fx.m = [e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2]; });
  for (const n of ['pointercancel', 'blur']) addEventListener(n, () => fx.over = 0); addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') fx.over = 0; }); root.addEventListener('pointerleave', () => fx.over = 0);

  let last = performance.now();
  const intro = { v: calm ? 1 : 0 }; let began = calm, sy = scrollY, px = 0, py = 0, slow = 0, tp = 0;
  const scene = (k, t) => { const w = fx.asp > .95, s = place[k](w, fx.asp); s.k = k === 'shore' ? 'field' : k; s.r = [s.r[0] - py * .1, s.r[1] + Math.sin(t * .22) * (s.y || 0) + px * .16, s.r[2]]; return s; };
  gsap.ticker.add(time => {
    if (document.hidden || !fx.T) return; root.classList.add('gl'); const t = calm ? 4 : time;
    if (fx.ready && !began) { began = true; for (const s of stops) fx.ask(s.k === 'shore' ? 'field' : s.k); gsap.to(intro, { v: 1, duration: 2.6, ease: 'sine.inOut' }); }
    if (!calm) { const dt = time - tp; tp = time; slow = dt > .026 && dt < .3 ? slow + 1 : Math.max(0, slow - .5); if (slow > 45 && fx.n > 26000) { fx.n = fx.n * .82 | 0; slow = 0; } }
    sy = scrollY; const now = performance.now(), dt = Math.min(20, (now - last) * .06); last = now; fx.dt = dt;
    const [mx, my] = fx.M[0] > 8 || phone ? [0, 0] : fx.M; px += (mx - px) * (1 - Math.pow(.97, dt)); py += (my - py) * (1 - Math.pow(.97, dt));
    if (intro.v < 1 && sy < innerHeight * .5) return fx.draw(scene('dust', t), scene('field', t), intro.v, t);
    let i = 0; while (i < stops.length - 1 && sy >= stops[i + 1].a) i++;
    const A = stops[i], B = stops[Math.min(i + 1, stops.length - 1)], m = B === A ? 0 : gsap.utils.clamp(0, 1, (sy - A.b) / Math.max(1, B.a - A.b));
    const a = scene(A.k, t), b = scene(B.k, t); if (A.k !== 'field' && A.b > A.a) { const q = gsap.utils.clamp(0, 1, (sy - A.a) / (A.b - A.a)); a.r[1] += (q - .0) * .5; b.r[1] += 0; }
    fx.draw(a, b, m, t);
  });
} catch (e) { console.warn(e); $('#fx').remove(); }

/* type */
if (!calm) {
  const split = (el, by) => { const w = el.textContent; el.setAttribute('aria-label', w); el.innerHTML = w.split(' ').map(x => `<span class="ln" aria-hidden="true">${by === 'c' ? [...x].map(c => `<i>${esc(c)}</i>`).join('') : `<i>${esc(x)}</i>`}</span>`).join(' '); return el.querySelectorAll('i'); };
  gsap.utils.toArray('h2,.proj h3').forEach(h => { h.setAttribute('role', 'heading'); h.setAttribute('aria-level', h.tagName[1]); gsap.from(split(h, 'w'), { yPercent: 105, duration: 1.2, ease: 'expo.out', stagger: .07, scrollTrigger: { trigger: h, start: 'top 88%', toggleActions: 'play none none reverse' } }); });
  const big = $('#big'); big.innerHTML = big.textContent.split(' ').map(w => `<span>${esc(w)}</span>`).join(' ');
  gsap.fromTo('#big span', { opacity: .13 }, { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: '.about', start: 'top 45%', end: 'bottom 130%', scrub: .4 } });
  gsap.utils.toArray('.proj').forEach(p => { const d = p.firstElementChild; gsap.from(d.querySelectorAll('.st,p,.go'), { opacity: 0, y: 26, duration: 1.4, ease: 'expo.out', stagger: .1, scrollTrigger: { trigger: p, start: 'top 40%', toggleActions: 'play none none reverse' } }); gsap.to(d, { opacity: 0, y: -60, ease: 'none', scrollTrigger: { trigger: p, start: 'bottom 105%', end: 'bottom 55%', scrub: true } }); });
  gsap.to('.foot', { opacity: 0, y: -60, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: '45% top', scrub: true } });
}
}
