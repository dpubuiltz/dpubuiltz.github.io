# Algorithm visualiser

Watch sorting, searching and graph algorithms run one step at a time, next to the Python behind them.

**Open it: https://dpubuiltz.github.io/visualiser/**

- Six sorts, two searches, BFS, DFS, Dijkstra and A*, plus a race between the sorts
- Play it, step backwards and forwards, or jump anywhere in the run
- Type your own numbers. The link keeps them, for example [`#merge:5,2,3,1`](https://dpubuiltz.github.io/visualiser/#merge:5,2,3,1)
- Drag a node and the shortest route is worked out again as you move it

## How it works

| File | What it does |
|---|---|
| `algorithms.js` | Runs each algorithm for real and writes down every step: the line of Python, the variables, and what is being compared or moved |
| `graph.js` | Makes graphs that are always connected and never have crossing lines |
| `scenes.js` | Turns one step into bars, nodes and lines with a place and a colour |
| `stage.js` | Draws them with WebGL2. Items glide on springs, and the dust follows where each item was a moment ago |
| `app.js` | The page: controls, code view, dragging and links |

Because the steps are written down first, going backwards is as easy as going forwards.

## How it is checked

```
node visualiser/tests/check.mjs
```

This runs the Python on the page for real, notes every line it executes, and compares the line, the variables and the list with the steps on screen. It also checks the results: that lists end up sorted, that BFS counts the fewest hops, and that Dijkstra and A* find the shortest way.

Made with JavaScript and AI-assisted development. No libraries.
