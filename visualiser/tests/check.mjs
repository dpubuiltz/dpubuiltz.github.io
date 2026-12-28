// node visualiser/tests/check.mjs
// Checks that the algorithms are right, and that every step on the page matches a real Python run.
import { spawnSync } from 'node:child_process';
import { ALGORITHMS as A } from '../algorithms.js';
import { Graph, randomFrom } from '../graph.js';

const random = randomFrom(2026), int = (lo, hi) => lo + Math.floor(random() * (hi - lo + 1)), cases = [];
let checks = 0;
const ok = (truth, what) => { checks++; if (!truth) { console.error('FAIL', what); process.exitCode = 1; } };
const pack = v => v instanceof Set ? { set: [...v].sort() } : Array.isArray(v) ? v.map(pack) : v;
const same = (p, q) => JSON.stringify(p) === JSON.stringify(q);
const send = (id, args, steps, more = {}, values) => cases.push({
  code: A[id].code, name: A[id].code.match(/def (\w+)/)[1], args, ...more,
  steps: steps.map(s => ({ line: s.line, vars: Object.fromEntries(Object.entries(s.vars).map(([k, v]) => [k, pack(v)])), ...(values && !s.shelf && id !== 'merge' ? { a: s.order.map(i => values[i]), gap: s.held ?? -1 } : {}) }))
});

const lists = [[2, 1], [1, 2], [5, 5, 5, 5], [3, 2, 1], [-4, 0, 9, -4, 7]];
for (let k = 0; k < 40; k++) { const n = int(2, 18), top = k % 4 ? 99 : 4; lists.push(Array.from({ length: n }, () => int(k % 5 ? 1 : -50, top))); }
for (const list of lists) {
  const sorted = [...list].sort((p, q) => p - q);
  for (const id of Object.keys(A).filter(id => A[id].group === 'sort')) {
    const steps = A[id].run(list), end = steps.at(-1);
    ok(same(end.order.map(i => list[i]), sorted), `${id} sorts ${list}`);
    ok(end.done.length === list.length, `${id} marks everything as sorted`);
    ok(steps.every(s => new Set(s.order).size === list.length), `${id} never loses a value`);
    ok(steps.every(s => s.line <= A[id].code.split('\n').length && s.say), `${id} has a line and a sentence for every step`);
    const args = id === 'quick' ? [list, 0, list.length - 1] : [list];
    send(id, args, steps, id === 'quick' ? {} : { result: sorted }, list);
  }
  const race = A.race.run(list);
  ok(race.lanes.every(l => same(l.steps.at(-1).order.map(i => list[i]), sorted)), 'every racer ends up sorted');
  for (const target of [list[int(0, list.length - 1)], 1000]) {
    send('linear', [list, target], A.linear.run(list, target), { result: list.indexOf(target) }, list);
    const steps = A.binary.run(sorted, target), at = steps.at(-1).vars.mid;
    ok(target === 1000 ? steps.at(-1).line === 11 : sorted[at] === target, `binary search finds ${target}`);
    send('binary', [sorted, target], steps, {}, sorted);
  }
}

let guided = 0, blind = 0;
for (let k = 0; k < 50; k++) {
  const n = int(4, 26), g = new Graph(n, int(8, 24) / 10, random), start = int(0, n - 1), goal = (start + int(1, n - 1)) % n, N = i => g.name(i);
  const all = Array.from({ length: n }, (_, u) => Array.from({ length: n }, (_, v) => u === v ? 0 : g.next[u].includes(v) ? g.cost(u, v) : Infinity));
  const hop = all.map(r => r.map(x => x && x < Infinity ? 1 : x));
  for (const d of [all, hop]) for (let m = 0; m < n; m++) for (let u = 0; u < n; u++) for (let v = 0; v < n; v++) d[u][v] = Math.min(d[u][v], d[u][m] + d[m][v]);
  ok(all.flat().every(Number.isFinite), 'the graph is in one piece');
  const roads = Object.fromEntries(g.nodes.map((p, u) => [p.name, g.next[u].map(N)]));
  const priced = Object.fromEntries(g.nodes.map((p, u) => [p.name, g.next[u].map(v => [N(v), g.cost(u, v)])]));

  const bfs = A.bfs.run(g, start);
  ok(g.nodes.every((_, i) => bfs.at(-1).label[i] === hop[start][i]), 'BFS counts the fewest hops');
  send('bfs', [roads, N(start)], bfs);
  const dfs = A.dfs.run(g, start);
  ok(dfs.at(-1).visited === n && dfs.at(-1).tree.length === n - 1, 'DFS reaches every node');
  send('dfs', [roads, N(start)], dfs, { seen: true });
  for (const id of ['dijkstra', 'astar']) {
    const steps = A[id].run(g, start, goal), { path, visited } = steps.at(-1);
    const length = path.slice(1).reduce((sum, v, i) => sum + g.cost(path[i], v), 0);
    ok(length === all[start][goal], `${id} finds the shortest way (${length} against ${all[start][goal]})`);
    ok(path[0] === start && path.at(-1) === goal, `${id} goes from start to goal`);
    if (id === 'astar') guided += visited; else blind += visited;
    send(id, [priced, N(start), N(goal), ...(id === 'astar' ? [Object.fromEntries(g.nodes.map((p, i) => [p.name, g.far(i, goal)]))] : [])], steps);
  }
}
ok(guided < blind, 'A* visits fewer nodes than Dijkstra overall');

const py = spawnSync('python3', [new URL('check.py', import.meta.url).pathname.replaceAll('%20', ' ')], { input: JSON.stringify(cases), encoding: 'utf8', maxBuffer: 1e8 });
process.stdout.write(py.stdout.replace(/\{"bad": \d+\}\s*$/, '')); process.stderr.write(py.stderr);
const { bad } = JSON.parse(py.stdout.trim().split('\n').at(-1));
if (bad) process.exitCode = 1;
console.log(`${checks} checks on the results. ${cases.length} runs and ${cases.reduce((n, c) => n + c.steps.length, 0)} steps compared with real Python: ${bad ? bad + ' runs differ' : 'all match'}.`);
console.log(`A* visited ${guided} nodes where Dijkstra visited ${blind}.`);
