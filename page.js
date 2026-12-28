/* Turns content.json into the page. The admin panel edits that file; nothing here needs changing for new text. */
import { ICONS } from './icons.js?v=20';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
/* Only ordinary links are allowed, so a bad address can never run code. */
export const safe = u => { u = String(u ?? '').trim(); return /^(https?:|mailto:|tel:|#|\/(?!\/)|[\w.-]+(\/|$|\.|\?|#))/i.test(u) && !/^(?!https?:|mailto:|tel:)[a-z][\w+.-]*:/i.test(u) ? u : ''; };
/* Pictures may also be a local copy, which the admin preview uses before they are uploaded. */
const pic = u => (/^data:image\/(webp|png|jpeg);base64,[\w+/=]+$/.test(u) ? u : safe(u));
export const icon = name => {
  if (!name) return '';
  const own = ICONS[name];
  if (own) return own[0] === '~' ? `<svg class="ico" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${own.slice(1)}</svg>` : `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${own}</svg>`;
  return /[/.]/.test(name) && pic(name) ? `<img class="ico" src="${esc(pic(name))}" alt="">` : '';
};
const away = u => (/^https?:/i.test(u) ? ' rel="noopener"' : '');
const link = (u, inside, cls = '') => (safe(u) ? `<a${cls ? ` class="${cls}"` : ''} href="${esc(safe(u))}"${away(u)}>${inside}</a>` : inside);
const lines = t => String(t ?? '').split(/\n+/).filter(Boolean);

/* Extra fields can go on any project, text block or the introduction. */
const fields = list => (list?.length ? `<dl class="fields">${list.map(f => `<div><dt>${icon(f.icon)}${esc(f.label)}</dt><dd>${link(f.url, esc(f.value))}</dd></div>`).join('')}</dl>` : '');
const still = p => (p.still ? `<source media="(prefers-reduced-motion: reduce)" srcset="${esc(safe(p.still))}">` : '');

const draw = {
  hero: s => `<section class="hero" data-k="${esc(s.shape || 'field')}"><h1>${esc(s.title)}</h1>${s.text ? `<p class="lead">${esc(s.text)}</p>` : ''}<div class="foot"><p>${esc(s.left)}</p><p>${esc(s.right)}</p></div></section>`,
  about: s => `<section class="about" data-k="${esc(s.shape || 'net')}"><div><p id="big">${esc(s.text)}</p>${fields(s.fields)}</div></section>`,
  projects: s => (s.items || []).filter(p => !p.hidden).map((p, i) => `<section class="proj${p.image ? ' clip' : ''}" data-k="${esc(p.shape || 'dust')}"${i ? '' : ' data-first'}><div><span class="st">${esc(p.status)}</span><h3>${icon(p.icon)}${esc(p.title)}</h3><p>${esc(p.text)}</p>${fields(p.fields)}${safe(p.url) ? link(p.url, esc(p.link || 'Open it'), 'go') : ''}${p.image ? `<${safe(p.url) ? `a href="${esc(safe(p.url))}"` : 'div'} class="screen" tabindex="-1" aria-hidden="true"><picture>${still(p)}<img src="${esc(pic(p.image))}" loading="lazy" alt=""></picture></${safe(p.url) ? 'a' : 'div'}>` : ''}</div></section>`).join(''),
  plan: s => { const items = (s.items || []).filter(p => !p.hidden); return items.length ? `<section class="plan" data-k="plan" style="--n:${items.length}"><div><h2>${esc(s.title)}</h2><p>${esc(s.note)}</p><ol>${items.map(p => `<li data-shape="${esc(p.shape || 'dust')}"><h3><button>${icon(p.icon)}${esc(p.title)}</button></h3><div><div><p>${esc(p.text)}</p><span>${esc(p.tools)}</span></div></div></li>`).join('')}</ol></div></section>` : ''; },
  github: s => `<section class="plain live" data-k="dust" data-live="github" data-count="${+s.count || 4}" hidden><h2>${esc(s.title)}</h2><p class="note"></p><div class="year"></div><div class="rows"></div></section>`,
  leetcode: s => `<section class="plain live" data-k="dust" data-live="leetcode" hidden><h2>${esc(s.title)}</h2><p class="note"></p><div class="year"></div><dl class="fields"></dl></section>`,
  list: s => `<section class="plain" data-k="dust"><h2>${esc(s.title)}</h2>${s.note ? `<p class="note">${esc(s.note)}</p>` : ''}<ul class="pit">${(s.items || []).map(i => `<li>${link(i.url, icon(i.icon) + esc(i.text))}</li>`).join('')}</ul></section>`,
  timeline: s => `<section class="journey" data-k="dust"><h2>${esc(s.title)}</h2><ol>${(s.items || []).map(j => `<li class="${j.highlight ? 'next' : ''}"><b>${esc(j.when)}</b><div><h3>${icon(j.icon)}${link(j.url, esc(j.title))}</h3><p>${esc(j.text)}</p></div></li>`).join('')}</ol></section>`,
  text: s => `<section class="plain" data-k="${esc(s.shape || 'dust')}"><h2>${esc(s.title)}</h2>${lines(s.text).map(t => `<p class="body">${esc(t)}</p>`).join('')}${s.image ? `<img class="wide" src="${esc(pic(s.image))}" loading="lazy" alt="${esc(s.alt)}">` : ''}${fields(s.fields)}${safe(s.url) ? link(s.url, esc(s.link || 'Open it'), 'go') : ''}</section>`,
  contact: (s, c) => `<section class="contact" data-k="shore"><div><h2>${esc(s.title)}</h2>${s.text ? `<p class="body">${esc(s.text)}</p>` : ''}${/^https:\/\//.test(c.live?.formUrl || '') && s.form?.length ? `<form id="write">${s.form.map((f, i) => `<label>${esc(f.label)}${f.kind === 'long' ? `<textarea name="${esc(f.label)}" rows="4"${f.required ? ' required' : ''}></textarea>` : `<input name="${esc(f.kind === 'email' ? 'email' : f.label)}" type="${f.kind === 'email' ? 'email' : 'text'}"${f.required ? ' required' : ''}>`}</label>`).join('')}<button class="go">${esc(s.button || 'Send')}</button><p role="status"></p></form>` : ''}<button id="copy"><span>${esc(c.site.email)}</span><small role="status">Copy</small></button></div>
    <footer>${(c.links || []).filter(l => !l.hidden).map(l => link(l.url, icon(l.icon) + esc(l.label))).join('')}<span>© ${new Date().getFullYear()} ${esc(c.site.name)}</span></footer></section>`
};

export function build(c) {
  const live = c.sections.filter(s => !s.hidden && draw[s.type]);
  document.title = c.site.title;
  document.querySelector('.logo').textContent = c.site.logo;
  const root = document.documentElement.style;
  if (/^#[0-9a-f]{6}$/i.test(c.site.accent || '')) root.setProperty('--accent', c.site.accent);
  if (/^#[0-9a-f]{6}$/i.test(c.site.background || '')) { root.setProperty('--bg', c.site.background); root.background = c.site.background; document.querySelector('meta[name=theme-color]').content = c.site.background; }
  document.querySelector('main').innerHTML = live.map(s => `<div id="${esc(s.id)}" class="part">${draw[s.type](s, c)}</div>`).join('');
  const menu = live.filter(s => s.menu).map(s => [`#${s.id}`, s.menu, s.type === 'contact']), extra = (c.links || []).filter(l => l.menu && !l.hidden).map(l => [safe(l.url), l.label]);
  const at = menu.findIndex(m => m[2]); menu.splice(at < 0 ? menu.length : at, 0, ...extra);
  document.querySelector('#menu').innerHTML = menu.map(([u, t, hi]) => `<a${hi ? ' class="hi"' : ''} href="${esc(u)}">${esc(t)}</a>`).join('');
}

/* ---------- live data ---------- */

const ago = d => { const h = (Date.now() - new Date(d)) / 36e5; return h < 1 ? 'less than an hour ago' : h < 24 ? `${Math.floor(h)} hour${Math.floor(h) === 1 ? '' : 's'} ago` : h < 48 ? 'yesterday' : `${Math.floor(h / 24)} days ago`; };
const grid = (days, word) => days.length ? `<div class="grid" role="img" aria-label="${days.reduce((n, d) => n + d[1], 0)} ${word} in the last year">${'<i class="gap"></i>'.repeat((new Date(days[0][0] + 'T12:00').getDay() + 6) % 7)}${days.map(([d, n]) => `<i class="${n > 6 ? 'c' : n > 2 ? 'b' : n ? 'a' : ''}" title="${d}: ${n}"></i>`).join('')}</div>` : '';

/* GitHub answers directly. LeetCode does not talk to other websites, so a job on GitHub fetches it every few hours into live.json. */
export async function goLive(c, done) {
  const saved = await fetch('live.json', { cache: 'no-cache' }).then(r => (r.ok ? r.json() : {})).catch(() => ({}));
  const g = document.querySelector('[data-live=github]'), l = document.querySelector('[data-live=leetcode]'), who = c.live?.github;
  if (g && who) {
    const all = await fetch(`https://api.github.com/users/${encodeURIComponent(who)}/repos?sort=pushed&per_page=30`).then(r => (r.ok ? r.json() : null)).catch(() => null) || saved.github?.repos || [];
    const mine = all.filter(r => !r.fork && r.name.toLowerCase() !== who.toLowerCase()).slice(0, +g.dataset.count);
    if (mine.length) {
      g.querySelector('.note').textContent = `Last update to ${mine[0].name}: ${ago(mine[0].pushed_at)}.`;
      g.querySelector('.rows').innerHTML = mine.map(r => link(r.html_url, `<b>${esc(r.name)}</b><span>${esc(r.description || '')}</span><em>${esc(r.language || '')}${r.stargazers_count ? `, ${r.stargazers_count} star${r.stargazers_count === 1 ? '' : 's'}` : ''}</em>`)).join('');
      if (saved.github?.user === who && saved.github.days?.filter(d => d[1]).length >= 20) g.querySelector('.year').innerHTML = grid(saved.github.days, 'contributions');
      g.hidden = false;
    }
  }
  const s = saved.leetcode;
  if (l && s && c.live?.leetcode && s.user === c.live.leetcode) {
    l.querySelector('.note').textContent = `${s.solved} solved${s.streak ? `, ${s.streak} days in a row` : ''}. ${s.recent?.[0] ? `Latest: ${s.recent[0].title}.` : ''}`;
    l.querySelector('.year').innerHTML = grid(s.days || [], 'submissions');
    l.querySelector('.fields').innerHTML = [['Easy', s.easy], ['Medium', s.medium], ['Hard', s.hard]].map(([k, v]) => `<div><dt>${k}</dt><dd>${+v || 0}</dd></div>`).join('');
    l.hidden = false;
  }
  document.querySelectorAll('.grid').forEach(e => { e.scrollLeft = 1e5; });
  done();
}

export function contact(c) {
  const copy = document.querySelector('#copy'), form = document.querySelector('#write');
  if (copy) copy.onclick = async () => { const s = copy.querySelector('small'); try { await navigator.clipboard.writeText(c.site.email); s.textContent = 'Copied'; setTimeout(() => { s.textContent = 'Copy'; }, 2000); } catch { location.href = `mailto:${c.site.email}`; } };
  if (form) form.onsubmit = async e => {
    e.preventDefault(); const say = form.querySelector('[role=status]'), b = form.querySelector('button'); b.disabled = true; say.textContent = 'Sending...';
    try { const r = await fetch(c.live.formUrl, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } }); if (!r.ok) throw 0; form.reset(); say.textContent = 'Sent. Thank you, I will reply by email.'; }
    catch { say.textContent = `That did not send. Please email ${c.site.email} instead.`; }
    b.disabled = false;
  };
}
/* Counts visits with a picture instead of a script, so no outside code ever runs here. */
export function count(c) { const code = c.live?.goatcounter; if (/^[a-z0-9-]+$/i.test(code || '') && location.hostname.endsWith('github.io')) new Image().src = `https://${code}.goatcounter.com/count?p=${encodeURIComponent(location.pathname)}&rnd=${Math.random()}`; }

export async function content() {
  if (new URLSearchParams(location.search).has('preview') && window.parent !== window) { try { return JSON.parse(localStorage.draft); } catch {} }
  const r = await fetch('content.json', { cache: 'no-cache' }); if (!r.ok) throw Error('content'); return r.json();
}
