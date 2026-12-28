/* Turns one step of an algorithm into things to draw: where every bar, node and line belongs, and its colour. */
import { BAR, NODE, LINE } from './stage.js';

const VALUE = 0, TREE = 150, WIRE = 190, EXTRA = 280;                       // which slots each kind of item uses
const BLUE = [.13, .29, 1], WHITE = [.93, .96, 1], ORANGE = [1, .35, .16], SKY = [.44, .68, 1];
const INK = { dim: '#a9b4dc', white: '#ffffff', orange: '#ff8a6e', sky: '#b4d0ff', dark: '#050a24' };
const has = (list, i) => !!list && list.includes(i);

/* ---------- bars ---------- */

function bars(step, values, box, { first = VALUE, key = '', plain = false, tree = false } = {}) {
  const n = values.length, low = Math.min(0, ...values), high = Math.max(low + 1, ...values), items = [], tags = [];
  const pitch = Math.min(box.w / n, 78), left = box.x + (box.w - pitch * n) / 2, half = Math.max(1, pitch * (pitch > 11 ? .37 : .42));
  const split = !!step.shelf || step.split !== undefined, room = split ? box.h * .44 : tree ? box.h * .38 : box.h, ground = box.y + box.h;
  const tall = v => room * (.05 + .95 * (v - low) / (high - low));
  const range = step.range, apart = pitch * .13;
  const X = i => left + (i + .5) * pitch + (step.split && range && i >= range[0] && i <= range[1] ? (i < step.split ? -apart : apart) : 0);
  const digits = Math.max(...values.map(v => String(v).length)), size = Math.min(17, pitch * 1.05 / (.6 * digits)), shelf = ground - box.h * .56;

  step.order.forEach((id, i) => {
    const v = values[id], up = step.shelf ? step.shelf.indexOf(id) : -1, done = has(step.done, id);
    const out = range && !done && (i < range[0] || i > range[1]) || range && done && range[0] === range[1] && range[0] !== i;
    const hot = has(step.move, i) || has(step.chosen, i) || step.held === i, lit = has(step.look, i) || has(step.glance, i);
    const h = tall(v), base = up < 0 ? ground : shelf, x = up < 0 ? X(i) : left + (step.shelfAt + up + .5) * pitch;
    items.push({
      slot: first + id, kind: BAR, x, y: base - h / 2 - (step.held === i ? Math.min(26, box.h * .1) : 0), w: half, h: h / 2, round: Math.min(8, half * .55),
      color: hot && up < (step.shelf?.length ?? 0) - 1 && up >= 0 ? BLUE : hot ? ORANGE : lit ? WHITE : done ? SKY : BLUE,
      alpha: out ? .3 : 1, glow: hot ? .75 : lit ? .5 : done ? .1 : 0, fill: out ? .4 : 1, z: step.held === i ? 3 : hot ? 1 : 0,
      text: !plain && size >= 9 ? { over: String(v), size, color: out ? '#5f6ca8' : hot ? INK.orange : lit ? INK.white : INK.dim } : null
    });
  });

  if (step.shelf && !plain) {
    items.push({ slot: EXTRA, kind: LINE, from: { x: left + range[0] * pitch, y: shelf + 2 }, to: { x: left + (range[1] + 1) * pitch, y: shelf + 2 }, h: .7, color: BLUE, alpha: .8, dust: 14 });
    tags.push({ key: 'merged', text: 'merged', x: left + range[0] * pitch, y: shelf + 16, align: 'left', size: 14, color: INK.dim });
  }
  if (step.level !== undefined && !plain) {
    const [a, b] = step.vars.pivot !== undefined ? range : [0, n - 1], y = ground - tall(step.level), word = step.vars.pivot !== undefined ? 'pivot' : 'target';
    items.push({ slot: EXTRA + 1, kind: LINE, from: { x: left + a * pitch, y }, to: { x: left + (b + 1) * pitch, y }, h: .7, color: ORANGE, alpha: .75, glow: .1, dust: 20 });
    if (word === 'target') tags.push({ key: 'level', text: `${word} ${step.level}`, x: left, y: y - 13, align: 'left', size: 15, color: INK.orange, halo: 6 });
  }

  // Name the positions the code is talking about, under the bars. Names that share a place stack up.
  const rows = {};
  if (!plain) for (const [name, i] of Object.entries(step.point || {})) {
    if (i < 0 || i >= n) continue;
    const row = rows[i] = (rows[i] ?? -1) + 1;
    tags.push({ key: 'at-' + name, text: name, x: X(i), y: ground + 17 + row * 17, size: 16, color: INK.white, halo: 5 });
  }

  if (tree) grow(step, values, { x: box.x, y: box.y, w: box.w, h: box.h * .55 }, items);
  return { items, tags, ground, left, pitch, X, tall };
}

/* A heap is a list that is also a tree: the values under position i sit at 2i + 1 and 2i + 2. */
function grow(step, values, box, items) {
  const n = values.length, levels = Math.floor(Math.log2(n)) + 1, size = step.heap ?? (step.done.length ? 0 : n);
  const r = Math.max(5, Math.min(21, box.w / 2 ** (levels - 1) * .42, box.h / levels * .46));
  const spot = i => { const level = Math.floor(Math.log2(i + 1)), k = i + 1 - 2 ** level; return { x: box.x + (k + .5) / 2 ** level * box.w, y: box.y + r + 4 + (levels > 1 ? level / (levels - 1) : 0) * (box.h - 2 * r - 8) }; };
  step.order.forEach((id, i) => {
    if (i >= size) return;
    const hot = has(step.move, i) || has(step.chosen, i), lit = has(step.look, i), at = spot(i);
    items.push({
      slot: TREE + id, kind: NODE, ...at, w: r, h: r, round: r, color: hot ? ORANGE : lit ? WHITE : BLUE, fill: hot || lit ? .95 : .5, glow: hot ? .6 : lit ? .45 : 0,
      text: r >= 10 ? { in: String(values[id]), size: Math.min(17, r * .95), color: hot || lit ? INK.dark : INK.white } : null
    });
    if (i) items.push({ slot: WIRE + i, kind: LINE, from: spot((i - 1) >> 1), to: at, h: .7, color: BLUE, alpha: .7, dust: 12 });
  });
}

export function listScene(step, values, box, { tree = false, search = false } = {}) {
  const b = bars(step, values, box, { tree });
  const spots = search ? step.order.map((id, i) => ({ i, x: b.X(i), y: box.y + box.h / 2 + 12, w: b.pitch, h: box.h + 24, label: `Look for ${values[id]}` })) : [];
  return { items: b.items, tags: b.tags, floor: { y: b.ground + 1, x: box.x + box.w / 2, w: box.w * .56 }, spots };
}

/* ---------- the race ---------- */

export function raceScene(step, lanes, values, box) {
  const cols = box.w > 620 ? 3 : 2, rows = Math.ceil(lanes.length / cols), gx = box.w > 620 ? 44 : 22, gy = 14, items = [], tags = [];
  const w = (box.w - gx * (cols - 1)) / cols, h = (box.h - gy * (rows - 1)) / rows;
  lanes.forEach((lane, k) => {
    const x = box.x + (k % cols) * (w + gx), y = box.y + Math.floor(k / cols) * (h + gy), end = lane.steps.length - 1, home = step.k >= end;
    const b = bars(lane.steps[Math.min(step.k, end)], values, { x, y: y + 30, w, h: h - 36 }, { first: VALUE + k * values.length, plain: true });
    items.push(...b.items, { slot: EXTRA + 5 + k, kind: LINE, from: { x, y: y + h - 3 }, to: { x: x + w, y: y + h - 3 }, h: .6, color: home ? SKY : BLUE, alpha: .75, dust: 8 });
    tags.push({ key: 'lane' + k, text: lane.name, x, y: y + 12, align: 'left', size: 18, weight: 700, color: home ? INK.sky : INK.white });
    tags.push({ key: 'count' + k, text: home ? `done in ${end}` : String(step.k), x: x + w, y: y + 12, align: 'right', size: 15, color: home ? INK.sky : INK.dim });
  });
  return { items, tags, spots: [] };
}

/* ---------- graphs ---------- */

/* How big the nodes are, and the room left for the graph once its labels have theirs. */
export function graphRoom(box, n) {
  const r = Math.max(13, Math.min(23, Math.sqrt(box.w * box.h / n) * .14)), x = r + 10, top = r + 24, bottom = r + 22;
  return { r, x, top, W: Math.max(60, box.w - 2 * x), H: Math.max(60, box.h - top - bottom) };
}

export function graphScene(step, g, box, { start, goal, priced = false, held = -1 }) {
  const items = [], tags = [], { r, x, top, W, H } = graphRoom(box, g.nodes.length), s = Math.min(W / g.aspect, H);
  const ox = box.x + x + (W - s * g.aspect) / 2, oy = box.y + top + (H - s) / 2, at = i => ({ x: ox + g.nodes[i].x * s, y: oy + g.nodes[i].y * s });
  const path = step.path || [], on = (u, v) => path.some((p, k) => k && (path[k - 1] === u && p === v || path[k - 1] === v && p === u));
  const small = r < 16 ? 13 : 15;

  g.edges.forEach(([u, v], k) => {
    const look = step.edge && step.edge.includes(u) && step.edge.includes(v), [a, b] = look ? step.edge : [u, v], way = on(u, v);
    const used = step.tree.some(([p, q]) => p === u && q === v || p === v && q === u);
    items.push({
      slot: WIRE + k, kind: LINE, from: VALUE + a, to: VALUE + b, h: way ? 2 : look ? 1.5 : used ? 1.2 : .7, dust: way ? 46 : look ? 40 : 16,
      color: way ? ORANGE : look ? WHITE : used ? SKY : BLUE, alpha: way || look ? 1 : path.length ? .35 : used ? .9 : .62, glow: way ? .6 : look ? .8 : used ? .1 : 0
    });
    if (priced) {
      const p = at(u), q = at(v), d = Math.hypot(q.x - p.x, q.y - p.y) || 1;
      tags.push({ key: 'road' + k, text: String(g.cost(u, v)), x: (p.x + q.x) / 2 - (q.y - p.y) / d * 11, y: (p.y + q.y) / 2 + (q.x - p.x) / d * 11, size: small - 1, halo: 5, quick: held >= 0, color: way ? INK.orange : look ? INK.white : '#7f8cc4', alpha: path.length && !way ? .4 : 1 });
    }
  });

  g.nodes.forEach((node, i) => {
    const now = step.node === i && !path.length, lit = step.edge?.[1] === i && !now, done = has(step.done, i), wait = has(step.wait, i), way = has(path, i);
    const color = way || now ? ORANGE : lit ? WHITE : done ? SKY : BLUE, solid = way || now || lit || done;
    items.push({
      slot: VALUE + i, kind: NODE, ...at(i), w: r, h: r, round: r, color, fill: solid ? .95 : wait ? .8 : .06, z: 1, quick: held === i, dust: 34,
      glow: way || now ? .7 : lit ? .5 : wait ? .16 : 0, alpha: path.length && !way ? .5 : 1, text: { in: node.name, size: r * .98, color: solid ? INK.dark : INK.white }
    });
    const label = step.label[i];
    if (label !== undefined && label !== '') tags.push({ key: 'n' + i, text: String(label), x: at(i).x, y: at(i).y + r + 13, size: small + 1, weight: 700, halo: 6, quick: held === i, color: way ? INK.orange : step.fresh === i ? INK.white : INK.sky, alpha: path.length && !way ? .45 : 1 });
  });

  if (goal !== undefined) {
    items.push({ slot: EXTRA + 2, kind: NODE, ...at(goal), w: r + 6, h: r + 6, round: r + 6, color: SKY, fill: 0, alpha: .95, z: 0, quick: held === goal, dust: 30, glow: .2 });
    tags.push({ key: 'goal', text: 'goal', x: at(goal).x, y: at(goal).y - r - 17, size: small, color: INK.sky, halo: 6, quick: held === goal });
  }
  tags.push({ key: 'start', text: 'start', x: at(start).x, y: at(start).y - r - (goal === undefined ? 12 : 17), size: small, color: INK.sky, halo: 6, quick: held === start });
  return { items, tags, spots: g.nodes.map((node, i) => ({ i, ...at(i), w: Math.max(44, r * 2 + 8), h: Math.max(44, r * 2 + 8), label: `Node ${node.name}` })), frame: { ox, oy, s } };
}
