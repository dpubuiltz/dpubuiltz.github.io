/* Graphs to walk through: nodes spread out evenly, joined so that no two lines cross. */

export function randomFrom(seed) {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const gap = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const SCALE = 14;

export class Graph {
  /* The drawing area is 1 high and `aspect` wide. */
  constructor(count, aspect, random = Math.random) {
    const spots = [];
    while (spots.length < count) {
      let best = null, room = -1;
      for (let i = 0; i < 24; i++) {
        const p = { x: random() * aspect, y: random() };
        const free = Math.min(9, ...spots.map(q => gap(p, q)));
        if (free > room) [best, room] = [p, free];
      }
      spots.push(best);
    }
    // Stretch the spread so it reaches every edge of the drawing area.
    for (const [axis, long] of [['x', aspect], ['y', 1]]) {
      const all = spots.map(p => p[axis]), low = Math.min(...all), high = Math.max(...all);
      for (const p of spots) p[axis] = (p[axis] - low) / (high - low || 1) * long;
    }
    // Letters run from left to right, so A is always on the left edge.
    this.nodes = spots.sort((p, q) => p.x - q.x).map((p, i) => ({ ...p, name: String.fromCharCode(65 + i) }));
    this.aspect = aspect;

    // Join two nodes when no third one sits in the circle between them. That never leaves a node stranded.
    this.edges = [];
    for (let u = 0; u < count; u++) for (let v = u + 1; v < count; v++) {
      const [p, q] = [this.nodes[u], this.nodes[v]], middle = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
      if (this.nodes.every((r, i) => i === u || i === v || gap(r, middle) >= gap(p, q) / 2)) this.edges.push([u, v]);
    }
    this.next = this.nodes.map((_, i) => this.edges.filter(e => e.includes(i)).map(([u, v]) => (u === i ? v : u)).sort((p, q) => p - q));
  }

  /* Rounding a road up and a straight line down means the A* guess is never too high. */
  cost(u, v) { return Math.max(1, Math.ceil(gap(this.nodes[u], this.nodes[v]) * SCALE)); }
  far(u, v) { return Math.floor(gap(this.nodes[u], this.nodes[v]) * SCALE); }
  name(i) { return this.nodes[i].name; }
}
