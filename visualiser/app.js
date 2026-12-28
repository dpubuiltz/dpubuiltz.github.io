/* The page around the stage: picking an algorithm, playing its steps, and changing its input. */
import { ALGORITHMS } from './algorithms.js?v=2';
import { Graph, randomFrom } from './graph.js?v=2';
import { Stage } from './stage.js?v=2';
import { listScene, raceScene, graphScene, graphRoom } from './scenes.js?v=2';

const $ = s => document.querySelector(s), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, narrow = matchMedia('(max-width: 900px)').matches;
const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

const LIMIT = { sort: [4, 40], race: [6, 25], search: [4, 40], graph: [5, 26] };
const size = narrow ? { sort: 11, race: 10, search: 12, graph: 9 } : { sort: 15, race: 18, search: 18, graph: 15 };
const now = { id: '', steps: [], at: 0, part: 0, playing: false, rate: 3, wait: 0, order: 'random', list: [], own: false, target: 0, graph: null, start: 0, goal: 0, drag: -1, sound: false };
const algo = () => ALGORITHMS[now.id];

/* ---------- input ---------- */

let random = randomFrom(11);                                             // the first visit always opens on the same numbers
function numbers(n) {
  const list = Array.from({ length: n }, (_, i) => Math.round(6 + 92 * (i + random() * .6) / n));
  if (now.order === 'reversed') return list.reverse();
  if (now.order === 'few') { const some = [22, 45, 68, 91]; return list.map(() => some[Math.floor(random() * 4)]); }
  if (now.order === 'nearly') { for (let k = 0; k < Math.max(1, n / 7); k++) { const i = Math.floor(random() * (n - 1)); [list[i], list[i + 1]] = [list[i + 1], list[i]]; } return list; }
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  return list;
}
const shown = () => (now.id === 'binary' ? [...now.list].sort((a, b) => a - b) : now.list);

function fresh() {
  const { group } = algo();
  now.own = false;
  if (group === 'graph') {
    const { W, H } = graphRoom(place(), size.graph);
    now.graph = new Graph(size.graph, clamp(W / H, .7, 4.6), random);
    now.start = 0; now.goal = size.graph - 1;
  } else {
    now.list = numbers(size[group]);
    now.target = now.list[Math.floor(random() * now.list.length)];
  }
}

/* The address holds the algorithm, and your own numbers if you typed any, so a link shows someone the same thing. */
const link = id => '#' + id + (now.own && ALGORITHMS[id].group !== 'graph' ? ':' + now.list.join(',') + (ALGORITHMS[id].group === 'search' ? ':' + now.target : '') : '');
const parse = text => (text.match(/-?\d+(?:\.\d+)?/g) || []).map(Number).filter(v => Math.abs(v) < 1e5);

function read() {
  const [id, list, target] = decodeURIComponent(location.hash.slice(1)).split(':'), known = ALGORITHMS[id] ? id : 'quick', typed = parse(list || '');
  if (typed.length > 1) { now.list = typed.slice(0, LIMIT[ALGORITHMS[known].group]?.[1] ?? 40); now.own = true; now.target = target !== undefined && parse(target).length ? parse(target)[0] : now.list[0]; }
  open(known);
}

/* ---------- opening and running ---------- */

function open(id) {
  const same = now.id === id, before = now.id && algo().group;
  now.id = id;
  const a = algo(), [least, most] = LIMIT[a.group];
  words(a, same);
  box = place();
  if (a.group === 'graph' ? !now.graph : !now.list.length) fresh();
  else if (a.group !== 'graph' && !now.own && (before !== a.group && now.list.length !== size[a.group])) fresh();
  else if (now.list.length > most && a.group !== 'graph') now.list = now.list.slice(0, most);
  if (a.group === 'search' && !now.own && !now.list.includes(now.target)) now.target = now.list[Math.floor(random() * now.list.length)];

  for (const l of document.querySelectorAll('#pick a')) { l.href = link(l.dataset.id); l.toggleAttribute('aria-current', l.dataset.id === id); }
  slide();
  $('#size').min = least; $('#size').max = most; $('#size').value = a.group === 'graph' ? now.graph.nodes.length : now.list.length;
  $('#new').textContent = a.group === 'graph' ? 'New graph' : 'New numbers';
  $('#list').value = shown().join(', '); $('#target').value = now.target;
  stage.stiff = 8; now.calmUntil = clock + 1.1;
  prepare();
  go(0);
  now.wait = calm ? 0 : clock + (same ? .6 : 1.5);
  play(!calm);
}

function words(a, same) {
  document.body.dataset.group = a.group;
  document.title = `${a.name}, step by step (dpubuiltz)`;
  if (!same) {
    title(a.name);
    $('#idea').textContent = a.idea;
    $('#facts').replaceChildren(...(a.time ? [['Usual time', a.time], ['Worst time', a.worst], ['Extra memory', a.memory]] : []).map(([k, v]) => make('div', {}, make('dt', { textContent: k }), make('dd', { textContent: v }))));
    if (a.code) { listing(a.code); watch(a.watch); $('#practise').replaceChildren('Practise it on LeetCode: ', make('a', { href: `https://leetcode.com/problems/${a.practise[2]}/`, textContent: `${a.practise[0]}. ${a.practise[1]}` })); }
    $('#hint').textContent = a.group === 'search' ? 'Tap a bar to look for that number instead.' : a.group !== 'graph' ? '' : a.id === 'bfs' || a.id === 'dfs' ? 'Drag a node to move it, or tap one to start there.' : 'Drag a node and the route changes. Tap one to make it the goal.';
  }
}

function prepare() {
  const a = algo(), list = shown(), rest = say => ({ line: 0, say, look: [], move: [], vars: {}, point: {}, order: list.map((_, i) => i), done: [], compares: 0, moves: 0 });
  if (a.group === 'graph') now.steps = a.run(now.graph, now.start, now.goal);
  else if (a.group === 'race') now.steps = a.run(list);
  else if (a.group === 'search') now.steps = [{ ...rest(`Where is [m:${now.target}] in these ${list.length} numbers?`), level: now.target }, ...a.run(list, now.target)];
  else now.steps = [rest(`${list.length} numbers to put in order.`), ...a.run(list)];
  strip();
}

const last = () => now.steps.length - 1;
function go(at) { now.at = clamp(at, 0, last()); now.part = 0; stand(); }
function play(on) {
  if (on && now.at >= last()) { now.at = 0; now.part = 0; stage.stiff = 9; now.calmUntil = clock + .8; now.wait = clock + .7; stand(); }
  now.playing = on;
  const end = !on && now.at >= last(), b = $('#play');
  b.dataset.state = on ? 'pause' : end ? 'again' : 'play';
  b.setAttribute('aria-label', on ? 'Pause' : end ? 'Start again' : 'Play');
  $('#say').setAttribute('aria-live', on ? 'off' : 'polite');
}
function nudge(by) { play(false); go(now.at + by); play(false); }

/* ---------- showing one step ---------- */

const place = () => {
  const a = $('#stage').getBoundingClientRect(), b = $('#light').getBoundingClientRect(), g = algo()?.group, under = g === 'sort' || g === 'search' ? 54 : 6, over = g === 'graph' ? 0 : g === 'race' ? 4 : 34;
  return { x: a.left - b.left, y: a.top - b.top + over, w: a.width, h: Math.max(60, a.height - over - under) };
};
let box = null, told = 0;

function stand() {
  const a = algo(), step = now.steps[now.at], list = shown();
  box ||= place();
  const scene = a.group === 'graph' ? graphScene(step, now.graph, box, { start: now.start, goal: a.id === 'dijkstra' || a.id === 'astar' ? now.goal : undefined, priced: a.id === 'dijkstra' || a.id === 'astar', held: now.drag })
    : a.group === 'race' ? raceScene(step, now.steps.lanes, list, box) : listScene(step, list, box, { tree: a.id === 'heap', search: a.group === 'search' });
  stage.show(scene);
  now.frame = scene.frame;
  spots(scene.spots);
  if (now.sound && now.playing) sing(step, list);

  // Words change at most a few times a second, so they can be read while it runs fast.
  if (!now.playing || clock - told > (now.film ? 0 : .28) || now.at === last()) {
    told = clock;
    const parts = step.say.split(/\[([lmd]):([^\]]*)\]/);
    $('#say').replaceChildren(...parts.map((p, i) => (i % 3 === 0 ? p : i % 3 === 1 ? '' : make('b', { className: parts[i - 1], textContent: p }))).filter(Boolean));
    if (a.code) { point(step.line); values(step, now.steps[now.at - 1]); }
    if (a.group === 'race') board(step);
    $('#score').textContent = a.group === 'graph' ? `${step.visited} of ${now.graph.nodes.length} ${a.id === 'bfs' ? 'found' : 'visited'}${narrow ? '' : `, ${step.checked} edges checked`}` : a.group === 'race' ? `${step.out} of ${now.steps.lanes.length} finished` : `${step.compares} compared${a.group === 'sort' ? `, ${step.moves} moved` : ''}`;
  }
  $('#count').textContent = `${now.at} / ${last()}`;
  $('#seek').max = last(); $('#seek').value = now.at;
}

/* Real buttons over the bars and nodes, so they work with a keyboard and a screen reader as well. */
function spots(list) {
  const home = $('#hits');
  while (home.children.length > list.length) home.lastChild.remove();
  while (home.children.length < list.length) home.append(make('button', { type: 'button' }));
  list.forEach((s, k) => {
    const b = home.children[k];
    b.dataset.i = s.i; b.setAttribute('aria-label', s.label);
    b.style.cssText = `width:${s.w}px;height:${s.h}px;transform:translate(${s.x - s.w / 2}px,${s.y - s.h / 2}px)`;
  });
}

/* ---------- code and variables ---------- */

const WORDS = /\b(def|for|in|while|if|else|return|break|continue|not|and|from|import)\b|\b(True|False|len|range|set|deque|inf|\d+)\b|([A-Za-z_]+)(?=\()/g;
function listing(code) {
  const rows = code.split('\n').map(line => {
    const row = make('span', { className: 'row' });
    let at = 0;
    for (const m of line.matchAll(WORDS)) { row.append(line.slice(at, m.index), make('i', { className: m[1] ? 'k' : m[2] ? 'n' : 'f', textContent: m[0] })); at = m.index + m[0].length; }
    row.append(line.slice(at) || (line ? '' : ' '));
    return row;
  });
  $('#code').replaceChildren(make('span', { className: 'here' }), ...rows);
}
function point(line) {
  const row = $('#code').children[line], here = $('#code .here');
  document.querySelector('.row.on')?.classList.remove('on');
  here.style.opacity = line ? 1 : 0;
  if (!line || !row) return;
  row.classList.add('on');
  here.style.transform = `translateY(${row.offsetTop}px)`; here.style.height = row.offsetHeight + 'px';
}
function watch(names) { $('#watch').replaceChildren(...names.map(n => make('div', {}, make('dt', { textContent: n }), make('dd', { textContent: '–' })))); }
const python = v => v === undefined ? '–' : v === true ? 'True' : v === false ? 'False' : v instanceof Set ? `{${[...v].join(', ')}}` : Array.isArray(v) ? (Array.isArray(v[0]) ? '[' + v.map(p => `(${p.join(', ')})`).join(' ') + ']' : `[${v.join(', ')}]`) : String(v);
function values(step, before) {
  for (const row of $('#watch').children) {
    const name = row.firstChild.textContent, text = python(step.vars[name]);
    row.lastChild.textContent = text; row.lastChild.title = text;
    row.classList.toggle('new', !!before && step.vars[name] !== undefined && python(before.vars[name]) !== text);
  }
}
function board(step) {
  const lanes = now.steps.lanes, ends = lanes.map(l => l.steps.length - 1), order = [...ends].sort((a, b) => a - b), el = $('#board');
  if (el.children.length !== lanes.length) el.replaceChildren(...lanes.map(l => make('li', {}, make('b', { textContent: l.name }), make('span'), make('em'))));
  lanes.forEach((l, i) => {
    const li = el.children[i], home = step.k >= ends[i], rank = order.indexOf(ends[i]) + 1;
    li.style.setProperty('--p', clamp(step.k / ends[i], 0, 1)); li.classList.toggle('home', home);
    li.children[1].textContent = home ? `${ends[i]} steps` : `${Math.round(step.k / ends[i] * 100)}%`;
    li.children[2].textContent = home ? ['', '1st', '2nd', '3rd'][rank] || rank + 'th' : '';
  });
}
function title(text) {
  const h = $('#name'); let n = 0;
  h.setAttribute('aria-label', text);
  h.replaceChildren(...text.split(' ').flatMap((w, i) => [i ? ' ' : '', make('span', { ariaHidden: 'true' }, ...[...w].map(c => { const e = make('i', { textContent: c }); e.style.setProperty('--n', n++); return e; }))]).filter(Boolean));
}
function slide() {
  const on = $('#pick a[aria-current]'), pill = $('#pick .pill');
  if (!on) return;
  pill.style.width = on.offsetWidth + 'px'; pill.style.transform = `translateX(${on.offsetLeft}px)`;
  const nav = $('#pick'); nav.scrollTo({ left: on.offsetLeft - nav.clientWidth / 2 + on.offsetWidth / 2, behavior: calm ? 'auto' : 'smooth' });
}

/* ---------- the whole run at a glance ---------- */

/* One mark for each step: blue for a look, orange for a move, taller the further something travels. */
function strip() {
  const steps = now.steps, wide = $('#strip').clientWidth, tall = $('#strip').clientHeight, dpr = Math.min(2, devicePixelRatio || 1), n = steps.length;
  if (!wide) return;
  const count = Math.min(n, Math.floor(wide / 3)), pitch = wide / count, marks = Array.from({ length: count }, () => [0, 0]);
  steps.forEach((s, i) => {
    const m = marks[Math.min(count - 1, Math.floor(i / n * count))], width = s.order?.length || 12;
    if (s.k !== undefined) { const left = steps.lanes.length - s.out; m[0] = Math.max(m[0], .15 + left / steps.lanes.length * .6); if (s.home.length) m[1] = 1; return; }
    if (s.move?.length) m[1] = Math.max(m[1], .35 + .65 * Math.min(1, Math.abs((s.move[1] ?? s.move[0]) - s.move[0]) / width * 1.6));
    else if (s.fresh !== undefined) m[1] = Math.max(m[1], .7);
    else if (s.path) m[1] = 1;
    else m[0] = Math.max(m[0], s.look?.length || s.edge ? .34 : .16);
  });
  for (const [k, c] of [...document.querySelectorAll('#strip canvas')].entries()) {
    c.width = wide * dpr; c.height = tall * dpr;
    const p = c.getContext('2d'); p.scale(dpr, dpr);
    marks.forEach(([a, b], i) => { const h = Math.max(2, Math.max(a, b) * (tall - 6)), w = Math.max(1, Math.min(13, pitch * .6)); p.fillStyle = b ? (k ? '#8fb0ff' : '#3b4a6e') : k ? '#a0a3ad' : '#33363f'; p.beginPath(); p.roundRect(i * pitch + (pitch - w) / 2, (tall - h) / 2, w, h, w / 2); p.fill(); });
  }
}

/* ---------- sound ---------- */

let air = null, lastNote = 0;
const SCALE = [0, 2, 4, 7, 9];
function sing(step, list) {
  const id = step.order && (step.move[0] ?? step.look[0]);
  if (id === undefined || clock - lastNote < .045 || !air) return;
  lastNote = clock;
  const v = list[step.order[id]], lo = Math.min(...list), hi = Math.max(...list), k = Math.round((v - lo) / (hi - lo || 1) * 14), f = 196 * 2 ** ((SCALE[k % 5] + 12 * Math.floor(k / 5)) / 12);
  const o = air.createOscillator(), e = air.createGain(), t = air.currentTime, long = clamp(.7 / now.rate, .07, .3);
  o.type = step.move.length ? 'triangle' : 'sine'; o.frequency.value = f;
  e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(.06, t + .006); e.gain.exponentialRampToValueAtTime(.0004, t + long);
  o.connect(e).connect(air.destination); o.start(t); o.stop(t + long + .02);
}

/* ---------- the loop ---------- */

const stage = new Stage($('#light'), $('#words'), { dust: narrow ? 6000 : 14000, dpr: 2 });
let clock = 0, then = performance.now(), slow = 0;
function tick(ms) {
  const real = Math.min(.25, (ms - then) / 1000), dt = Math.max(0, real);
  then = ms; clock += dt;
  if (now.playing && clock > now.wait) {
    now.part += dt * now.rate;
    if (now.part >= 1) {
      const by = Math.floor(now.part); now.part -= by; now.at = Math.min(last(), now.at + by); stand();
      if (now.at >= last()) { play(false); if (!calm && algo().group !== 'graph') stage.sweep = -80; }
    }
  }
  if (clock > (now.calmUntil || 0)) stage.stiff = clamp(6.5 * now.rate, 13, 70);
  stage.frame(dt, calm);
  $('#strip').style.setProperty('--p', last() ? clamp((now.at + (now.playing ? Math.min(1, now.part) : 0)) / last(), 0, 1) : 0);
  // If the computer cannot keep up, draw less dust and fewer pixels.
  slow = dt > .024 && dt < .2 ? slow + 1 : Math.max(0, slow - .5);
  if (slow > 50 && stage.gl) { slow = 0; if (stage.count > 7000) stage.count = Math.round(stage.count * .6); else if (stage.maxDpr > 1) { stage.maxDpr = 1; stage.resize(); } }
  requestAnimationFrame(tick);
}

/* ---------- controls ---------- */

let group = '';
$('#pick').append(make('span', { className: 'pill' }), ...Object.values(ALGORITHMS).map(a => {
  const g = a.group === 'race' ? 'sort' : a.group, l = make('a', { href: '#' + a.id, textContent: a.short });
  l.dataset.id = a.id; if (group && g !== group) l.className = 'first'; group = g; return l;
}));

$('#play').onclick = () => play(!now.playing);
$('#back').onclick = () => nudge(-1);
$('#next').onclick = () => nudge(1);
$('#seek').oninput = e => { play(false); go(+e.target.value); play(false); };
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest('input,select,textarea')) return;
  if (e.key === ' ' && !e.target.closest('button,a')) { e.preventDefault(); play(!now.playing); }
  if (e.key === 'ArrowRight') nudge(1);
  if (e.key === 'ArrowLeft') nudge(-1);
});

const setRate = v => { now.rate = .5 * 120 ** (v / 100); $('#speed').setAttribute('aria-valuetext', `${now.rate < 10 ? now.rate.toFixed(1) : Math.round(now.rate)} steps a second`); };
$('#speed').oninput = e => setRate(+e.target.value);
const again = () => { history.replaceState(null, '', link(now.id)); open(now.id); };
$('#size').oninput = e => { size[algo().group] = +e.target.value; fresh(); again(); };
$('#order').onchange = e => { now.order = e.target.value; fresh(); again(); };
$('#new').onclick = () => { fresh(); again(); };
function typed() {
  const list = parse($('#list').value), [, most] = LIMIT[algo().group], bad = list.length < 2;
  $('#oops').textContent = bad ? 'Type at least two numbers, like 5, 2, 3, 1.' : list.length > most ? `That is a lot, so here are the first ${most}.` : now.id === 'binary' && list.some((v, i) => i && v < list[i - 1]) ? 'Binary search needs a sorted list, so these were put in order.' : '';
  if (bad || list.join() === shown().join()) return;
  now.list = list.slice(0, most); now.own = true; if (!now.list.includes(now.target)) now.target = now.list[0];
  again();
}
$('#list').onchange = typed;
$('#list').onkeydown = $('#target').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };
$('#list').oninput = () => { $('#oops').textContent = ''; };
$('#target').onchange = e => { const [v] = parse(e.target.value); if (v === undefined) { e.target.value = now.target; return; } now.target = v; now.own = true; again(); };
$('#sound').onclick = e => { now.sound = !now.sound; if (now.sound) { air ||= new AudioContext(); air.resume(); } e.currentTarget.setAttribute('aria-pressed', now.sound); };

/* Bars are for choosing what to look for. Nodes can be tapped or dragged. */
const hits = $('#hits');
let grab = null;
const choose = i => {
  if (algo().group === 'search') { now.target = shown()[i]; if (now.own) history.replaceState(null, '', link(now.id)); open(now.id); return; }
  if (now.id === 'bfs' || now.id === 'dfs') { if (i === now.goal) now.goal = now.start; now.start = i; } else if (i !== now.start) now.goal = i; else return;
  open(now.id);
};
hits.addEventListener('click', e => { const b = e.target.closest('button'); if (b && !grab?.moved) choose(+b.dataset.i); grab = null; });
hits.addEventListener('pointerdown', e => {
  const b = e.target.closest('button');
  if (!b || algo().group !== 'graph') { grab = null; return; }
  const node = now.graph.nodes[+b.dataset.i];
  grab = { i: +b.dataset.i, x: e.clientX, y: e.clientY, from: { x: node.x, y: node.y }, moved: false };
  b.setPointerCapture(e.pointerId);
});
hits.addEventListener('pointermove', e => {
  if (!grab || !(e.buttons || e.pointerType === 'touch')) return;
  const dx = e.clientX - grab.x, dy = e.clientY - grab.y;
  if (!grab.moved && Math.hypot(dx, dy) < 6) return;
  if (!grab.moved) { grab.moved = true; now.drag = grab.i; play(false); }
  const node = now.graph.nodes[grab.i], { s } = now.frame;
  node.x = clamp(grab.from.x + dx / s, 0, now.graph.aspect); node.y = clamp(grab.from.y + dy / s, 0, 1);
  // Moving a node changes what its roads cost, so work the route out again and show the answer straight away.
  if (now.id === 'dijkstra' || now.id === 'astar') { prepare(); now.at = last(); }
  stand();
});
const drop = () => { if (now.drag >= 0) { now.drag = -1; stand(); play(false); } };
hits.addEventListener('pointerup', drop); hits.addEventListener('pointercancel', () => { drop(); grab = null; });

const refit = new ResizeObserver(() => { const [w, h] = stage.size || []; if (w !== $('#light').clientWidth || h !== $('#light').clientHeight) stage.resize(); box = place(); slide(); if (now.id) { strip(); stand(); } });
for (const e of ['#stage', '#name', '#idea', 'main', '#strip']) refit.observe($(e));
addEventListener('hashchange', read);
setRate(+$('#speed').value);
document.fonts.ready.then(() => slide());
read();
requestAnimationFrame(tick);
window.viz = { now, stage, go, play, open };
