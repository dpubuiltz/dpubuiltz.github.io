"""Runs the Python that the page shows, notes every line it executes, and compares that with the page's own steps."""
import json, sys
from collections import deque

def plain(v):
    if isinstance(v, (set, frozenset)): return {"set": sorted(v)}
    if isinstance(v, (list, tuple, deque)): return [plain(x) for x in v]
    if isinstance(v, dict): return {str(k): plain(x) for k, x in v.items()}
    return v

def trace(code, name, args):
    events, waiting = [], {}
    def snap(frame):
        seen, f = {k: plain(v) for k, v in frame.f_locals.items() if not callable(v)}, frame
        calls = []
        while f and f.f_code.co_filename == "<page>":
            if "node" in f.f_locals: calls.append(f.f_locals["node"])
            f = f.f_back
        seen["call stack"] = calls[::-1]
        return seen
    def watch(frame, event, arg):
        if frame.f_code.co_filename != "<page>": return None
        last = waiting.pop(frame, None)
        if last: last["after"] = snap(frame)
        # Python does not always announce the line of a final return, so count the return itself.
        if event == "return" and last and last["line"] != frame.f_lineno:
            events.append({"line": frame.f_lineno, "after": snap(frame)})
        if event == "line":
            e = {"line": frame.f_lineno}
            events.append(e); waiting[frame] = e
        return watch
    space = {}
    exec(compile(code, "<page>", "exec"), space)
    sys.settrace(watch)
    try: result = space[name](*args)
    finally: sys.settrace(None)
    return events, plain(result)

bad = 0
for case in json.load(sys.stdin):
    events, result = trace(case["code"], case["name"], case["args"] if not case.get("seen") else case["args"] + [set()])
    steps = [s for s in case["steps"] if s["line"]]
    lines = {s["line"] for s in steps}
    events = [e for e in events if e["line"] in lines]
    why = None
    if [e["line"] for e in events] != [s["line"] for s in steps]:
        why = f"lines differ: python ran {[e['line'] for e in events][:30]}, page shows {[s['line'] for s in steps][:30]}"
    else:
        for n, (e, s) in enumerate(zip(events, steps)):
            for key, value in s["vars"].items():
                if e["after"].get(key) != value: why = f"step {n}, line {s['line']}: {key} is {e['after'].get(key)} in python, {value} on the page"; break
            if why: break
            if "a" in s and [x for i, x in enumerate(e["after"]["a"]) if i != s["gap"]] != [x for i, x in enumerate(s["a"]) if i != s["gap"]]:
                why = f"step {n}, line {s['line']}: the list is {e['after']['a']} in python, {s['a']} on the page"; break
    if not why and "result" in case and result != case["result"]: why = f"returned {result}, expected {case['result']}"
    if why:
        bad += 1
        if bad < 6: print("FAIL", case["name"], json.dumps(case["args"])[:160], why)
print(json.dumps({"bad": bad}))
