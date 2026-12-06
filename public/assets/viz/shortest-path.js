// Single-source shortest paths (ICS 46 Lecture 18): Dijkstra's algorithm
// (an indexed min-priority queue keyed by distTo[], decrease-key on relax)
// and Bellman-Ford (relax every edge, pass after pass, stop early when a pass
// changes nothing; a change in pass V means a negative cycle) on an
// edge-weighted digraph, or an undirected graph read as two directed edges.
// Shows the graph with weights (edgeTo[] edges = shortest-path tree), the
// distTo[] / edgeTo[] table the exams ask for (every update kept, old values
// struck through), the priority queue or the pass number, and pathTo(t).
import { checkParams, tr } from "./_core.js";

const MAXV = 12, MAXE = 30;

export const meta = {
	name: "shortest-path",
	summary: "Dijkstra (indexed min-PQ, decrease-key) or Bellman-Ford (relax all edges per pass, early stop, negative-cycle check) from a source: distTo[] / edgeTo[] with every overwritten value struck through, shortest-path tree, pathTo(t).",
	groupLabel: { en: "step", zh: "步" },
	switch: { key: "algo", label: { en: "Algorithm", zh: "算法" }, options: [
		{ value: "dijkstra", label: { en: "Dijkstra", zh: "Dijkstra" } },
		{ value: "bellman-ford", label: { en: "Bellman-Ford", zh: "Bellman-Ford" } }
	] },
	params: {
		edges: { type: "string", default: "", desc: "Weighted edges \"0->1:1, 0->2:7\" (digraph) or \"0-1:1\" (undirected: both directions). Weights are integers, may be negative." },
		algo: { type: "enum", values: ["dijkstra", "bellman-ford"], default: "dijkstra", desc: "Dijkstra's algorithm or Bellman-Ford." },
		source: { type: "int", default: 0, min: 0, max: MAXV - 1, desc: "Start vertex s." },
		n: { type: "int", default: 0, min: 0, max: MAXV, desc: "Number of vertices (0 = largest vertex id + 1)." },
		names: { type: "string", default: "", desc: "Vertex labels in id order, \"A B C D\" (default: the ids)." },
		path: { type: "int", default: -1, min: -1, max: MAXV - 1, desc: "After the run, show pathTo(path) by following edgeTo[] back (-1 = none)." },
		detail: { type: "enum", values: ["edge", "pass"], default: "edge", desc: "Bellman-Ford: one step per edge relaxation, or one step per pass." },
		order: { type: "enum", values: ["vertex", "input"], default: "vertex", desc: "Bellman-Ford's edge order in each pass: vertex (for v = 0 … V−1, v's edges in input order) or input (the edge list as written, like relaxing a graph.txt line by line — the Lecture 18 activity's order)." },
		layout: { type: "string", default: "", desc: "Vertex positions \"0:2,0 1:0,2 …\" (column,row; decimals allowed). Default: a circle." },
		code: { type: "enum", values: ["cpp", "none"], default: "cpp", desc: "Code panel." }
	},
	example: { edges: "0->1:1, 0->2:7, 1->5:15, 1->3:9, 1->4:3, 2->4:4, 3->5:5, 3->4:10, 4->5:3", algo: "dijkstra", path: 5 }
};

function parseGraph(config) {
	if (!config.edges) return { error: "missing \"edges\"" };
	const parts = String(config.edges).split(/[,;]/).map(function(s) { return s.trim(); }).filter(Boolean);
	const shown = [], arcs = [];
	let maxId = -1, undirected = null;
	for (const p of parts) {
		const m = /^(\d+)\s*(->|-)\s*(\d+)\s*:\s*(-?\d+)$/.exec(p);
		if (!m) return { error: "\"edges\": can't read \"" + p + "\" (use 0->1:5, or 0-1:5 for an undirected edge)" };
		const v = Number(m[1]), w = Number(m[3]), x = Number(m[4]);
		const und = m[2] === "-";
		if (undirected === null) undirected = und;
		else if (undirected !== und) return { error: "\"edges\": mix of directed (->) and undirected (-) edges" };
		if (v >= MAXV || w >= MAXV) return { error: "\"edges\": vertex ids must be below " + MAXV };
		if (v === w) return { error: "\"edges\": self-loop " + p + " is not supported" };
		if (Math.abs(x) > 999) return { error: "\"edges\": weights must be between -999 and 999" };
		maxId = Math.max(maxId, v, w);
		shown.push([v, w, x]);
		arcs.push([v, w, x]);
		if (und) arcs.push([w, v, x]);
	}
	if (arcs.length > MAXE) return { error: "at most " + MAXE + " directed edges (an undirected edge counts twice)" };
	const n = config.n || maxId + 1;
	if (n < maxId + 1) return { error: "\"n\" = " + n + " but vertex " + maxId + " appears" };
	const adj = [];
	for (let v = 0; v < n; v++) adj.push([]);
	arcs.forEach(function(e, k) { adj[e[0]].push(k); });
	// Bellman-Ford's pass order: vertex by vertex, each vertex's edges in input order (for v = 0 … V−1, for e in adj(v)),
	// or the edge list exactly as written (order: "input").
	const order = [];
	if (config.order === "input") arcs.forEach(function(e, k) { order.push(k); });
	else for (let v = 0; v < n; v++) adj[v].forEach(function(k) { order.push(k); });
	return { n: n, arcs: arcs, shown: shown, adj: adj, order: order, undirected: !!undirected };
}

function parseLayout(text, n) {
	const pos = {};
	if (!text) {
		for (let v = 0; v < n; v++) {
			const a = (-90 + v * 360 / n) * Math.PI / 180;
			pos[v] = [2 + 2 * Math.cos(a), 2 + 2 * Math.sin(a)];
		}
		return { pos: pos };
	}
	for (const p of String(text).trim().split(/\s+/)) {
		const m = /^(\d+):(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/.exec(p);
		if (!m) return { error: "\"layout\": can't read \"" + p + "\" (use v:col,row)" };
		pos[Number(m[1])] = [Number(m[2]), Number(m[3])];
	}
	for (let v = 0; v < n; v++) if (!pos[v]) return parseLayout("", n);
	return { pos: pos };
}

function parseNames(text, n) {
	if (!text) return null;
	const names = String(text).trim().split(/\s+/);
	if (names.length !== n) return { error: "\"names\" has " + names.length + " labels for " + n + " vertices" };
	return names;
}

export function validate(config) {
	const errors = checkParams(meta.params, config);
	if (errors.length) return errors;
	const g = parseGraph(config);
	if (g.error) return [g.error];
	if ((config.source || 0) >= g.n) return ["\"source\" = " + config.source + " is not a vertex (0 … " + (g.n - 1) + ")"];
	if (config.path !== undefined && config.path >= g.n) return ["\"path\" = " + config.path + " is not a vertex"];
	const l = parseLayout(config.layout, g.n);
	if (l.error) return [l.error];
	const nm = parseNames(config.names, g.n);
	if (nm && nm.error) return [nm.error];
	return [];
}

const RELAX = [
	"void relax(const DirectedEdge& e) {",      // 1
	"    int v = e.from(), w = e.to();",        // 2
	"    double nd = distTo[v] + e.weight();",  // 3
	"    if (distTo[w] > nd) {",                // 4
	"        distTo[w] = nd;",                  // 5
	"        edgeTo[w] = e;",                   // 6
	"        if (pq.contains(w))  // Dijkstra", // 7
	"            pq.decreaseKey(w, nd);",       // 8
	"        else pq.insert(w, nd);",           // 9
	"    }",                                    // 10
	"}"                                         // 11
];
const DIJ = [
	"",                                         // 12
	"distTo[*] = INF;  distTo[s] = 0;",         // 13
	"pq.insert(s, 0);",                         // 14
	"while (!pq.isEmpty()) {",                  // 15
	"    int v = pq.delMin();",                 // 16
	"    for (const auto& e : G.adj(v))",       // 17
	"        relax(e);",                        // 18
	"}"                                         // 19
];
const BF = [
	"",                                         // 12
	"distTo[*] = INF;  distTo[s] = 0;",         // 13
	"for (int pass = 1; pass <= V; pass++) {",  // 14
	"    bool changed = false;",                // 15
	"    for (int v = 0; v < V; v++)",          // 16
	"        for (const auto& e : G.adj(v))",   // 17
	"            changed |= relax(e);",         // 18
	"    if (!changed) break;   // done early", // 19
	"    // a change in pass V: negative cycle",// 20
	"}"                                         // 21
];
const BF_RELAX = RELAX.slice(0, 6).concat(["        return true;", "    }", "    return false;", "}"]);
// BF relax: lines 1–6 same, 7 return true, 8 }, 9 return false, 10 }

export function code(config) {
	if (config.algo === "bellman-ford") return { cpp: BF_RELAX.concat(BF) };
	return { cpp: RELAX.concat(DIJ) };
}

export function legend(config) {
	const T = tr(config);
	return config.algo === "bellman-ford" ? [
		{ cls: "is-min", label: T("edge being relaxed", "正在松弛的边") },
		{ cls: "is-sorted", label: T("distTo[] known", "distTo[] 已知") },
		{ cls: "is-swap", label: T("just improved", "刚被更新") }
	] : [
		{ cls: "is-cmp", label: T("v (deleted from PQ)", "v（刚从 PQ 删除）") },
		{ cls: "is-min", label: T("edge being relaxed", "正在松弛的边") },
		{ cls: "is-swap", label: T("In the PQ", "在 PQ 中") },
		{ cls: "is-sorted", label: T("Done (distance final)", "已完成（距离确定）") }
	];
}

export const input = {
	key: "edges",
	label: { en: "Edges", zh: "边" },
	format: function(config) { return config.edges || ""; },
	parse: function(text) {
		const r = parseGraph({ edges: text });
		return r.error ? { error: r.error } : { value: text };
	},
	random: function() {
		const n = 5 + Math.floor(Math.random() * 2), es = [], seen = {};
		const add = function(a, b) { if (a === b || seen[a + ">" + b] || seen[b + ">" + a]) return; seen[a + ">" + b] = 1; es.push(a + "->" + b + ":" + (1 + Math.floor(Math.random() * 9))); };
		for (let v = 1; v < n; v++) add(Math.floor(Math.random() * v), v);
		for (let k = 0; k < 4; k++) add(Math.floor(Math.random() * n), Math.floor(Math.random() * n));
		return es.join(", ");
	}
};

function fmt(x) { return x === Infinity ? "∞" : String(x); }

export function steps(config) {
	const T = tr(config);
	const g = parseGraph(config);
	const n = g.n, arcs = g.arcs, s = config.source || 0;
	const nm = parseNames(config.names, n);
	const L = function(v) { return nm ? nm[v] : String(v); };
	const E = function(k) { return L(arcs[k][0]) + "→" + L(arcs[k][1]); };
	const bf = config.algo === "bellman-ford";
	const byPass = bf && config.detail === "pass";
	const dist = [], edgeTo = [], dHist = [], eHist = [], state = [];
	for (let v = 0; v < n; v++) { dist.push(Infinity); edgeTo.push(-1); dHist.push([]); eHist.push([]); state.push(""); }
	dist[s] = 0; dHist[s].push("0"); eHist[s].push("–");
	const pq = {}; // vertex -> key (Dijkstra)
	const frames = [];
	const pos = parseLayout(config.layout, n).pos;
	let group = 0, pass = 0;
	const pqList = function() {
		return Object.keys(pq).map(Number).sort(function(a, b) { return pq[a] - pq[b] || a - b; }).map(function(v) { return L(v) + ":" + fmt(pq[v]); });
	};
	const off = bf ? 10 : 11; // lines before the driver
	const snap = function(f) {
		frames.push({
			group: group, msg: f.msg, lines: f.lines || [],
			n: n, pos: pos, arcs: arcs, shown: g.shown, undirected: g.undirected, names: nm,
			cur: f.cur === undefined ? -1 : f.cur, arc: f.arc === undefined ? -1 : f.arc,
			state: state.slice(), dist: dist.slice(), edgeTo: edgeTo.slice(),
			dHist: dHist.map(function(h) { return h.slice(); }), eHist: eHist.map(function(h) { return h.slice(); }),
			changed: f.changed === undefined ? -1 : f.changed, path: f.path || null, bf: bf,
			list: bf ? null : pqList(), pass: pass,
			ui: { v: "v", dist: "distTo[]", edge: "edgeTo[]", pq: T("PQ (vertex:key, smallest first)", "PQ（顶点:键，从小到大）"), pass: T("pass", "第几轮"), empty: T("empty", "空") },
			vars: bf ? [["s", L(s)], [T("pass", "轮"), pass ? String(pass) : "—"], ["e", f.arc === undefined || f.arc < 0 ? "—" : E(f.arc)]]
				: [["s", L(s)], ["v", f.cur === undefined || f.cur < 0 ? "—" : L(f.cur)], ["e", f.arc === undefined || f.arc < 0 ? "—" : E(f.arc)], ["pq", pqList().join(" ") || "—"]]
		});
	};
	// relax arc k; returns true when distTo[w] improved
	const relax = function(k) {
		const v = arcs[k][0], w = arcs[k][1], x = arcs[k][2];
		if (dist[v] === Infinity) return { improved: false, msg: T("distTo[" + L(v) + "] = ∞, so " + E(k) + " can't help yet.", "distTo[" + L(v) + "] = ∞，所以 " + E(k) + " 暂时没用。") };
		const nd = dist[v] + x;
		if (dist[w] > nd) {
			const old = dist[w];
			dist[w] = nd; edgeTo[w] = k; dHist[w].push(fmt(nd)); if (eHist[w][eHist[w].length - 1] !== E(k)) eHist[w].push(E(k));
			return { improved: true, w: w, msg: T("Relax " + E(k) + " (weight " + x + "): distTo[" + L(v) + "] + " + x + " = " + nd + " < " + fmt(old) + " → distTo[" + L(w) + "] = " + nd + ", edgeTo[" + L(w) + "] = " + E(k) + (old === Infinity ? "." : " (cross out " + old + ")."),
				"松弛 " + E(k) + "（权重 " + x + "）：distTo[" + L(v) + "] + " + x + " = " + nd + " < " + fmt(old) + " → distTo[" + L(w) + "] = " + nd + "，edgeTo[" + L(w) + "] = " + E(k) + (old === Infinity ? "。" : "（划掉 " + old + "）。")) };
		}
		return { improved: false, w: w, msg: T("Relax " + E(k) + " (weight " + x + "): " + dist[v] + " + " + x + " = " + nd + " is not < distTo[" + L(w) + "] = " + fmt(dist[w]) + " — no change.", "松弛 " + E(k) + "（权重 " + x + "）：" + dist[v] + " + " + x + " = " + nd + " 不小于 distTo[" + L(w) + "] = " + fmt(dist[w]) + "——不变。") };
	};
	const neg = arcs.some(function(e) { return e[2] < 0; });
	snap({ lines: bf ? [off + 2] : [off + 2, off + 3], msg: T("Start: distTo[" + L(s) + "] = 0, every other distTo[] = ∞, edgeTo[] empty." + (g.undirected ? " Undirected graph: each edge v-w is relaxed as v→w and as w→v." : "") + (bf ? "" : " Insert " + L(s) + " into the min-PQ with key 0.") + (!bf && neg ? " ⚠ This graph has a negative edge: Dijkstra's answer may be wrong." : ""),
		"开始：distTo[" + L(s) + "] = 0，其余 distTo[] = ∞，edgeTo[] 为空。" + (g.undirected ? "无向图：每条边 v-w 按 v→w 和 w→v 各松弛一次。" : "") + (bf ? "" : "把 " + L(s) + " 以键 0 插入最小 PQ。") + (!bf && neg ? "⚠ 图中有负权边：Dijkstra 的结果可能是错的。" : "")) });
	if (!bf) {
		pq[s] = 0; state[s] = "swap";
		while (Object.keys(pq).length) {
			const v = Object.keys(pq).map(Number).sort(function(a, b) { return pq[a] - pq[b] || a - b; })[0];
			delete pq[v];
			group++;
			state[v] = "cmp";
			const outs = g.adj[v];
			snap({ cur: v, lines: [off + 5], msg: T("delMin() → " + L(v) + " (distTo = " + dist[v] + "). Its distance is now final. Relax its " + outs.length + " outgoing edge" + (outs.length === 1 ? "" : "s") + (outs.length ? ": " + outs.map(E).join(", ") : "") + ".",
				"delMin() → " + L(v) + "（distTo = " + dist[v] + "）。它的距离已经确定。松弛它的 " + outs.length + " 条出边" + (outs.length ? "：" + outs.map(E).join("、") : "") + "。") });
			for (const k of outs) {
				const w = arcs[k][1];
				const had = pq[w] !== undefined;
				const r = relax(k);
				let extra = "";
				if (r.improved) {
					if (state[w] === "sorted") extra = T(" (" + L(w) + " was already deleted — only a negative edge can do this.)", "（" + L(w) + " 已经出队——只有负权边才会这样。）");
					else { pq[w] = dist[w]; state[w] = "swap"; extra = had ? T(" decreaseKey(" + L(w) + ", " + dist[w] + ").", " decreaseKey(" + L(w) + ", " + dist[w] + ")。") : T(" insert(" + L(w) + ", " + dist[w] + ").", " insert(" + L(w) + ", " + dist[w] + ")。"); }
				}
				snap({ cur: v, arc: k, changed: r.improved ? w : -1, lines: r.improved ? (had ? [3, 4, 5, 6, 7, 8] : [3, 4, 5, 6, 9]) : [3, 4], msg: r.msg + extra });
			}
			state[v] = "sorted";
		}
		group++;
		snap({ lines: [off + 4], msg: T("The PQ is empty: Dijkstra is done. Each vertex was deleted once, in order of distance; every edge was relaxed once.", "PQ 为空：Dijkstra 结束。每个顶点按距离顺序各出队一次，每条边各松弛一次。") });
	} else {
		state[s] = "sorted";
		let negCycle = false;
		for (pass = 1; pass <= n; pass++) {
			group++;
			let changed = false;
			const updates = [];
			snap({ lines: [off + 3, off + 4], msg: T("Pass " + pass + ": relax all " + arcs.length + " edges in order " + g.order.map(E).join(", ") + ".", "第 " + pass + " 轮：按顺序松弛全部 " + arcs.length + " 条边：" + g.order.map(E).join("、") + "。") });
			for (const k of g.order) {
				const r = relax(k);
				if (r.improved) { changed = true; state[r.w] = "swap"; updates.push(L(r.w) + "=" + dist[r.w]); }
				if (!byPass) {
					snap({ arc: k, changed: r.improved ? r.w : -1, lines: r.improved ? [1, 2, 3, 4, 5, 6, 7] : [1, 2, 3, 4, 9], msg: T("Pass " + pass + ": ", "第 " + pass + " 轮：") + r.msg });
					if (r.improved) state[r.w] = "sorted";
				}
			}
			for (let v = 0; v < n; v++) if (state[v] === "swap" || dist[v] !== Infinity) state[v] = "sorted";
			if (byPass) snap({ lines: [off + 5, off + 6, off + 7], msg: T("End of pass " + pass + ": " + (updates.length ? "updated " + updates.join(", ") + "." : "no change."), "第 " + pass + " 轮结束：" + (updates.length ? "更新了 " + updates.join("、") + "。" : "没有变化。")) });
			if (!changed) {
				snap({ lines: [off + 8], msg: T("Pass " + pass + " changed nothing: every distTo[] is final, stop early (" + pass + " of at most " + n + " passes).", "第 " + pass + " 轮没有任何变化：所有 distTo[] 都已确定，提前结束（最多 " + n + " 轮，用了 " + pass + " 轮）。") });
				break;
			}
			if (pass === n) {
				negCycle = true;
				snap({ lines: [off + 9], msg: T("Pass " + n + " (= V) still changed a distance. A simple path has at most V − 1 = " + (n - 1) + " edges, so this means a negative cycle is reachable from " + L(s) + ": there are no shortest paths (they can be made arbitrarily short).", "第 " + n + " 轮（= V）仍然改变了距离。简单路径最多 V − 1 = " + (n - 1) + " 条边，所以说明从 " + L(s) + " 可达一个负环：最短路径不存在（可以无限变短）。") });
			}
		}
		pass = Math.min(pass, n);
		if (negCycle) return frames;
	}
	group++;
	const fin = [];
	for (let v = 0; v < n; v++) fin.push(L(v) + "=" + fmt(dist[v]));
	snap({ lines: [], msg: T("Final distTo[]: " + fin.join(", ") + ". The edgeTo[] edges form the shortest-path tree (thick).", "最终 distTo[]：" + fin.join("、") + "。edgeTo[] 的边组成最短路径树（粗线）。") });
	const t = config.path === undefined ? -1 : config.path;
	if (t >= 0) {
		if (dist[t] === Infinity) snap({ lines: [], msg: T(L(t) + " is unreachable from " + L(s) + ".", "从 " + L(s) + " 无法到达 " + L(t) + "。") });
		else {
			const path = [];
			const hops = [];
			for (let x = t; x !== s; x = arcs[edgeTo[x]][0]) { path.unshift(x); hops.push("edgeTo[" + L(x) + "] = " + E(edgeTo[x])); }
			path.unshift(s);
			snap({ path: path, lines: [], msg: T("pathTo(" + L(t) + "): follow edgeTo[] back — " + (hops.join(", ") || L(t) + " is s") + ". Path " + path.map(L).join(" → ") + ", length " + dist[t] + ".", "pathTo(" + L(t) + ")：沿 edgeTo[] 往回走——" + (hops.join("，") || L(t) + " 就是 s") + "。路径 " + path.map(L).join(" → ") + "，长度 " + dist[t] + "。") });
		}
	}
	return frames;
}

const STYLE = `
.vz-sp { display: flex; flex-wrap: wrap; gap: 0.8rem 1.2rem; align-items: flex-start; justify-content: center; }
.vz-sp svg { max-width: 100%; height: auto; }
.vz-sp .sp-edge { stroke: var(--vz-border); stroke-width: 2; fill: none; }
.vz-sp.is-fig .sp-edge { stroke: var(--vz-muted); }
.vz-sp .sp-edge.is-tree { stroke: var(--vz-muted); stroke-width: 3.5; }
.vz-sp .sp-edge.is-chk { stroke: var(--vz-min-bd); stroke-width: 4; }
.vz-sp .sp-edge.is-path { stroke: var(--vz-sorted-fg); stroke-width: 4.5; }
.vz-sp .sp-w { fill: var(--vz-ink); font: 600 12px system-ui, sans-serif; text-anchor: middle; dominant-baseline: central; paint-order: stroke; stroke: var(--vz-surface); stroke-width: 4px; }
.vz-sp .sp-w.is-neg { fill: var(--vz-red, #c0392b); }
.vz-sp .sp-node circle { fill: var(--vz-surface); stroke: var(--vz-ink); stroke-width: 1.5; transition: fill var(--vz-t, .3s), stroke var(--vz-t, .3s); }
.vz-sp .sp-node.is-swap circle { fill: var(--vz-swap-bg); stroke: var(--vz-swap-bd); stroke-width: 2.5; }
.vz-sp .sp-node.is-sorted circle { fill: var(--vz-sorted-bg); stroke: var(--vz-sorted-bd); stroke-width: 2; }
.vz-sp .sp-node.is-new circle { fill: var(--vz-min-bg); stroke: var(--vz-min-bd); stroke-width: 3; }
.vz-sp .sp-node.is-cmp circle { stroke: var(--vz-cmp-bd); stroke-width: 4; }
.vz-sp .sp-node text { fill: var(--vz-ink); font: 700 14px system-ui, sans-serif; text-anchor: middle; dominant-baseline: central; }
.vz-sp .sp-side { display: flex; flex-direction: column; gap: 0.55rem; min-width: 0; max-width: 100%; overflow-x: auto; }
.vz-sp table { border-collapse: collapse; font: 0.8rem/1.3 "Consolas", "Menlo", monospace; }
.vz-sp th { font: 600 0.76rem/1.2 system-ui, sans-serif; color: var(--vz-muted); padding: 0.12rem 0.5rem; text-align: left; }
.vz-sp td { padding: 0.12rem 0.5rem; text-align: left; border-top: 1px solid var(--vz-border); white-space: nowrap; }
.vz-sp td s { color: var(--vz-muted); margin-right: 0.35em; }
.vz-sp td b.is-new { color: var(--vz-blue); }
.vz-sp tr.is-cmp td:first-child { box-shadow: inset 3px 0 0 var(--vz-cmp-bd); font-weight: 700; }
.vz-sp .sp-list { font: 0.8rem/1.3 system-ui, sans-serif; color: var(--vz-muted); }
.vz-sp .sp-list span { display: inline-block; margin: 0.15rem 0.12rem 0 0; padding: 0.1rem 0.35rem; border: 1.5px solid var(--vz-swap-bd); background: var(--vz-swap-bg); color: var(--vz-swap-fg); border-radius: 0.3rem; font: 700 0.82rem "Consolas", "Menlo", monospace; }
`;

function ensureStyle() {
	if (document.getElementById("viz-shortest-path-style")) return;
	const st = document.createElement("style");
	st.id = "viz-shortest-path-style";
	st.textContent = STYLE;
	document.head.appendChild(st);
}

function esc(x) {
	return String(x).replace(/[&<>"]/g, function(c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
}

let uid = 0;

export function render(stage, frame, config) {
	ensureStyle();
	// Question figure: the bare weighted graph, nothing marked, no table.
	const fig = !!(config && config.figure);
	if (fig) frame = Object.assign({}, frame, { state: [], cur: -1, changed: -1, arc: -1, path: null, edgeTo: frame.edgeTo.map(function() { return -1; }) });
	const U = 70, r = 16, pad = 26;
	const L = function(v) { return frame.names ? frame.names[v] : String(v); };
	const xs = [], ys = [];
	for (let v = 0; v < frame.n; v++) { xs.push(frame.pos[v][0]); ys.push(frame.pos[v][1]); }
	const minX = Math.min.apply(null, xs), minY = Math.min.apply(null, ys);
	const P = function(v) { return [pad + (frame.pos[v][0] - minX) * U, pad + (frame.pos[v][1] - minY) * U]; };
	const W = pad * 2 + (Math.max.apply(null, xs) - minX) * U, H = pad * 2 + (Math.max.apply(null, ys) - minY) * U;
	const mid = "sp-arrow-" + (++uid);
	const onPath = {};
	if (frame.path) for (let k = 0; k + 1 < frame.path.length; k++) { onPath[frame.path[k] + ">" + frame.path[k + 1]] = true; if (frame.undirected) onPath[frame.path[k + 1] + ">" + frame.path[k]] = true; }
	const tree = {};
	for (let v = 0; v < frame.n; v++) if (frame.edgeTo[v] >= 0) { const a = frame.arcs[frame.edgeTo[v]]; tree[a[0] + ">" + a[1]] = true; if (frame.undirected) tree[a[1] + ">" + a[0]] = true; }
	const chkArc = frame.arc >= 0 ? frame.arcs[frame.arc] : null;
	const has = {};
	frame.shown.forEach(function(e) { has[e[0] + ">" + e[1]] = true; });
	const dir = !frame.undirected;
	let svg = '<svg viewBox="0 0 ' + W.toFixed(0) + " " + H.toFixed(0) + '" width="' + W.toFixed(0) + '" role="img">';
	if (dir) {
		svg += "<defs>" + ["", "-tree", "-chk", "-path"].map(function(k) {
			const col = k === "-chk" ? "var(--vz-min-bd)" : k === "-path" ? "var(--vz-sorted-fg)" : k === "-tree" ? "var(--vz-muted)" : "var(--vz-border)";
			return '<marker id="' + mid + k + '" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="10" markerHeight="10" orient="auto"><path d="M0 0L10 5L0 10z" style="fill: ' + col + '"/></marker>';
		}).join("") + "</defs>";
	}
	let labels = "";
	frame.shown.forEach(function(e) {
		const a = e[0], b = e[1];
		const [x1, y1] = P(a), [x2, y2] = P(b);
		const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
		const bend = dir && has[b + ">" + a] ? 10 : 0;
		const sx = x1 + ux * r, sy = y1 + uy * r, ex = x2 - ux * (r + (dir ? 2 : 0)), ey = y2 - uy * (r + (dir ? 2 : 0));
		const mx = (sx + ex) / 2 - uy * bend * 2, my = (sy + ey) / 2 + ux * bend * 2;
		const isTree = tree[a + ">" + b];
		const isChk = chkArc && ((chkArc[0] === a && chkArc[1] === b) || (!dir && chkArc[0] === b && chkArc[1] === a));
		const isPath = onPath[a + ">" + b];
		const cls = isPath ? "is-path" : isChk ? "is-chk" : isTree ? "is-tree" : "";
		const mk = dir ? ' marker-end="url(#' + mid + (isPath ? "-path" : isChk ? "-chk" : isTree || fig ? "-tree" : "") + ')"' : "";
		svg += '<path class="sp-edge ' + cls + '"' + mk + ' d="M' + sx.toFixed(1) + " " + sy.toFixed(1) + " Q" + mx.toFixed(1) + " " + my.toFixed(1) + " " + ex.toFixed(1) + " " + ey.toFixed(1) + '"/>';
		// weight label: at the curve's midpoint, nudged off the line
		const lx = (sx + 2 * mx + ex) / 4 - uy * 9, ly = (sy + 2 * my + ey) / 4 + ux * 9;
		labels += '<text class="sp-w' + (e[2] < 0 ? " is-neg" : "") + '" x="' + lx.toFixed(1) + '" y="' + ly.toFixed(1) + '">' + e[2] + "</text>";
	});
	svg += labels;
	for (let v = 0; v < frame.n; v++) {
		const [x, y] = P(v);
		let cls = "sp-node";
		if (frame.changed === v) cls += " is-new";
		else if (frame.state[v]) cls += " is-" + frame.state[v];
		if (frame.cur === v) cls += " is-cmp";
		svg += '<g class="' + cls + '"><circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + r + '"/><text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '">' + esc(L(v)) + "</text></g>";
	}
	svg += "</svg>";
	const cell = function(h, isNew) {
		if (!h.length) return "∞";
		return h.slice(0, -1).map(function(x) { return "<s>" + esc(x) + "</s>"; }).join("") + "<b" + (isNew ? ' class="is-new"' : "") + ">" + esc(h[h.length - 1]) + "</b>";
	};
	let tab = "<table><tr><th>" + esc(frame.ui.v) + "</th><th>" + esc(frame.ui.dist) + "</th><th>" + esc(frame.ui.edge) + "</th></tr>";
	for (let v = 0; v < frame.n; v++) {
		const isNew = frame.changed === v;
		tab += '<tr class="' + (frame.cur === v ? "is-cmp" : "") + '"><td>' + esc(L(v)) + "</td><td>" + cell(frame.dHist[v], isNew) + "</td><td>" + (frame.eHist[v].length ? cell(frame.eHist[v], isNew) : "–") + "</td></tr>";
	}
	tab += "</table>";
	const side = frame.bf
		? '<div class="sp-list">' + esc(frame.ui.pass) + ": <b>" + (frame.pass || "—") + "</b></div>"
		: '<div class="sp-list">' + esc(frame.ui.pq) + ":<br>" + (frame.list.length ? frame.list.map(function(x) { return "<span>" + esc(x) + "</span>"; }).join("") : esc(frame.ui.empty)) + "</div>";
	if (fig) { stage.innerHTML = '<div class="vz-sp is-fig">' + svg + "</div>"; return; }
	stage.innerHTML = '<div class="vz-sp">' + svg + '<div class="sp-side">' + tab + side + "</div></div>";
}
