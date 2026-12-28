/* The admin panel. It edits content.json in the browser and saves it to GitHub with the owner's own key.
   Without a key that is allowed to write to this one repository, nothing here can change the site. */
import { ICONS } from '../icons.js?v=20';
import { icon, safe } from '../page.js?v=20';

const REPO = 'dpubuiltz/dpubuiltz.github.io', API = `https://api.github.com/repos/${REPO}`, FILE = 'content.json';
const $ = s => document.querySelector(s);
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) k in e && k !== 'list' ? e[k] = v : e.setAttribute(k, v); e.append(...kids.flat().filter(k => k != null && k !== false)); return e; };
const svg = name => { const s = el('span', { className: 'dim' }); s.innerHTML = icon(name); return s.firstChild ? s.firstChild : ''; };
const copy = x => JSON.parse(JSON.stringify(x));

/* ---------- what can be edited ---------- */

const SHAPES = { dust: 'Quiet dust', field: 'Rolling lines', net: 'Neural network', tree: 'Search tree', year: 'Coil of 365 beads', land: 'Landscape', cards: 'Flash cards', chart: 'Bar chart', digit: 'Digit reader', pages: 'Pages', code: 'Code brackets', hand: 'Hand', globe: 'Globe', voice: 'Voice wave' };
const t = (key, label, hint) => ({ key, label, kind: 'text', hint }), long = (key, label, hint) => ({ key, label, kind: 'long', hint }), link = (key = 'url', label = 'Link') => ({ key, label, kind: 'link', hint: 'A web address, or a page on your site like visualiser/' });
const ico = { key: 'icon', label: 'Icon', kind: 'icon' }, shape = { key: 'shape', label: 'Moving shape behind it', kind: 'choice', from: SHAPES }, on = (key, label) => ({ key, label, kind: 'check' }), many = (key, label, one, of, blank) => ({ key, label, kind: 'list', one, of, blank });
const extra = many('fields', 'Extra fields', 'field', [ico, t('label', 'Name'), t('value', 'Value'), link()], { label: 'New field', value: '' });
const titled = [t('title', 'Title')], inMenu = t('menu', 'Name in the menu', 'Leave empty to keep it out of the menu');

const TYPES = {
  hero: { name: 'Opening', icon: 'sparkles', only: true, of: [t('title', 'Big title'), long('text', 'Line under the title'), t('left', 'Bottom left'), t('right', 'Bottom right'), shape] },
  about: { name: 'Introduction', icon: 'user', only: true, of: [long('text', 'Text'), extra, shape] },
  projects: { name: 'Projects', icon: 'rocket', blank: { items: [] }, of: [many('items', 'Projects', 'project', [t('title', 'Title'), t('status', 'Status', 'Such as Live, Built or Ongoing'), long('text', 'Description'), ico, link(), t('link', 'Button text'), { key: 'image', label: 'Picture', kind: 'image', hint: 'Replaces the moving shape' }, shape, extra], { title: 'New project', status: 'In progress', text: '', shape: 'dust' })] },
  plan: { name: 'Planner', icon: 'target', only: true, blank: { title: 'Building next', items: [] }, of: [...titled, long('note', 'Line under the title'), many('items', 'Plans', 'plan', [t('title', 'Title'), long('text', 'Description'), t('tools', 'Tools'), ico, shape], { title: 'New plan', text: '', tools: '', shape: 'dust' })] },
  github: { name: 'Live from GitHub', icon: 'github', only: true, blank: { title: 'Fresh from GitHub', count: 4 }, of: [...titled, { key: 'count', label: 'How many projects', kind: 'number' }] },
  leetcode: { name: 'Live from LeetCode', icon: 'leetcode', only: true, blank: { title: 'My LeetCode year' }, of: titled, note: 'Shows once your LeetCode username is set under Live data.' },
  list: { name: 'List with icons', icon: 'layers', blank: { title: 'New list', items: [] }, of: [...titled, long('note', 'Line under the title'), many('items', 'Entries', 'entry', [t('text', 'Text'), ico, link()], { text: 'New entry' })] },
  timeline: { name: 'Timeline', icon: 'calendar', blank: { title: 'New timeline', items: [] }, of: [...titled, many('items', 'Moments', 'moment', [t('when', 'When'), t('title', 'Title'), long('text', 'Text'), ico, link(), on('highlight', 'Highlight this one')], { when: '2027', title: 'New moment', text: '' })] },
  text: { name: 'Text and picture', icon: 'file-text', blank: { title: 'New section', text: '' }, of: [...titled, long('text', 'Text', 'Start a new line for a new paragraph'), { key: 'image', label: 'Picture', kind: 'image' }, t('alt', 'What the picture shows', 'Read aloud to people who cannot see it'), link(), t('link', 'Button text'), extra, shape] },
  contact: { name: 'Contact', icon: 'send', only: true, of: [...titled, long('text', 'Text'), many('form', 'Contact form fields', 'field', [t('label', 'Name'), { key: 'kind', label: 'Kind', kind: 'choice', from: { text: 'One line', email: 'Email address', long: 'Long text' } }, on('required', 'Must be filled in')], { label: 'New field', kind: 'text' }), t('button', 'Button text')], note: 'The form appears once a form address is set under Live data.' }
};
const PAGES = {
  site: { name: 'Look and details', icon: 'palette', at: d => d.site, of: [t('name', 'Your name'), { key: 'email', label: 'Email', kind: 'email' }, t('logo', 'Name in the top corner'), t('title', 'Browser tab title'), long('description', 'Description for search engines'), { key: 'accent', label: 'Highlight colour', kind: 'color' }, { key: 'background', label: 'Background', kind: 'choice', from: { '#0c0d10': 'Charcoal', '#000000': 'Black', '#0b1020': 'Midnight', '#10130f': 'Forest', '#14100f': 'Coffee' } }, on('particles', 'Moving shapes in the background')] },
  links: { name: 'Links', icon: 'link', at: d => d, of: [many('links', 'Links at the bottom of the page', 'link', [t('label', 'Name'), link(), ico, on('menu', 'Also show it in the menu')], { label: 'New link', url: 'https://', icon: 'globe' })] },
  live: { name: 'Live data', icon: 'zap', at: d => d.live, of: [t('github', 'GitHub username'), t('leetcode', 'LeetCode username', 'Shows your solved problems and your year. Updated every six hours'), { key: 'leetcodeStart', label: 'First day of your 365 days', kind: 'date' }, t('formUrl', 'Contact form address', 'Make a free form at formspree.io and paste its address, like https://formspree.io/f/abcd'), t('goatcounter', 'Visitor counter code', 'Make a free counter at goatcounter.com and type the code you chose')] },
  resume: { name: 'Résumé', icon: 'graduation-cap', at: d => d.resume, page: 'resume.html', of: [t('line', 'Line under your name'), many('parts', 'Parts', 'part', [t('title', 'Title'), long('text', 'Text', 'One paragraph on each line'), many('items', 'Entries', 'entry', [t('title', 'Title'), t('when', 'When'), long('text', 'Text'), long('points', 'Bullet points', 'One on each line')], { title: 'New entry', when: '', text: '', points: '' })], { title: 'New part', text: '', items: [] })] }
};

/* ---------- state ---------- */

let data, base, sha = null, key = '', at = 'section:0', past = [], images = {}, busy = false;
const opened = new Set();
try { key = sessionStorage.siteKey || localStorage.siteKey || ''; } catch {}
const tidy = x => JSON.stringify(x, (k, v) => (k === '_k' || v === false && k !== 'particles' ? undefined : v));   // _k only helps the panel keep its place
const dirty = () => tidy(data) !== tidy(base);
const say = (text, bad) => { $('#state').textContent = text; $('#state').className = bad ? 'bad' : ''; };

function remember() { past.push(JSON.stringify(data)); if (past.length > 80) past.shift(); }
let typing = 0;
function changed(redraw) { sync(); if (redraw) draw(); }
function edit(fn, redraw = true) { remember(); fn(); changed(redraw); }
/* A burst of typing counts as one step for Undo. */
function type(fn) { if (Date.now() - typing > 900) remember(); typing = Date.now(); fn(); changed(false); }

let later;
function sync() {
  try { localStorage.draft = JSON.stringify(shown()); if (dirty()) localStorage.unpublished = JSON.stringify(data); else delete localStorage.unpublished; } catch {}
  $('#undo').disabled = !past.length; $('#publish').disabled = !dirty() || busy;
  if (!busy) say(dirty() ? 'Changes not published yet' : 'Everything is published');
  clearTimeout(later); later = setTimeout(refresh, 700);
}
/* New pictures live only in this browser until you publish, so the preview shows a local copy. */
function shown() { return JSON.parse(JSON.stringify(data, (k, v) => (typeof v === 'string' && images[v]?.small) || v)); }
function refresh() { const f = $('iframe'), page = at.startsWith('page:') && PAGES[at.slice(5)].page || ''; f.src = `../${page}?preview&t=${Date.now()}`; }

/* ---------- drawing the form ---------- */

let count = 0;
const nameOf = x => x.title || x.label || x.text || x.when || 'Untitled';
function field(f, o) {
  const id = 'f' + count++, value = o[f.key], wrap = (...x) => el('div', { className: 'f' }, el('label', { htmlFor: id, textContent: f.label }), ...x, f.hint && el('small', { textContent: f.hint }));
  const set = v => { if (v === '' || v === undefined) { if (f.key in o) o[f.key] = ''; else o[f.key] = v; } else o[f.key] = v; };
  if (f.kind === 'check') { const b = el('input', { id, type: 'checkbox', checked: f.key === 'particles' ? value !== false : !!value }); b.onchange = () => edit(() => { o[f.key] = b.checked; }, false); return el('div', { className: 'check' }, b, el('label', { htmlFor: id, textContent: f.label })); }
  if (f.kind === 'list') return rows(f, o);
  if (f.kind === 'icon') return el('div', { className: 'f' }, el('span', { className: 'name', textContent: f.label }), el('div', { className: 'pick' }, el('button', { type: 'button', onclick: () => choose(v => edit(() => set(v))) }, svg(value), value ? 'Change' : 'Choose an icon'), value && el('button', { type: 'button', textContent: 'Remove', onclick: () => edit(() => { delete o[f.key]; }) })));
  if (f.kind === 'image') return picture(f, o);
  if (f.kind === 'choice') { const s = el('select', { id }, ...Object.entries(f.from).map(([v, n]) => el('option', { value: v, textContent: n }))); if (value && !(value in f.from)) s.append(el('option', { value, textContent: value })); s.value = value ?? Object.keys(f.from)[0]; s.onchange = () => edit(() => set(s.value), false); return wrap(s); }
  const box = f.kind === 'long' ? el('textarea', { id, value: value ?? '' }) : el('input', { id, type: { color: 'color', number: 'number', date: 'date', email: 'email' }[f.kind] || 'text', value: value ?? '' }), warn = el('small', { className: 'bad' });
  const check = () => { warn.textContent = f.kind === 'link' && box.value && !safe(box.value) ? 'That address will not work. Start it with https://' : f.kind === 'email' && !/^\S+@\S+\.\S+$/.test(box.value) ? 'That does not look like an email address.' : f.key === 'formUrl' && box.value && !box.value.startsWith('https://') ? 'Start it with https://' : ''; };
  box.oninput = () => { type(() => set(f.kind === 'number' ? Math.max(1, Math.min(12, +box.value || 1)) : box.value)); check(); titles(); }; check();
  return wrap(box, warn);
}
function rows(f, o) {
  const list = o[f.key] || [], box = el('div', { className: 'list' });
  list.forEach((x, i) => {
    const k = f.key + ':' + (x._k ||= Math.random().toString(36).slice(2)), open = opened.has(k), sq = (label, sign, off, fn) => el('button', { type: 'button', className: 'sq', title: label, ariaLabel: `${label}: ${nameOf(x)}`, textContent: sign, disabled: off, onclick: () => edit(fn) });
    const head = el('button', { type: 'button', className: 'open', ariaExpanded: String(open), onclick: () => { open ? opened.delete(k) : opened.add(k); draw(); } }, svg(x.icon), el('span', { textContent: nameOf(x) })); head._of = x;
    box.append(el('div', { className: 'item' + (x.hidden ? ' off' : '') }, el('div', { className: 'bar' }, head, sq('Move up', '↑', !i, () => list.splice(i - 1, 0, ...list.splice(i, 1))), sq('Move down', '↓', i === list.length - 1, () => list.splice(i + 1, 0, ...list.splice(i, 1)))),
      open && el('div', { className: 'in' }, ...f.of.map(g => field(g, x)), el('div', { className: 'pick' }, ['items', 'links', 'parts'].includes(f.key) && f.one !== 'entry' && f.one !== 'moment' && el('button', { type: 'button', textContent: x.hidden ? 'Show on the site' : 'Hide from the site', onclick: () => edit(() => { x.hidden = !x.hidden; }) }), el('button', { type: 'button', textContent: 'Duplicate', onclick: () => edit(() => { const c = copy(x); delete c._k; list.splice(i + 1, 0, c); }) }), el('button', { type: 'button', className: 'bad', textContent: 'Delete', onclick: () => edit(() => list.splice(i, 1)) })))));
  });
  return el('div', { className: 'f' }, el('span', { className: 'name', textContent: f.label }), box, el('button', { type: 'button', textContent: `Add a ${f.one}`.replace('a entry', 'an entry'), style: 'justify-self:start', onclick: () => edit(() => { const x = { ...copy(f.blank), _k: Math.random().toString(36).slice(2) }; (o[f.key] ||= []).push(x); opened.add(f.key + ':' + x._k); }) }));
}
const titles = () => document.querySelectorAll('.open').forEach(b => { if (b._of) b.lastChild.textContent = nameOf(b._of); });

function picture(f, o) {
  const file = el('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/gif', hidden: true }), now = o[f.key];
  file.onchange = async () => { const x = file.files[0]; if (x) try { const p = await take(x); edit(() => { o[f.key] = p; delete o.still; }); } catch (e) { say(e.message, true); } };
  return el('div', { className: 'f' }, el('span', { className: 'name', textContent: f.label }), now && el('img', { className: 'shot', src: images[now]?.url || '../' + safe(now), alt: '' }), el('div', { className: 'pick' }, el('button', { type: 'button', textContent: now ? 'Change picture' : 'Choose a picture', onclick: () => file.click() }), now && el('button', { type: 'button', textContent: 'Remove', onclick: () => edit(() => { delete o[f.key]; delete o.still; }) }), file), f.hint && el('small', { textContent: f.hint }));
}
/* Shrinks big photos before they are uploaded. Moving pictures are kept as they are. */
async function take(file) {
  if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) throw Error('Choose a PNG, JPG, WebP or GIF picture.');
  if (file.size > 12e6) throw Error('That picture is over 12 MB. Choose a smaller one.');
  const map = await createImageBitmap(file).catch(() => { throw Error('That picture could not be opened.'); }), scale = (w) => { const k = Math.min(1, w / map.width), c = document.createElement('canvas'); c.width = Math.max(1, map.width * k); c.height = Math.max(1, map.height * k); c.getContext('2d').drawImage(map, 0, 0, c.width, c.height); return c; };
  const head = new TextDecoder('latin1').decode(await file.slice(0, 4096).arrayBuffer()), moves = file.type === 'image/gif' || /ANIM/.test(head) || /acTL/.test(head);
  const blob = moves ? file : await new Promise(r => scale(1800).toBlob(r, 'image/webp', .88)), ext = moves ? file.type.split('/')[1] : blob.type === 'image/webp' ? 'webp' : 'png';
  const stem = file.name.replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'picture', path = `uploads/${stem}-${Date.now().toString(36)}.${ext}`;
  images[path] = { blob, url: URL.createObjectURL(blob), small: scale(900).toDataURL('image/webp', .7) };
  return path;
}

function choose(done) {
  const d = $('#icons'), search = el('input', { type: 'search', placeholder: 'Search icons', ariaLabel: 'Search icons' }), grid = el('div', { className: 'grid' });
  const show = () => grid.replaceChildren(...Object.keys(ICONS).filter(k => k.includes(search.value.trim().toLowerCase().replace(/ /g, '-'))).map(k => el('button', { type: 'button', onclick: () => { d.close(); done(k); } }, svg(k), k.replace(/-/g, ' ').replace(/ \d$/, ''))));
  const own = el('input', { type: 'file', accept: 'image/png,image/webp,image/jpeg', hidden: true }); own.onchange = async () => { try { const p = await take(own.files[0]); d.close(); done(p); } catch (e) { say(e.message, true); } };
  search.oninput = show; show();
  d.replaceChildren(el('h2', { textContent: 'Choose an icon' }), search, grid, el('p', {}, own), el('div', { className: 'row' }, el('button', { type: 'button', textContent: 'Upload your own', onclick: () => own.click() }), el('button', { type: 'button', textContent: 'Cancel', onclick: () => d.close() })));
  d.showModal(); search.focus();
}

function draw() {
  count = 0;
  const s = data.sections, go = k => () => { const old = at; at = k; draw(); $('#form').scrollTop = 0; const p = x => x.startsWith('page:') && PAGES[x.slice(5)]?.page; if (p(old) || p(k)) refresh(); else if (k.startsWith('section:')) $('iframe').contentWindow?.postMessage({ show: s[+k.slice(8)].id }, location.origin); };
  const tab = (k, name, i, off) => { const b = el('button', { type: 'button', className: 'go', onclick: go(k) }, svg(i), name); if (at === k) b.setAttribute('aria-current', 'true'); return el('li', { className: off ? 'off' : '' }, b); };
  $('#nav').replaceChildren(el('h2', { textContent: 'Page, top to bottom' }), el('ol', {}, ...s.map((x, i) => tab('section:' + i, x.title || TYPES[x.type]?.name || x.type, TYPES[x.type]?.icon, x.hidden))), el('button', { type: 'button', className: 'add', textContent: 'Add a section', onclick: add }), el('h2', { textContent: 'Everything else' }), el('ol', {}, ...Object.entries(PAGES).map(([k, p]) => tab('page:' + k, p.name, p.icon)), tab('history', 'Older versions', 'clock')));
  const form = $('#form');
  if (at === 'history') return history(form);
  if (at.startsWith('page:')) { const p = PAGES[at.slice(5)], o = p.at(data); return form.replaceChildren(el('div', { className: 'head' }, el('h1', { textContent: p.name })), ...p.of.map(f => field(f, o))); }
  const i = Math.min(+at.slice(8), s.length - 1), x = s[i], T = TYPES[x.type]; at = 'section:' + i;
  const move = (d, label) => el('button', { type: 'button', textContent: label, disabled: i + d < 0 || i + d >= s.length, onclick: () => edit(() => { s.splice(i + d, 0, ...s.splice(i, 1)); at = 'section:' + (i + d); }) });
  form.replaceChildren(el('div', { className: 'head' }, el('h1', { textContent: T.name }), el('div', { className: 'tools' }, move(-1, 'Move up'), move(1, 'Move down'), el('button', { type: 'button', textContent: x.hidden ? 'Show' : 'Hide', onclick: () => edit(() => { x.hidden = !x.hidden; }) }), el('button', { type: 'button', className: 'bad', textContent: 'Delete', disabled: s.length < 2, onclick: () => edit(() => { s.splice(i, 1); }) }))), T.note ? el('p', { className: 'dim', style: 'margin-bottom:18px', textContent: T.note }) : '', ...T.of.map(f => field(f, x)), ...(x.type === 'hero' ? [] : [field(inMenu, x)]));
}
function add() {
  const d = $('#icons'), have = new Set(data.sections.map(s => s.type));
  d.replaceChildren(el('h2', { textContent: 'Add a section' }), el('div', { className: 'grid' }, ...Object.entries(TYPES).filter(([k, x]) => !(x.only && have.has(k))).map(([k, x]) => el('button', { type: 'button', onclick: () => { d.close(); edit(() => { const ids = new Set(data.sections.map(s => s.id)); let id = k, n = 2; while (ids.has(id)) id = k + n++; const end = data.sections.findIndex(s => s.type === 'contact'), i = end < 0 ? data.sections.length : end; data.sections.splice(i, 0, { type: k, id, ...copy(x.blank || { title: x.name }) }); at = 'section:' + i; }); } }, svg(x.icon), x.name))), el('p'), el('button', { type: 'button', textContent: 'Cancel', onclick: () => d.close() }));
  d.showModal();
}

/* ---------- GitHub ---------- */

const plain = () => JSON.stringify(JSON.parse(tidy(data)), null, 2) + '\n';
async function api(path, method = 'GET', body) {
  let r; try { r = await fetch(API + path, { method, cache: 'no-store', headers: { Accept: 'application/vnd.github+json', ...(key ? { Authorization: `Bearer ${key}` } : {}) }, body: body && JSON.stringify(body) }); } catch { throw Error('GitHub cannot be reached. Check your connection.'); }
  if (r.ok) return r.json();
  if (r.status === 401) { forget(); throw Error('That key no longer works. Sign in with a new one.'); }
  throw Object.assign(Error(r.status === 403 || r.status === 404 ? 'That key is not allowed to change this site.' : r.status === 409 || r.status === 422 ? 'conflict' : `GitHub said no (${r.status}). Try again.`), { status: r.status });
}
const b64 = async blob => { const u = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
const unb64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0)));
const forget = () => { key = ''; try { delete sessionStorage.siteKey; delete localStorage.siteKey; } catch {} me(); };
const me = () => { $('#who').textContent = key ? 'Sign out' : 'Sign in'; };

function sign(then) {
  const d = $('#sign'), box = el('input', { type: 'password', autocomplete: 'off', ariaLabel: 'GitHub key' }), stay = el('input', { type: 'checkbox', id: 'stay' }), err = el('p', { className: 'bad', role: 'status' }), ok = el('button', { type: 'button', className: 'main', textContent: 'Sign in' });
  ok.onclick = async () => {
    key = box.value.trim(); if (!key) { err.textContent = 'Paste your key first.'; return; } ok.disabled = true; err.textContent = 'Checking...';
    try { const r = await api(''); if (!r.permissions?.push) throw Error('That key can read the site but not change it. Give it Contents: Read and write.'); try { (stay.checked ? localStorage : sessionStorage).siteKey = key; } catch {} me(); d.close(); then?.(); } catch (e) { key = ''; err.textContent = e.message; } ok.disabled = false;
  };
  box.onkeydown = e => { if (e.key === 'Enter') ok.click(); };
  const make = `https://github.com/settings/personal-access-tokens/new?name=${encodeURIComponent('Edit my site')}&description=${encodeURIComponent('For the admin panel on my portfolio')}&contents=write&expires_in=90`;
  d.replaceChildren(el('h2', { textContent: 'Sign in to publish' }), el('p', { textContent: 'Publishing needs a GitHub key that only you have. You make it once, on GitHub.' }),
    el('ol', {}, el('li', {}, el('a', { href: make, target: '_blank', rel: 'noopener', textContent: 'Open GitHub’s key page' })), el('li', { textContent: 'Under Repository access, choose Only select repositories, then dpubuiltz.github.io' }), el('li', { textContent: 'Under Permissions, check that Contents says Read and write' }), el('li', { textContent: 'Press Generate token, copy it, and paste it here' })),
    el('div', { className: 'f' }, box), el('div', { className: 'check' }, stay, el('label', { htmlFor: 'stay', textContent: 'Stay signed in on this device. Only tick this on your own.' })), err, el('div', { className: 'row' }, ok, el('button', { type: 'button', textContent: 'Cancel', onclick: () => d.close() })));
  d.showModal(); box.focus();
}

async function publish() {
  if (!key) return sign(publish);
  if (busy) return;
  busy = true; $('#publish').disabled = true; let ok = false;
  try {
    say('Publishing...');
    const live = await api(`/contents/${FILE}?ref=main`);
    if (sha && live.sha !== sha && JSON.stringify(JSON.parse(unb64(live.content))) !== JSON.stringify(JSON.parse(tidy(base))) && tidy(JSON.parse(unb64(live.content))) !== tidy(base) && !confirm('The site was changed somewhere else since you opened this page. Publish anyway and replace those changes?')) throw Error('Not published. Reload this page to get the newer version.');
    const text = plain(), now = new Set(); JSON.stringify(data, (k, v) => { if (images[v] && typeof v === 'string') now.add(v); return v; });
    for (const p of now) if (!images[p].sent) { say('Uploading a picture...'); await api(`/contents/${p}`, 'PUT', { message: `Add ${p.split('/')[1]}`, content: await b64(images[p].blob), branch: 'main' }); images[p].sent = true; }
    const done = await api(`/contents/${FILE}`, 'PUT', { message: 'Update the site from the admin panel', content: await b64(new Blob([text])), sha: live.sha, branch: 'main' });
    sha = done.content.sha; base = copy(data); ok = true;
  } catch (e) { say(e.message === 'conflict' ? 'Something else changed the site just now. Press Publish again.' : e.message, true); }
  busy = false;
  if (ok) { sync(); say('Published. The site updates in about a minute.'); } else $('#publish').disabled = false;
}
async function history(form) {
  form.replaceChildren(el('div', { className: 'head' }, el('h1', { textContent: 'Older versions' })), el('p', { className: 'dim', textContent: 'Loading...' }));
  try {
    const list = await api(`/commits?path=${FILE}&per_page=25`);
    if (at !== 'history') return;
    form.lastChild.replaceWith(el('p', { className: 'dim', style: 'margin-bottom:16px', textContent: 'Opening one loads it here. Nothing changes on the site until you publish.' }), ...list.map((c, i) => el('div', { className: 'old' }, el('div', {}, el('p', { textContent: new Date(c.commit.author.date).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) }), el('p', { className: 'dim', textContent: c.commit.message.split('\n')[0] })), el('button', { type: 'button', textContent: i ? 'Open' : 'Current', disabled: !i, onclick: async () => { try { const f = await api(`/contents/${FILE}?ref=${c.sha}`), old = JSON.parse(unb64(f.content)); edit(() => { data = old; at = 'section:0'; }); } catch (e) { say(e.message, true); } } }))));
  } catch (e) { form.lastChild.textContent = e.message; }
}

/* ---------- start ---------- */

let wide = 'desktop';
const fit = () => { const f = $('#frame'), i = $('iframe'), w = wide === 'phone' ? 390 : 1280, k = Math.min(1, f.clientWidth / w, wide === 'phone' ? f.clientHeight / 760 : 9); i.style.width = w + 'px'; i.style.height = f.clientHeight / k + 'px'; i.style.transform = `translateX(${Math.max(0, (f.clientWidth - w * k) / 2)}px) scale(${k})`; };
new ResizeObserver(fit).observe($('#frame'));
document.querySelectorAll('.size button').forEach(b => { b.onclick = () => { wide = b.dataset.w; document.querySelectorAll('.size button').forEach(x => x.setAttribute('aria-pressed', x === b)); fit(); refresh(); }; });
$('#undo').onclick = () => { const p = past.pop(); if (p) { data = JSON.parse(p); typing = 0; changed(true); } };
$('#publish').onclick = publish;
$('#who').onclick = () => { if (key) { forget(); say('Signed out on this device.'); } else sign(); };
$('#see').onclick = () => { const on = document.body.classList.toggle('seeing'); $('#see').textContent = on ? 'Edit' : 'Preview'; if (on) { if (innerWidth < 700) { wide = 'phone'; } fit(); refresh(); } };
addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key === 's') { e.preventDefault(); if (!$('#publish').disabled) publish(); } });
addEventListener('beforeunload', e => { if (busy) e.preventDefault(); });
me();
try {
  const live = await fetch('../' + FILE, { cache: 'no-store' }); base = await live.json(); data = copy(base);
  /* The website can be a minute behind, so ask GitHub for the newest copy when it answers. */
  try { say('Loading...'); const f = await Promise.race([api(`/contents/${FILE}?ref=main`), new Promise((_, no) => setTimeout(no, 3000, Error('slow')))]); sha = f.sha; if (location.hostname.endsWith('github.io')) { base = JSON.parse(unb64(f.content)); data = copy(base); } } catch {}
  const kept = localStorage.unpublished; if (kept && kept !== JSON.stringify(data)) { try { data = JSON.parse(kept); } catch {} }
  draw(); sync(); if (dirty()) say('Your unpublished changes are still here');
} catch { say('The site content could not be loaded. Reload this page.', true); }
window.admin = { get data() { return data; }, plain };
