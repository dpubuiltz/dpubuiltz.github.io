/*
  Every algorithm here really runs on the data it is given. As it goes it writes down each step:
  which line of the Python is running, what the variables hold, and which values it is looking at
  or moving. The page only plays those notes back, which is why it can step backwards too.

  tests/check.mjs runs the Python for real and compares it with these steps, line by line.

  In the sentences, [l:5] is a value being looked at, [m:5] one being moved, [d:5] one that is finished.
*/

const lit = v => `[l:${v}]`, hot = v => `[m:${v}]`, set = v => `[d:${v}]`;

/* ---------- lists ---------- */

function tape(values) {
  const a = values.map((value, id) => ({ id, value }));   // an id each, so equal numbers stay apart
  const steps = [], done = new Set(), total = { compares: 0, moves: 0 };
  return {
    a, steps, done, total,
    swap(i, j) { [a[i], a[j]] = [a[j], a[i]]; },
    note(line, say, more = {}) {
      if (more.look?.length) total.compares++;
      if (more.move?.length) total.moves++;
      steps.push({ line, say, look: [], move: [], vars: {}, point: {}, ...more, ...total, order: a.map(x => x.id), done: [...done] });
    },
    sorted(line, word) {
      a.forEach(x => done.add(x.id));
      this.note(line, `Sorted, with ${total.compares} comparisons and ${total.moves} ${word}.`);
      return steps;
    }
  };
}

const SORTS = {
  bubble: {
    name: 'Bubble sort', short: 'Bubble',
    idea: 'Compare neighbours, and swap them until nothing is out of order.',
    time: 'O(n²)', worst: 'O(n²)', memory: 'O(1)',
    practise: [1051, 'Height Checker', 'height-checker'],
    watch: ['end', 'j', 'swapped'],
    code: `def bubble_sort(a):
    for end in range(len(a) - 1, 0, -1):
        swapped = False
        for j in range(end):
            if a[j] > a[j + 1]:
                a[j], a[j + 1] = a[j + 1], a[j]
                swapped = True
        if not swapped:
            break
    return a`,
    run(values) {
      const t = tape(values), { a, note } = t;
      for (let end = a.length - 1; end > 0; end--) {
        let swapped = false;
        for (let j = 0; j < end; j++) {
          const x = a[j].value, y = a[j + 1].value, now = () => ({ vars: { end, j, swapped }, point: { j, end } });
          note(5, `Is ${lit(x)} bigger than ${lit(y)}? ${x > y ? 'Yes.' : 'No, so leave them.'}`, { look: [j, j + 1], ...now() });
          if (x <= y) continue;
          t.swap(j, j + 1);
          note(6, `Swap them, so ${hot(x)} moves right.`, { move: [j, j + 1], ...now() });
          swapped = true;
        }
        if (!swapped) {
          a.forEach(x => t.done.add(x.id));
          note(9, 'A whole pass without a swap means everything is in order, so stop early.', { vars: { end, swapped } });
          break;
        }
        t.done.add(a[end].id);
      }
      return t.sorted(10, 'swaps');
    }
  },

  insertion: {
    name: 'Insertion sort', short: 'Insertion',
    idea: 'Pick up the next value and slide it back to where it belongs, like sorting a hand of cards.',
    time: 'O(n²)', worst: 'O(n²)', memory: 'O(1)',
    practise: [147, 'Insertion Sort List', 'insertion-sort-list'],
    watch: ['i', 'j', 'value'],
    code: `def insertion_sort(a):
    for i in range(1, len(a)):
        value = a[i]
        j = i
        while j > 0 and a[j - 1] > value:
            a[j] = a[j - 1]
            j -= 1
        a[j] = value
    return a`,
    run(values) {
      const t = tape(values), { a, note } = t;
      for (let i = 1; i < a.length; i++) {
        const value = a[i].value;
        let j = i;
        const now = () => ({ vars: { i, value, j }, point: { i, j }, range: [0, i] });
        note(3, `Pick up ${hot(value)}.`, { held: i, vars: { i, value }, point: { i }, range: [0, i] });
        for (;;) {
          if (j === 0) { note(5, `Nothing is left of it, so ${hot(value)} goes first.`, { held: 0, ...now() }); break; }
          const x = a[j - 1].value;
          note(5, x > value ? `${lit(x)} is bigger than ${hot(value)}.` : `${lit(x)} is not bigger than ${hot(value)}, so stop here.`, { look: [j - 1], held: j, ...now() });
          if (x <= value) break;
          t.swap(j - 1, j);                             // on screen the gap moves left as the bigger value moves right
          note(6, `Slide ${lit(x)} one place to the right.`, { move: [j], held: j - 1, ...now() });
          j--;
        }
        note(8, `Put ${hot(value)} in the gap.`, { move: [j], ...now() });
      }
      return t.sorted(9, 'moves');
    }
  },

  selection: {
    name: 'Selection sort', short: 'Selection',
    idea: 'Find the smallest value that is left, and put it next in line.',
    time: 'O(n²)', worst: 'O(n²)', memory: 'O(1)',
    practise: [414, 'Third Maximum Number', 'third-maximum-number'],
    watch: ['i', 'j', 'low'],
    code: `def selection_sort(a):
    for i in range(len(a) - 1):
        low = i
        for j in range(i + 1, len(a)):
            if a[j] < a[low]:
                low = j
        a[i], a[low] = a[low], a[i]
    return a`,
    run(values) {
      const t = tape(values), { a, note } = t;
      for (let i = 0; i < a.length - 1; i++) {
        let low = i;
        note(3, `Start with ${hot(a[i].value)} as the smallest so far.`, { chosen: [i], vars: { i, low }, point: { i } });
        for (let j = i + 1; j < a.length; j++) {
          const x = a[j].value, best = a[low].value, now = () => ({ vars: { i, j, low }, point: { i, j }, chosen: [low] });
          note(5, `Is ${lit(x)} smaller than ${hot(best)}? ${x < best ? 'Yes.' : 'No.'}`, { look: [j], ...now() });
          if (x < best) { low = j; note(6, `${hot(x)} is the smallest so far.`, now()); }
        }
        const x = a[low].value, moved = low !== i;
        t.swap(i, low);
        t.done.add(a[i].id);
        note(7, moved ? `Nothing left is smaller, so ${hot(x)} goes next in line.` : `${hot(x)} is already in the right place.`, { move: moved ? [i, low] : [], vars: { i, low }, point: { i } });
      }
      return t.sorted(8, 'swaps');
    }
  },

  merge: {
    name: 'Merge sort', short: 'Merge',
    idea: 'Split the list down to single values, then join the pieces back together in order.',
    time: 'O(n log n)', worst: 'O(n log n)', memory: 'O(n)',
    practise: [148, 'Sort List', 'sort-list'],
    watch: ['left', 'right', 'merged', 'i', 'j'],
    code: `def merge_sort(a):
    if len(a) < 2:
        return a
    mid = len(a) // 2
    left = merge_sort(a[:mid])
    right = merge_sort(a[mid:])
    merged = []
    i = j = 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            merged.append(left[i])
            i += 1
        else:
            merged.append(right[j])
            j += 1
    return merged + left[i:] + right[j:]`,
    run(values) {
      const t = tape(values), { a, note } = t, plain = list => list.map(x => x.value);
      const sort = (from, to) => {
        if (to - from < 2) return;
        const mid = from + ((to - from) >> 1), range = [from, to - 1];
        note(4, `Split these ${to - from} into ${mid - from} and ${to - mid}.`, { range, split: mid, vars: { mid: mid - from } });
        sort(from, mid);
        sort(mid, to);
        const left = a.slice(from, mid), right = a.slice(mid, to), merged = [];
        let i = 0, j = 0;
        const now = () => ({
          range, split: mid, shelf: merged.map(x => x.id), shelfAt: from, point: { i: from + i, j: mid + j },
          vars: { left: plain(left), right: plain(right), merged: plain(merged), i, j }
        });
        while (i < left.length && j < right.length) {
          const x = left[i], y = right[j], first = x.value <= y.value;
          note(10, `Which is smaller, ${lit(x.value)} or ${lit(y.value)}?`, { look: [from + i, mid + j], ...now() });
          merged.push(first ? x : y);
          note(first ? 11 : 14, `${hot((first ? x : y).value)} goes next.`, { move: [first ? from + i : mid + j], ...now() });
          first ? i++ : j++;
        }
        const rest = now();
        a.splice(from, to - from, ...merged, ...left.slice(i), ...right.slice(j));
        if (to - from === a.length) a.forEach(x => t.done.add(x.id));
        note(16, 'What is left over is already in order, so it goes on the end.', { range, split: 0, vars: rest.vars });
      };
      sort(0, a.length);
      return t.sorted(0, 'moves');
    }
  },

  quick: {
    name: 'Quick sort', short: 'Quick',
    idea: 'Pick one value as the pivot, move everything smaller to its left, then do the same on each side.',
    time: 'O(n log n)', worst: 'O(n²)', memory: 'O(log n)',
    practise: [215, 'Kth Largest Element in an Array', 'kth-largest-element-in-an-array'],
    watch: ['lo', 'hi', 'pivot', 'i', 'j'],
    code: `def quick_sort(a, lo, hi):
    if lo >= hi:
        return
    pivot = a[hi]
    i = lo
    for j in range(lo, hi):
        if a[j] < pivot:
            a[i], a[j] = a[j], a[i]
            i += 1
    a[i], a[hi] = a[hi], a[i]
    quick_sort(a, lo, i - 1)
    quick_sort(a, i + 1, hi)`,
    run(values) {
      const t = tape(values), { a, note } = t;
      const sort = (lo, hi) => {
        if (lo >= hi) { if (lo === hi) t.done.add(a[lo].id); return; }
        const pivot = a[hi].value, here = { range: [lo, hi], level: pivot };
        let i = lo;
        note(4, `Take the last value, ${hot(pivot)}, as the pivot.`, { ...here, chosen: [hi], vars: { lo, hi, pivot } });
        for (let j = lo; j < hi; j++) {
          const x = a[j].value, now = () => ({ ...here, chosen: [hi], vars: { lo, hi, pivot, i, j }, point: { i, j } });
          note(7, x < pivot ? `${lit(x)} is smaller than the pivot, so it belongs on the left.` : `${lit(x)} is not smaller than the pivot, so it can stay.`, { look: [j], ...now() });
          if (x >= pivot) continue;
          const moved = i !== j, y = a[i].value;
          t.swap(i, j);
          note(8, moved ? `Swap ${hot(x)} with ${hot(y)}.` : `${hot(x)} is already on the left.`, { move: moved ? [i, j] : [], ...now() });
          i++;
        }
        const moved = i !== hi;
        t.swap(i, hi);
        t.done.add(a[i].id);
        note(10, `Put the pivot between the two sides. ${set(pivot)} is now in its final place.`, { ...here, move: moved ? [i, hi] : [], vars: { lo, hi, pivot, i } });
        sort(lo, i - 1);
        sort(i + 1, hi);
      };
      sort(0, a.length - 1);
      return t.sorted(0, 'swaps');
    }
  },

  heap: {
    name: 'Heap sort', short: 'Heap',
    idea: 'Arrange the values as a tree with the biggest on top, then keep taking the top one off.',
    time: 'O(n log n)', worst: 'O(n log n)', memory: 'O(1)',
    practise: [1046, 'Last Stone Weight', 'last-stone-weight'],
    watch: ['end', 'n', 'i', 'child'],
    code: `def heap_sort(a):
    n = len(a)
    for i in range(n // 2 - 1, -1, -1):
        sift_down(a, i, n)
    for end in range(n - 1, 0, -1):
        a[0], a[end] = a[end], a[0]
        sift_down(a, 0, end)
    return a

def sift_down(a, i, n):
    while 2 * i + 1 < n:
        child = 2 * i + 1
        if child + 1 < n and a[child + 1] > a[child]:
            child += 1
        if a[i] >= a[child]:
            return
        a[i], a[child] = a[child], a[i]
        i = child`,
    run(values) {
      const t = tape(values), { a, note } = t, size = a.length;
      const sift = (i, n) => {
        while (2 * i + 1 < n) {
          let child = 2 * i + 1;
          const top = a[i].value, two = child + 1 < n, right = two && a[child + 1].value > a[child].value;
          const now = () => ({ heap: n, vars: { i, n, child }, point: { i, child } });
          note(13, two ? `${lit(a[right ? child + 1 : child].value)} is the bigger of the two values under ${hot(top)}.` : `There is only one value under ${hot(top)}.`, { look: two ? [child, child + 1] : [], chosen: [i], ...now() });
          if (right) child++;
          const x = a[child].value;
          note(15, top >= x ? `${hot(top)} is not smaller than ${lit(x)}, so it can stay on top.` : `${hot(top)} is smaller than ${lit(x)}.`, { look: [child], chosen: [i], ...now() });
          if (top >= x) return;
          t.swap(i, child);
          note(17, `Swap them, so the bigger one is on top.`, { move: [i, child], ...now() });
          i = child;
        }
      };
      for (let i = (size >> 1) - 1; i >= 0; i--) sift(i, size);
      for (let end = size - 1; end > 0; end--) {
        const x = a[0].value;
        t.swap(0, end);
        t.done.add(a[end].id);
        note(6, `The biggest value left is always on top. Move ${hot(x)} to the end.`, { move: [0, end], heap: end, vars: { n: size, end }, point: { end } });
        sift(0, end);
      }
      return t.sorted(8, 'swaps');
    }
  }
};

const SEARCHES = {
  linear: {
    name: 'Linear search', short: 'Linear',
    idea: 'Look at every value in turn until the right one shows up.',
    time: 'O(n)', worst: 'O(n)', memory: 'O(1)',
    practise: [2089, 'Find Target Indices After Sorting Array', 'find-target-indices-after-sorting-array'],
    watch: ['target', 'i'],
    code: `def linear_search(a, target):
    for i in range(len(a)):
        if a[i] == target:
            return i
    return -1`,
    run(values, target) {
      const t = tape(values), { a, note } = t, here = { level: target };
      for (let i = 0; i < a.length; i++) {
        const x = a[i].value, now = { ...here, range: [i, a.length - 1], vars: { target, i }, point: { i } };
        note(3, `Is ${lit(x)} the one? ${x === target ? 'Yes.' : 'No.'}`, { look: [i], ...now });
        if (x !== target) continue;
        t.done.add(a[i].id);
        note(4, `Found ${set(target)} at index ${i}, after looking at ${i + 1} of ${a.length}.`, { ...now, range: [i, i] });
        return t.steps;
      }
      note(5, `${hot(target)} is not in the list, and it took all ${a.length} looks to be sure.`, { ...here, range: [-1, -1], vars: { target } });
      return t.steps;
    }
  },

  binary: {
    name: 'Binary search', short: 'Binary',
    idea: 'In a sorted list, look at the middle and throw half of what is left away. Repeat.',
    time: 'O(log n)', worst: 'O(log n)', memory: 'O(1)',
    practise: [704, 'Binary Search', 'binary-search'],
    watch: ['target', 'lo', 'hi', 'mid'],
    code: `def binary_search(a, target):
    lo, hi = 0, len(a) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if a[mid] == target:
            return mid
        if a[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1`,
    run(values, target) {
      const t = tape(values), { a, note } = t;
      let lo = 0, hi = a.length - 1, mid, looks = 0;
      const now = () => ({ level: target, range: [lo, hi], vars: { target, lo, hi, ...(mid === undefined ? {} : { mid }) }, point: { lo, hi, ...(mid === undefined ? {} : { mid }) } });
      note(2, `${hot(target)} could be anywhere, so all ${a.length} values are in play.`, now());
      while (lo <= hi) {
        mid = (lo + hi) >> 1;
        const x = a[mid].value;
        looks++;
        note(4, `The middle of what is left is ${lit(x)}.`, { chosen: [], glance: [mid], ...now() });
        note(5, `Is ${lit(x)} the one? ${x === target ? 'Yes.' : 'No.'}`, { look: [mid], ...now() });
        if (x === target) {
          t.done.add(a[mid].id);
          note(6, `Found ${set(target)} at index ${mid}, after looking at ${looks} of ${a.length}.`, { ...now(), range: [mid, mid] });
          return t.steps;
        }
        note(7, `${lit(x)} is too ${x < target ? 'small' : 'big'}.`, { look: [mid], ...now() });
        if (x < target) lo = mid + 1; else hi = mid - 1;
        note(x < target ? 8 : 10, `So throw away the middle and everything to the ${x < target ? 'left' : 'right'} of it.`, now());
      }
      note(11, `Nothing is left, so ${hot(target)} is not in the list.`, { ...now(), range: [-1, -1], point: {} });
      return t.steps;
    }
  }
};

/* ---------- graphs ---------- */

/* Python's heapq, ported exactly, so the list on screen matches the real one item for item. */
const before = (p, q) => p[0] - q[0] || (p[1] < q[1] ? -1 : 1);
function rise(heap, start, at) {
  const item = heap[at];
  while (at > start) {
    const up = (at - 1) >> 1;
    if (before(item, heap[up]) >= 0) break;
    heap[at] = heap[up];
    at = up;
  }
  heap[at] = item;
}
function heappush(heap, item) { heap.push(item); rise(heap, 0, heap.length - 1); }
function heappop(heap) {
  const last = heap.pop();
  if (!heap.length) return last;
  const top = heap[0];
  heap[0] = last;
  let at = 0, child = 1;
  while (child < heap.length) {
    if (child + 1 < heap.length && before(heap[child], heap[child + 1]) >= 0) child++;
    heap[at] = heap[child];
    at = child;
    child = 2 * at + 1;
  }
  heap[at] = last;
  rise(heap, 0, at);
  return top;
}

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/* Dijkstra and A* are the same walk. The only difference is what decides who goes next. */
function shortestPath(g, start, goal, guided) {
  const steps = [], dist = new Map([[start, 0]]), parent = new Map(), done = new Set(), N = i => g.name(i);
  const far = i => (guided ? g.far(i, goal) : 0), heap = [[far(start), N(start)]], at = Object.fromEntries(g.nodes.map((n, i) => [n.name, i]));
  const L = guided ? { start: 6, pop: 8, skip: 10, goal: 13, look: 16, push: 19, end: 20 } : { start: 6, pop: 8, skip: 10, goal: 13, look: 15, push: 18, end: 19 };
  let checked = 0;
  const label = i => (dist.has(i) ? (guided ? `${dist.get(i)} + ${far(i)}` : `${dist.get(i)}`) : '');
  const note = (line, say, more = {}) => steps.push({
    line, say, vars: {}, ...more, checked, visited: done.size, done: [...done],
    wait: [...new Set(heap.map(([, n]) => at[n]))].filter(i => !done.has(i)),
    tree: [...parent].map(([v, u]) => [u, v]), label: Object.fromEntries(g.nodes.map((_, i) => [i, label(i)]))
  });
  const copy = () => heap.map(x => [...x]);

  note(L.start, `Start at ${hot(N(start))}. The goal is ${set(N(goal))}.`, { node: start, vars: { heap: copy() } });
  while (heap.length) {
    const [first, name] = heappop(heap), node = at[name], base = guided ? { guess: first, node: name } : { d: first, node: name };
    const come = guided
      ? `${hot(name)} looks best: ${dist.get(node)} so far, and at least ${far(node)} to go.`
      : `${hot(name)} is the closest one waiting, ${first} away.`;
    note(L.pop, come, { node, vars: { ...base, heap: copy() } });
    if (done.has(node)) { note(L.skip, `${hot(name)} is already done, so skip it.`, { node, vars: { ...base, heap: copy() } }); continue; }
    done.add(node);
    if (node === goal) { note(L.goal, `${hot(name)} is the goal, so stop here.`, { node, vars: { ...base, heap: copy() } }); break; }
    for (const nxt of g.next[node]) {
      const cost = g.cost(node, nxt), total = dist.get(node) + cost, old = dist.get(nxt), better = old === undefined || total < old;
      const vars = () => ({ ...base, nxt: N(nxt), cost, ...(guided ? { new: total } : {}), heap: copy() });
      checked++;
      note(L.look, old === undefined ? `The way to ${lit(N(nxt))} is ${dist.get(node)} + ${cost} = ${total}.`
        : `The way to ${lit(N(nxt))} through ${hot(name)} is ${total}. ${better ? `That beats ${old}.` : `${old} is already as good.`}`, { node, edge: [node, nxt], vars: vars() });
      if (!better) continue;
      dist.set(nxt, total);
      parent.set(nxt, node);
      heappush(heap, [total + far(nxt), N(nxt)]);
      note(L.push, `Write down ${total} for ${lit(N(nxt))}.`, { node, edge: [node, nxt], fresh: nxt, vars: vars() });
    }
  }
  const path = [goal];
  while (path[0] !== start) path.unshift(parent.get(path[0]));
  note(L.end, `Shortest way: ${path.map(i => hot(N(i))).join(' ')}, ${dist.get(goal)} in all.`, { path, vars: {} });
  return steps;
}

const GRAPHS = {
  bfs: {
    name: 'Breadth-first search', short: 'BFS',
    idea: 'Visit everything one hop away, then two hops, then three, like a ripple.',
    time: 'O(V + E)', worst: 'O(V + E)', memory: 'O(V)',
    practise: [1091, 'Shortest Path in Binary Matrix', 'shortest-path-in-binary-matrix'],
    watch: ['node', 'nxt', 'queue'],
    code: `from collections import deque

def bfs(graph, start):
    hops = {start: 0}
    queue = deque([start])
    while queue:
        node = queue.popleft()
        for nxt in graph[node]:
            if nxt not in hops:
                hops[nxt] = hops[node] + 1
                queue.append(nxt)
    return hops`,
    run(g, start) {
      const steps = [], hops = new Map([[start, 0]]), queue = [start], done = [], tree = [], N = i => g.name(i);
      let checked = 0;
      const note = (line, say, more = {}) => steps.push({
        line, say, ...more, checked, visited: hops.size, done: [...done], wait: [...queue], tree: [...tree],
        label: Object.fromEntries([...hops]),
        vars: { ...more.vars, queue: queue.map(N), hops: Object.fromEntries([...hops].map(([i, h]) => [N(i), h])) }
      });
      note(5, `Start at ${hot(N(start))}, and put it in the queue.`);
      while (queue.length) {
        const node = queue.shift(), name = N(node);
        note(7, `Take ${hot(name)} from the front of the queue.`, { node, vars: { node: name } });
        for (const nxt of g.next[node]) {
          const vars = { node: name, nxt: N(nxt) }, seen = hops.has(nxt);
          checked++;
          note(9, seen ? `${lit(N(nxt))} was found earlier, so skip it.` : `${lit(N(nxt))} is new.`, { node, edge: [node, nxt], vars });
          if (seen) continue;
          hops.set(nxt, hops.get(node) + 1);
          queue.push(nxt);
          tree.push([node, nxt]);
          note(11, `${lit(N(nxt))} is ${plural(hops.get(nxt), 'hop')} from ${N(start)}. It joins the back of the queue.`, { node, edge: [node, nxt], fresh: nxt, vars });
        }
        done.push(node);
      }
      note(12, `Found all ${hops.size} nodes. The furthest is ${plural(Math.max(...hops.values()), 'hop')} away.`);
      return steps;
    }
  },

  dfs: {
    name: 'Depth-first search', short: 'DFS',
    idea: 'Follow one path as far as it goes, then back up and try the next.',
    time: 'O(V + E)', worst: 'O(V + E)', memory: 'O(V)',
    practise: [200, 'Number of Islands', 'number-of-islands'],
    watch: ['node', 'nxt', 'seen', 'call stack'],
    code: `def dfs(graph, node, seen):
    seen.add(node)
    for nxt in graph[node]:
        if nxt not in seen:
            dfs(graph, nxt, seen)
    return seen`,
    run(g, start) {
      const steps = [], seen = new Set(), done = [], tree = [], stack = [], N = i => g.name(i);
      let checked = 0;
      const note = (line, say, more) => steps.push({
        line, say, ...more, checked, visited: seen.size, done: [...done], wait: [...stack], tree: [...tree], label: {},
        vars: { ...more.vars, seen: new Set([...seen].map(N)), 'call stack': stack.map(N) }
      });
      const visit = node => {
        const name = N(node), above = stack.at(-1);
        stack.push(node);
        seen.add(node);
        note(2, above === undefined ? `Start at ${hot(name)}.` : `Go to ${hot(name)}.`, { node, vars: { node: name } });
        for (const nxt of g.next[node]) {
          const fresh = !seen.has(nxt);
          checked++;
          note(4, fresh ? `${lit(N(nxt))} is new, so follow it.` : `${lit(N(nxt))} has been visited.`, { node, edge: [node, nxt], vars: { node: name, nxt: N(nxt) } });
          if (fresh) { tree.push([node, nxt]); visit(nxt); }
        }
        done.push(node);
        note(6, above === undefined ? `Back at ${hot(name)}, and all ${seen.size} nodes have been visited.` : `Nothing new is left at ${hot(name)}, so go back to ${lit(N(above))}.`, { node, vars: { node: name } });
        stack.pop();
      };
      visit(start);
      return steps;
    }
  },

  dijkstra: {
    name: "Dijkstra's shortest path", short: 'Dijkstra',
    idea: 'Always continue from the closest place reached so far. The first time you reach the goal is the shortest way.',
    time: 'O(E log V)', worst: 'O(E log V)', memory: 'O(V + E)',
    practise: [743, 'Network Delay Time', 'network-delay-time'],
    watch: ['node', 'd', 'nxt', 'cost', 'heap'],
    code: `from heapq import heappop, heappush
from math import inf

def dijkstra(graph, start, goal):
    dist, parent, done = {start: 0}, {}, set()
    heap = [(0, start)]
    while heap:
        d, node = heappop(heap)
        if node in done:
            continue
        done.add(node)
        if node == goal:
            break
        for nxt, cost in graph[node]:
            if d + cost < dist.get(nxt, inf):
                dist[nxt] = d + cost
                parent[nxt] = node
                heappush(heap, (d + cost, nxt))
    return dist[goal], parent`,
    run: (g, start, goal) => shortestPath(g, start, goal, false)
  },

  astar: {
    name: 'A* search', short: 'A*',
    idea: 'Like Dijkstra, but it adds the straight-line distance still to go, so it heads for the goal.',
    time: 'O(E log V)', worst: 'O(E log V)', memory: 'O(V + E)',
    practise: [773, 'Sliding Puzzle', 'sliding-puzzle'],
    watch: ['node', 'guess', 'nxt', 'new', 'heap'],
    code: `from heapq import heappop, heappush
from math import inf

def a_star(graph, start, goal, far):
    dist, parent, done = {start: 0}, {}, set()
    heap = [(far[start], start)]
    while heap:
        guess, node = heappop(heap)
        if node in done:
            continue
        done.add(node)
        if node == goal:
            break
        for nxt, cost in graph[node]:
            new = dist[node] + cost
            if new < dist.get(nxt, inf):
                dist[nxt] = new
                parent[nxt] = node
                heappush(heap, (new + far[nxt], nxt))
    return dist[goal], parent`,
    run: (g, start, goal) => shortestPath(g, start, goal, true)
  }
};

/* ---------- the race ---------- */

const RACE = {
  name: 'Race', short: 'Race',
  idea: 'Six ways to sort the same numbers. Each one gets one comparison or one move at a time.',
  run(values) {
    const lanes = Object.entries(SORTS).map(([id, sort]) => {
      const all = sort.run(values), work = all.filter(s => s.look.length || s.move.length);
      const start = { ...all[0], look: [], move: [], chosen: [], held: undefined, range: undefined, level: undefined, heap: undefined, split: undefined, done: [], order: values.map((_, i) => i), point: {} };
      return { id, name: sort.short, steps: [start, ...work.slice(0, -1), all.at(-1)] };
    });
    const last = Math.max(...lanes.map(l => l.steps.length)) - 1, finish = lanes.map(l => l.steps.length - 1);
    const steps = Array.from({ length: last + 1 }, (_, k) => {
      const home = lanes.filter((l, i) => finish[i] === k && k).map(l => l.name);
      const out = finish.filter(f => f <= k).length;
      return { k, home, say: home.length ? `${home.map(set).join(' and ')} ${home.length > 1 ? 'finish' : 'finishes'} after ${k} steps.` : '', out };
    });
    // Keep the latest news on screen between finishes.
    let news = 'Same numbers, same speed. Who finishes first?';
    for (const s of steps) { if (s.say) news = s.say; s.say = news; }
    return Object.assign(steps, { lanes });
  }
};

const kind = (group, list) => Object.fromEntries(Object.entries(list).map(([id, x]) => [id, { id, group, ...x }]));
export const ALGORITHMS = { ...kind('sort', SORTS), race: { id: 'race', group: 'race', ...RACE }, ...kind('search', SEARCHES), ...kind('graph', GRAPHS) };
