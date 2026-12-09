// Graph search (ICS 46 Lectures 16–17): depth-first search (recursive, the
// slides' DepthFirstSearch / DirectedDFS) and breadth-first search (queue, the
// slides' BreadthFirstSearch) on an undirected graph or a digraph given as an
// edge list or as adjacency lists. Shows the graph (tree edges = edgeTo[]),
// the marked[] / edgeTo[] / distTo[] table, the adjacency lists with the
// neighbour being checked, the call stack or queue, and optionally pathTo(t).
import { checkParams, tr } from "./_core.js?v=6842617e33";

const MAXV = 13, MAXE = 32;

export const meta = {
	name: "graph-search",
	summary: "DFS (recursive, call stack) or BFS (queue) from a source on an undirected graph or digraph: marked[], edgeTo[], distTo[], tree edges, adjacency-list scan order, and pathTo(t).",
	groupLabel: { en: "vertex", zh: "顶点" },
	switch: { key: "algo", label: { en: "Search", zh: "搜索" }, options: [
		{ value: "dfs", label: { en: "Depth-first (DFS)", zh: "深度优先 (DFS)" } },
		{ value: "bfs", label: { en: "Breadth-first (BFS)", zh: "广度优先 (BFS)" } }
	] },
	params: {
		edges: { type: "string", default: "", desc: "Edge list \"0-4, 0-2, 4-1\" (with directed: true, \"0->1\" or \"0-1\" means 0 → 1). Use this or lists." },
		lists: { type: "string", default: "", desc: "Adjacency lists in scan order, \"0: 3; 1: 6; 3: 1 5; 7:\" (always a digraph). Use this or edges." },
		directed: { type: "bool", default: false, desc: "Digraph: an edge v->w goes only into adj[v]." },
		algo: { type: "enum", values: ["dfs", "bfs"], default: "dfs", desc: "Depth-first or breadth-first search." },
		source: { type: "int", default: 0, min: 0, max: MAXV - 1, desc: "Start vertex s." },
		adj: { type: "enum", values: ["sorted", "head", "tail"], default: "sorted", desc: "Order of each adjacency list built from edges: sorted (increasing, as most activities assume), head (SinglyLinkedList::add puts each new neighbour first, like the slides' Graph), tail (in edge order)." },
		n: { type: "int", default: 0, min: 0, max: MAXV, desc: "Number of vertices (0 = largest vertex id + 1)." },
		path: { type: "int", default: -1, min: -1, max: MAXV - 1, desc: "After the search, show pathTo(path) by following edgeTo[] back (-1 = none)." },
		layout: { type: "string", default: "", desc: "Vertex positions \"0:2,0 1:0,2 …\" (column,row; decimals allowed). Default, or when a vertex has no position: a circle." },
		names: { type: "string", default: "", desc: "Vertex labels \"0:A 1:B …\" drawn instead of the ids (for the slides' lettered examples); the tables and lists keep the ids." },
		mark: { type: "string", default: "", desc: "Figures only: up to 4 coloured groups with a legend, \"cycle of length 3 | 长度为 3 的环: 0-1, 1-2, 2-0; degree 3 | 度为 3: 4\" — a group's label (English | Chinese), then edges (v-w, or v->w in a digraph) and vertices." },
		code: { type: "enum", values: ["cpp", "none"], default: "cpp", desc: "Code panel." }
	},
	example: { edges: "0-4, 0-2, 0-5, 4-2, 4-1, 4-5, 1-5, 2-3", algo: "dfs", path: 1 }
};

function parseGraph(config) {
	const directed = config.directed === true || !!config.lists;
	const adj = {};
	let maxId = -1;
	const touch = function(v) { if (adj[v] === undefined) adj[v] = []; if (v > maxId) maxId = v; };
	const edgeList = [];
	if (config.lists && config.edges) return { error: "give either \"edges\" or \"lists\", not both" };
	if (!config.lists && !config.edges) return { error: "missing \"edges\" (or \"lists\")" };
	if (config.lists) {
		const parts = String(config.lists).split(";").map(function(s) { return s.trim(); }).filter(Boolean);
		for (const p of parts) {
			const m = /^(\d+)\s*:\s*([\d\s,]*)$/.exec(p);
			if (!m) return { error: "\"lists\": can't read \"" + p + "\" (use v: w1 w2 …)" };
			const v = Number(m[1]);
			if (v >= MAXV) return { error: "\"lists\": vertex " + v + " is too large (at most " + (MAXV - 1) + ")" };
			touch(v);
			if (adj[v].length) return { error: "\"lists\": vertex " + v + " is listed twice" };
			const ws = m[2].split(/[\s,]+/).filter(Boolean).map(Number);
			for (const w of ws) {
				if (w >= MAXV) return { error: "\"lists\": vertex " + w + " is too large (at most " + (MAXV - 1) + ")" };
				touch(w); adj[v].push(w); edgeList.push([v, w]);
			}
		}
	} else {
		const parts = String(config.edges).split(/[,;]/).map(function(s) { return s.trim(); }).filter(Boolean);
		for (const p of parts) {
			const m = /^(\d+)\s*(->|-|>)\s*(\d+)$/.exec(p);
			if (!m) return { error: "\"edges\": can't read \"" + p + "\" (use 0-4, or 0->4 for a digraph)" };
			if (m[2] !== "-" && !directed) return { error: "\"edges\": \"" + p + "\" is directed; set \"directed\": true" };
			const v = Number(m[1]), w = Number(m[3]);
			if (v >= MAXV || w >= MAXV) return { error: "\"edges\": vertex ids must be below " + MAXV };
			if (v === w) return { error: "\"edges\": self-loop " + p + " is not supported" };
			touch(v); touch(w);
			edgeList.push([v, w]);
		}
		const order = config.adj || "sorted";
		const addTo = function(a, b) { if (order === "head") adj[a].unshift(b); else adj[a].push(b); };
		for (const e of edgeList) { addTo(e[0], e[1]); if (!directed) addTo(e[1], e[0]); }
		if (order === "sorted") for (const v in adj) adj[v].sort(function(a, b) { return a - b; });
	}
	if (edgeList.length > MAXE) return { error: "at most " + MAXE + " edges" };
	const n = config.n || maxId + 1;
	if (n < maxId + 1) return { error: "\"n\" = " + n + " but vertex " + maxId + " appears" };
	const all = []; for (let v = 0; v < n; v++) { all.push(v); if (!adj[v]) adj[v] = []; }
	return { n: n, adj: adj, edges: edgeList, directed: directed };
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
	const parts = String(text).trim().split(/\s+/);
	for (const p of parts) {
		const m = /^(\d+):(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/.exec(p);
		if (!m) return { error: "\"layout\": can't read \"" + p + "\" (use v:col,row)" };
		pos[Number(m[1])] = [Number(m[2]), Number(m[3])];
	}
	// A layout that misses a vertex (e.g. after the reader edits the edges) falls back to the circle.
	for (let v = 0; v < n; v++) if (!pos[v]) return parseLayout("", n);
	return { pos: pos };
}

function parseNames(text) {
	const names = {};
	if (!text || !String(text).trim()) return { names: names };
	for (const p of String(text).trim().split(/\s+/)) {
		const m = /^(\d+):(\S{1,3})$/.exec(p);
		if (!m) return { error: "\"names\": can't read \"" + p + "\" (use v:label, at most 3 characters)" };
		names[Number(m[1])] = m[2];
	}
	return { names: names };
}

function parseMark(text, g) {
	const groups = [];
	if (!text) return { groups: groups };
	const has = {};
	g.edges.forEach(function(e) { has[e[0] + ">" + e[1]] = true; if (!g.directed) has[e[1] + ">" + e[0]] = true; });
	for (const part of String(text).split(";").map(function(x) { return x.trim(); }).filter(Boolean)) {
		const c = part.lastIndexOf(":");
		if (c < 0) return { error: "\"mark\": \"" + part + "\" needs \"label: items\"" };
		const lab = part.slice(0, c).split("|").map(function(x) { return x.trim(); });
		if (!lab[0]) return { error: "\"mark\": \"" + part + "\" has no label" };
		const grp = { en: lab[0], zh: lab[1] || lab[0], edges: {}, nodes: {} };
		for (const it of part.slice(c + 1).split(",").map(function(x) { return x.trim(); }).filter(Boolean)) {
			let m = /^(\d+)\s*(->|-)\s*(\d+)$/.exec(it);
			if (m) {
				const a = Number(m[1]), b = Number(m[3]);
				if (!has[a + ">" + b]) return { error: "\"mark\": " + it + " is not an edge of the graph" };
				if (groups.some(function(o) { return o.edges[a + ">" + b]; })) return { error: "\"mark\": " + it + " is in two groups" };
				grp.edges[a + ">" + b] = true; if (!g.directed) grp.edges[b + ">" + a] = true;
			} else if ((m = /^(\d+)$/.exec(it))) {
				if (Number(m[1]) >= g.n) return { error: "\"mark\": " + it + " is not a vertex" };
				if (groups.some(function(o) { return o.nodes[Number(m[1])]; })) return { error: "\"mark\": vertex " + it + " is in two groups" };
				grp.nodes[Number(m[1])] = true;
			} else return { error: "\"mark\": can't read \"" + it + "\" (use v-w, v->w or v)" };
		}
		if (!Object.keys(grp.edges).length && !Object.keys(grp.nodes).length) return { error: "\"mark\": group \"" + grp.en + "\" has no edges or vertices" };
		groups.push(grp);
	}
	if (groups.length > 4) return { error: "\"mark\": at most 4 groups" };
	return { groups: groups };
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
	const nm = parseNames(config.names);
	if (nm.error) return [nm.error];
	const mk = parseMark(config.mark, g);
	if (mk.error) return [mk.error];
	if (config.mark && !config.figure) return ["\"mark\" is for figures: set \"figure\": true"];
	return [];
}

const MK_COL = ["var(--vz-cmp-bd)", "var(--vz-min-fg)", "var(--vz-swap-fg)", "var(--vz-sorted-fg)"];

const DFS = [
	"void dfs(const Graph& G, int v) {",   // 1
	"    marked[v] = true;",               // 2
	"    for (int w : G.adj(v)) {",        // 3
	"        if (!marked[w]) {",           // 4
	"            edgeTo[w] = v;",          // 5
	"            dfs(G, w);",              // 6
	"        }",                           // 7
	"    }",                               // 8
	"}"                                    // 9
];
const BFS = [
	"void bfs(const Graph& G, int s) {",   // 1
	"    std::queue<int> q;",              // 2
	"    distTo[s] = 0;",                  // 3
	"    marked[s] = true;",               // 4
	"    q.push(s);              // enqueue", // 5
	"    while (!q.empty()) {",            // 6
	"        int v = q.front();  // dequeue", // 7
	"        q.pop();",                    // 8
	"        for (int w : G.adj(v)) {",    // 9
	"            if (!marked[w]) {",       // 10
	"                edgeTo[w] = v;",      // 11
	"                distTo[w] = distTo[v] + 1;", // 12
	"                marked[w] = true;",   // 13
	"                q.push(w);",          // 14
	"            }",                       // 15
	"        }",                           // 16
	"    }",                               // 17
	"}"                                    // 18
];
const PATH = [
	"std::deque<int> path;    // pathTo(t)",
	"for (int x = t; x != s; x = edgeTo[x])",
	"    path.push_front(x);",
	"path.push_front(s);"
];

export function code(config) {
	const base = config.algo === "bfs" ? BFS : DFS;
	const withPath = config.path !== undefined && config.path >= 0;
	return { cpp: withPath ? base.concat([""], PATH) : base };
}

export function legend(config) {
	const T = tr(config);
	return config.algo === "bfs" ? [
		{ cls: "is-cmp", label: T("v (dequeued)", "v（出队）") },
		{ cls: "is-min", label: T("w being checked", "正在检查的 w") },
		{ cls: "is-swap", label: T("In the queue", "在队列中") },
		{ cls: "is-sorted", label: T("Done", "已处理") }
	] : [
		{ cls: "is-cmp", label: T("v (current call)", "v（当前调用）") },
		{ cls: "is-min", label: T("w being checked", "正在检查的 w") },
		{ cls: "is-swap", label: T("On the call stack", "在调用栈上") },
		{ cls: "is-sorted", label: T("Finished", "已返回") }
	];
}

export const input = {
	key: "edges",
	label: { en: "Edges", zh: "边" },
	format: function(config) { return config.edges || ""; },
	parse: function(text) {
		const r = parseGraph({ edges: text, directed: /->|>/.test(text) });
		return r.error ? { error: r.error } : { value: text };
	},
	random: function() {
		const n = 6 + Math.floor(Math.random() * 3), es = [];
		for (let v = 1; v < n; v++) es.push(Math.floor(Math.random() * v) + "-" + v);
		for (let k = 0; k < 3; k++) { const a = Math.floor(Math.random() * n), b = Math.floor(Math.random() * n); if (a !== b && es.indexOf(a + "-" + b) < 0 && es.indexOf(b + "-" + a) < 0) es.push(a + "-" + b); }
		return es.join(", ");
	}
};

export function steps(config) {
	const T = tr(config);
	const g = parseGraph(config);
	const n = g.n, adj = g.adj, s = config.source || 0;
	const bfs = config.algo === "bfs";
	const marked = [], edgeTo = [], distTo = [], state = [];
	for (let v = 0; v < n; v++) { marked.push(false); edgeTo.push(-1); distTo.push(Infinity); state.push(""); }
	const frames = [];
	let group = 0;
	let line = DFS.length; // offset of PATH lines in the panel
	if (bfs) line = BFS.length;
	const pathBase = line + 1; // PATH[0] is at pathBase + 1 (1-based)
	const listView = []; // queue (bfs) or call stack (dfs) contents
	const snap = function(f) {
		frames.push({
			group: group, msg: f.msg, lines: f.lines || [],
			n: n, directed: g.directed, edges: g.edges, pos: parseLayout(config.layout, n).pos,
			adj: adj, scan: f.scan || null,
			cur: f.cur === undefined ? -1 : f.cur, chk: f.chk === undefined ? -1 : f.chk,
			state: state.slice(), marked: marked.slice(), edgeTo: edgeTo.slice(), distTo: distTo.slice(), bfs: bfs,
			changed: f.changed || [], list: listView.slice(), path: f.path || null,
			ui: { list: bfs ? T("queue (front → back)", "队列（队首 → 队尾）") : T("call stack (bottom → top)", "调用栈（栈底 → 栈顶）"), v: "v", marked: "marked[]", edgeTo: "edgeTo[]", distTo: "distTo[]", empty: T("empty", "空") },
			vars: [["s", String(s)], ["v", f.cur === undefined || f.cur < 0 ? "—" : String(f.cur)], ["w", f.chk === undefined || f.chk < 0 ? "—" : String(f.chk)], [bfs ? T("queue", "队列") : T("stack", "栈"), listView.length ? listView.join(" ") : "—"]]
		});
	};
	const nb = function(v) { return adj[v].length ? adj[v].join(", ") : T("none", "无"); };
	snap({ lines: [], msg: T("Start: marked[] all false, edgeTo[] all −1" + (bfs ? ", distTo[] all ∞" : "") + ". " + (g.directed ? "Digraph: adj(v) lists only the edges pointing out of v." : "Undirected: each edge v-w is in both adj[v] and adj[w].") + " Run " + (bfs ? "bfs" : "dfs") + "(G, " + s + ").",
		"开始：marked[] 全为 false，edgeTo[] 全为 −1" + (bfs ? "，distTo[] 全为 ∞" : "") + "。" + (g.directed ? "有向图：adj(v) 只列出从 v 指出的边。" : "无向图：每条边 v-w 同时在 adj[v] 和 adj[w] 中。") + "运行 " + (bfs ? "bfs" : "dfs") + "(G, " + s + ")。") });

	if (!bfs) {
		const visit = function(v, parent) {
			group++;
			marked[v] = true; state[v] = "swap"; listView.push(v);
			snap({ cur: v, lines: [2], changed: [v], msg: T("dfs(G, " + v + "): mark " + v + "." + (parent >= 0 ? " (Called from dfs(G, " + parent + ").)" : "") + " adj(" + v + ") = " + nb(v) + ".", "dfs(G, " + v + ")：标记 " + v + "。" + (parent >= 0 ? "（由 dfs(G, " + parent + ") 调用。）" : "") + "adj(" + v + ") = " + nb(v) + "。") });
			adj[v].forEach(function(w, k) {
				if (marked[w]) {
					snap({ cur: v, chk: w, scan: [v, k], lines: [3, 4], msg: T("Check " + w + " (adj(" + v + ") entry " + (k + 1) + "): already marked — skip.", "检查 " + w + "（adj(" + v + ") 第 " + (k + 1) + " 项）：已标记——跳过。") });
				} else {
					edgeTo[w] = v;
					snap({ cur: v, chk: w, scan: [v, k], lines: [4, 5, 6], changed: [w], msg: T("Check " + w + " (adj(" + v + ") entry " + (k + 1) + "): unmarked → edgeTo[" + w + "] = " + v + ", recurse into dfs(G, " + w + ").", "检查 " + w + "（adj(" + v + ") 第 " + (k + 1) + " 项）：未标记 → edgeTo[" + w + "] = " + v + "，递归调用 dfs(G, " + w + ")。") });
					visit(w, v);
				}
			});
			state[v] = "sorted"; listView.pop();
			snap({ cur: parent, lines: [9], msg: parent >= 0
				? T("All of adj(" + v + ") checked: dfs(G, " + v + ") returns — back in dfs(G, " + parent + ") (the \"rope\" leads back).", "adj(" + v + ") 全部检查完：dfs(G, " + v + ") 返回——回到 dfs(G, " + parent + ")（顺着“绳子”退回）。")
				: T("All of adj(" + v + ") checked: dfs(G, " + v + ") returns. The search is over.", "adj(" + v + ") 全部检查完：dfs(G, " + v + ") 返回。搜索结束。") });
		};
		visit(s, -1);
	} else {
		group++;
		distTo[s] = 0; marked[s] = true; listView.push(s); state[s] = "swap";
		snap({ cur: -1, lines: [3, 4, 5], changed: [s], msg: T("distTo[" + s + "] = 0, mark " + s + ", enqueue it. Queue: " + s + ".", "distTo[" + s + "] = 0，标记 " + s + "，入队。队列：" + s + "。") });
		while (listView.length) {
			const v = listView.shift();
			group++;
			state[v] = "cmp";
			snap({ cur: v, lines: [7, 8], msg: T("Dequeue " + v + " (distance " + distTo[v] + "). adj(" + v + ") = " + nb(v) + ".", "出队 " + v + "（距离 " + distTo[v] + "）。adj(" + v + ") = " + nb(v) + "。") });
			adj[v].forEach(function(w, k) {
				if (marked[w]) {
					snap({ cur: v, chk: w, scan: [v, k], lines: [9, 10], msg: T("Check " + w + ": already marked (it is in the queue or done) — skip.", "检查 " + w + "：已标记（在队列中或已处理）——跳过。") });
				} else {
					edgeTo[w] = v; distTo[w] = distTo[v] + 1; marked[w] = true; listView.push(w); state[w] = "swap";
					snap({ cur: v, chk: w, scan: [v, k], lines: [11, 12, 13, 14], changed: [w], msg: T("Check " + w + ": unmarked → edgeTo[" + w + "] = " + v + ", distTo[" + w + "] = " + distTo[w] + ", mark it, enqueue. Queue: " + listView.join(" ") + ".", "检查 " + w + "：未标记 → edgeTo[" + w + "] = " + v + "，distTo[" + w + "] = " + distTo[w] + "，标记并入队。队列：" + listView.join(" ") + "。") });
				}
			});
			state[v] = "sorted";
		}
		snap({ cur: -1, lines: [6, 17], msg: T("The queue is empty: BFS is over. Vertices were dequeued in order of hop distance from " + s + ".", "队列为空：BFS 结束。顶点按与 " + s + " 的跳数距离依次出队。") });
	}
	group++;
	const reached = [], missed = [];
	for (let v = 0; v < n; v++) (marked[v] ? reached : missed).push(v);
	snap({ lines: [], msg: T("Marked (reachable from " + s + "): " + reached.join(", ") + "." + (missed.length ? " Not reached: " + missed.join(", ") + "." : " Every vertex was reached.") + (bfs ? " distTo[] = hop distance (number of edges on a shortest path)." : ""),
		"已标记（从 " + s + " 可达）：" + reached.join("、") + "。" + (missed.length ? "未到达：" + missed.join("、") + "。" : "所有顶点都到达了。") + (bfs ? "distTo[] = 跳数距离（最短路径上的边数）。" : "")) });
	const t = config.path === undefined ? -1 : config.path;
	if (t >= 0) {
		if (!marked[t]) {
			snap({ lines: [pathBase + 1], msg: T(t + " is not marked: there is no path from " + s + " to " + t + ".", t + " 未被标记：从 " + s + " 到 " + t + " 没有路径。") });
		} else {
			const path = [];
			const hops = [];
			for (let x = t; x !== s; x = edgeTo[x]) { path.unshift(x); hops.push(x + " ← edgeTo[" + x + "] = " + edgeTo[x]); }
			path.unshift(s);
			snap({ path: path, lines: [pathBase + 2, pathBase + 3, pathBase + 4], msg: T("pathTo(" + t + "): start at " + t + " and follow edgeTo[] back: " + (hops.length ? hops.join(", ") : t + " is s") + ". Reversed: " + path.join(" → ") + " (" + (path.length - 1) + " edge" + (path.length === 2 ? "" : "s") + ")." + (bfs ? " BFS: no path from " + s + " to " + t + " has fewer edges." : " DFS finds a path, not necessarily the shortest."),
				"pathTo(" + t + ")：从 " + t + " 出发沿 edgeTo[] 往回走：" + (hops.length ? hops.join("，") : t + " 就是 s") + "。反过来：" + path.join(" → ") + "（" + (path.length - 1) + " 条边）。" + (bfs ? "BFS：从 " + s + " 到 " + t + " 没有边数更少的路径。" : "DFS 找到的是一条路径，不一定最短。")) });
		}
	}
	return frames;
}

const STYLE = `
.vz-gs { display: flex; flex-wrap: wrap; gap: 0.8rem 1.2rem; align-items: flex-start; justify-content: center; }
.vz-gs svg { max-width: 100%; height: auto; }
.vz-gs .gs-edge { stroke: var(--vz-border); stroke-width: 2; fill: none; }
.vz-gs.is-fig .gs-edge { stroke: var(--vz-muted); }
.vz-gs.is-fig { flex-direction: column; align-items: center; }
.vz-gs .gs-edge.is-mk0 { stroke: var(--vz-cmp-bd); stroke-width: 4.5; }
.vz-gs .gs-edge.is-mk1 { stroke: var(--vz-min-fg); stroke-width: 4.5; }
.vz-gs .gs-edge.is-mk2 { stroke: var(--vz-swap-fg); stroke-width: 4.5; }
.vz-gs .gs-edge.is-mk3 { stroke: var(--vz-sorted-fg); stroke-width: 4.5; }
.vz-gs .gs-node.is-mk0 circle { fill: var(--vz-cmp-bg); stroke: var(--vz-cmp-bd); stroke-width: 3.5; }
.vz-gs .gs-node.is-mk1 circle { fill: var(--vz-min-bg); stroke: var(--vz-min-bd); stroke-width: 3.5; }
.vz-gs .gs-node.is-mk2 circle { fill: var(--vz-swap-bg); stroke: var(--vz-swap-bd); stroke-width: 3.5; }
.vz-gs .gs-node.is-mk3 circle { fill: var(--vz-sorted-bg); stroke: var(--vz-sorted-fg); stroke-width: 3.5; }
.vz-gs .gs-mklegend { display: flex; flex-wrap: wrap; gap: 0.3rem 1rem; justify-content: center; font: 0.82rem/1.3 system-ui, sans-serif; color: var(--vz-ink); }
.vz-gs .gs-mklegend i { display: inline-block; width: 1.4em; height: 0.3em; border-radius: 0.2em; margin-right: 0.4em; vertical-align: middle; }
.vz-gs .gs-mklegend .is-mk0 i { background: var(--vz-cmp-bd); }
.vz-gs .gs-mklegend .is-mk1 i { background: var(--vz-min-fg); }
.vz-gs .gs-mklegend .is-mk2 i { background: var(--vz-swap-fg); }
.vz-gs .gs-mklegend .is-mk3 i { background: var(--vz-sorted-fg); }
.vz-gs .gs-edge.is-tree { stroke: var(--vz-muted); stroke-width: 3; }
.vz-gs .gs-edge.is-chk { stroke: var(--vz-min-bd); stroke-width: 4; }
.vz-gs .gs-edge.is-path { stroke: var(--vz-sorted-fg); stroke-width: 4.5; }
.vz-gs .gs-node circle { fill: var(--vz-surface); stroke: var(--vz-ink); stroke-width: 1.5; transition: fill var(--vz-t, .3s), stroke var(--vz-t, .3s); }
.vz-gs .gs-node.is-swap circle { fill: var(--vz-swap-bg); stroke: var(--vz-swap-bd); stroke-width: 2.5; }
.vz-gs .gs-node.is-sorted circle { fill: var(--vz-sorted-bg); stroke: var(--vz-sorted-bd); stroke-width: 2; }
.vz-gs .gs-node.is-min circle { fill: var(--vz-min-bg); stroke: var(--vz-min-bd); stroke-width: 3; }
.vz-gs .gs-node.is-cmp circle { stroke: var(--vz-cmp-bd); stroke-width: 4; }
.vz-gs .gs-node text { fill: var(--vz-ink); font: 700 14px system-ui, sans-serif; text-anchor: middle; dominant-baseline: central; }
.vz-gs .gs-side { display: flex; flex-direction: column; gap: 0.55rem; min-width: 0; max-width: 100%; overflow-x: auto; }
.vz-gs table { border-collapse: collapse; font: 0.8rem/1.25 "Consolas", "Menlo", monospace; }
.vz-gs th { font: 600 0.76rem/1.2 system-ui, sans-serif; color: var(--vz-muted); padding: 0.12rem 0.45rem; text-align: center; }
.vz-gs td { padding: 0.12rem 0.45rem; text-align: center; border-top: 1px solid var(--vz-border); }
.vz-gs td.is-new { color: var(--vz-blue); font-weight: 700; }
.vz-gs tr.is-cmp td:first-child { box-shadow: inset 3px 0 0 var(--vz-cmp-bd); font-weight: 700; }
.vz-gs .gs-adj { font: 0.78rem/1.45 "Consolas", "Menlo", monospace; white-space: nowrap; }
.vz-gs .gs-adj b { color: var(--vz-muted); font-weight: 500; }
.vz-gs .gs-adj span { display: inline-block; min-width: 1.1em; padding: 0 0.18em; margin-left: 0.15em; border-radius: 0.25em; text-align: center; }
.vz-gs .gs-adj span.is-done { color: var(--vz-muted); }
.vz-gs .gs-adj span.is-chk { background: var(--vz-min-bg); color: var(--vz-min-fg); outline: 1.5px solid var(--vz-min-bd); }
.vz-gs .gs-list { font: 0.8rem/1.3 system-ui, sans-serif; color: var(--vz-muted); }
.vz-gs .gs-list span { display: inline-block; min-width: 1.6em; margin: 0.15rem 0.12rem 0 0; padding: 0.1rem 0.3rem; border: 1.5px solid var(--vz-swap-bd); background: var(--vz-swap-bg); color: var(--vz-swap-fg); border-radius: 0.3rem; text-align: center; font: 700 0.82rem "Consolas", "Menlo", monospace; }
`;

function ensureStyle() {
	if (document.getElementById("viz-graph-search-style")) return;
	const st = document.createElement("style");
	st.id = "viz-graph-search-style";
	st.textContent = STYLE;
	document.head.appendChild(st);
}

function esc(x) {
	return String(x).replace(/[&<>"]/g, function(c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
}

let uid = 0;

export function render(stage, frame, config) {
	ensureStyle();
	// Question figure: the bare graph, nothing marked, no table or lists.
	const fig = !!(config && config.figure);
	if (fig) frame = Object.assign({}, frame, { state: [], cur: -1, chk: -1, path: null, edgeTo: frame.edgeTo.map(function() { return -1; }) });
	const names = parseNames(config && config.names).names || {};
	const groups = fig && config.mark ? (parseMark(config.mark, { edges: frame.edges, directed: frame.directed, n: frame.n }).groups || []) : [];
	const zh = !!config && config._lang === "zh-CN";
	const gEdge = function(a, b) { for (let k = 0; k < groups.length; k++) if (groups[k].edges[a + ">" + b]) return k; return -1; };
	const gNode = function(v) { for (let k = 0; k < groups.length; k++) if (groups[k].nodes[v]) return k; return -1; };
	const U = 64, r = 15, pad = 24;
	const xs = [], ys = [];
	for (let v = 0; v < frame.n; v++) { xs.push(frame.pos[v][0]); ys.push(frame.pos[v][1]); }
	const minX = Math.min.apply(null, xs), minY = Math.min.apply(null, ys);
	const P = function(v) { return [pad + (frame.pos[v][0] - minX) * U, pad + (frame.pos[v][1] - minY) * U]; };
	const W = pad * 2 + (Math.max.apply(null, xs) - minX) * U, H = pad * 2 + (Math.max.apply(null, ys) - minY) * U;
	const mid = "gs-arrow-" + (++uid);
	const onPath = {};
	if (frame.path) for (let k = 0; k + 1 < frame.path.length; k++) { onPath[frame.path[k] + ">" + frame.path[k + 1]] = true; if (!frame.directed) onPath[frame.path[k + 1] + ">" + frame.path[k]] = true; }
	const has = {};
	frame.edges.forEach(function(e) { has[e[0] + ">" + e[1]] = true; });
	let svg = '<svg viewBox="0 0 ' + W.toFixed(0) + " " + H.toFixed(0) + '" width="' + W.toFixed(0) + '" role="img">';
	if (frame.directed) {
		svg += "<defs>" + ["", "-tree", "-chk", "-path", "-mk0", "-mk1", "-mk2", "-mk3"].map(function(k) {
			const col = k === "-chk" ? "var(--vz-min-bd)" : k === "-path" ? "var(--vz-sorted-fg)" : k === "-tree" ? "var(--vz-muted)" : k.indexOf("-mk") === 0 ? MK_COL[Number(k.slice(3))] : "var(--vz-border)";
			return '<marker id="' + mid + k + '" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="10" markerHeight="10" orient="auto"><path d="M0 0L10 5L0 10z" style="fill: ' + col + '"/></marker>';
		}).join("") + "</defs>";
	}
	frame.edges.forEach(function(e) {
		const a = e[0], b = e[1];
		const [x1, y1] = P(a), [x2, y2] = P(b);
		const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
		const bend = frame.directed && has[b + ">" + a] ? 10 : 0;
		const sx = x1 + ux * r, sy = y1 + uy * r, ex = x2 - ux * (r + (frame.directed ? 2 : 0)), ey = y2 - uy * (r + (frame.directed ? 2 : 0));
		const mx = (sx + ex) / 2 - uy * bend * 2, my = (sy + ey) / 2 + ux * bend * 2;
		const tree = frame.edgeTo[b] === a || (!frame.directed && frame.edgeTo[a] === b);
		const chk = (frame.cur === a && frame.chk === b) || (!frame.directed && frame.cur === b && frame.chk === a);
		const path = onPath[a + ">" + b];
		const gk = gEdge(a, b);
		const cls = gk >= 0 ? "is-mk" + gk : path ? "is-path" : chk ? "is-chk" : tree ? "is-tree" : "";
		const mk = frame.directed ? ' marker-end="url(#' + mid + (gk >= 0 ? "-mk" + gk : path ? "-path" : chk ? "-chk" : tree || fig ? "-tree" : "") + ')"' : "";
		svg += '<path class="gs-edge ' + cls + '"' + mk + ' d="M' + sx.toFixed(1) + " " + sy.toFixed(1) + " Q" + mx.toFixed(1) + " " + my.toFixed(1) + " " + ex.toFixed(1) + " " + ey.toFixed(1) + '"/>';
	});
	for (let v = 0; v < frame.n; v++) {
		const [x, y] = P(v);
		let cls = "gs-node";
		if (frame.chk === v) cls += " is-min";
		else if (frame.state[v]) cls += " is-" + frame.state[v];
		if (frame.cur === v) cls += " is-cmp";
		const nk = gNode(v);
		if (nk >= 0) cls += " is-mk" + nk;
		svg += '<g class="' + cls + '"><circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + r + '"/><text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '">' + esc(names[v] !== undefined ? names[v] : v) + "</text></g>";
	}
	svg += "</svg>";

	let tab = "<table><tr><th>" + esc(frame.ui.v) + "</th><th>" + esc(frame.ui.marked) + "</th><th>" + esc(frame.ui.edgeTo) + "</th>" + (frame.bfs ? "<th>" + esc(frame.ui.distTo) + "</th>" : "") + "</tr>";
	for (let v = 0; v < frame.n; v++) {
		const nw = frame.changed.indexOf(v) >= 0 ? ' class="is-new"' : "";
		tab += '<tr class="' + (frame.cur === v ? "is-cmp" : "") + '"><td>' + v + "</td><td" + nw + ">" + (frame.marked[v] ? "T" : "F") + "</td><td" + nw + ">" + (frame.edgeTo[v] < 0 ? "–" : frame.edgeTo[v]) + "</td>" +
			(frame.bfs ? "<td" + nw + ">" + (frame.distTo[v] === Infinity ? "–" : frame.distTo[v]) + "</td>" : "") + "</tr>";
	}
	tab += "</table>";
	let lists = '<div class="gs-adj">';
	for (let v = 0; v < frame.n; v++) {
		lists += "<div><b>adj[" + v + "]:</b>" + frame.adj[v].map(function(w, k) {
			let c = "";
			if (frame.scan && frame.scan[0] === v) c = k === frame.scan[1] ? "is-chk" : (k < frame.scan[1] ? "is-done" : "");
			return '<span class="' + c + '">' + w + "</span>";
		}).join("") + "</div>";
	}
	lists += "</div>";
	const list = '<div class="gs-list">' + esc(frame.ui.list) + ":<br>" + (frame.list.length ? frame.list.map(function(v) { return "<span>" + v + "</span>"; }).join("") : esc(frame.ui.empty)) + "</div>";
	if (fig) {
		const leg = groups.length ? '<div class="gs-mklegend">' + groups.map(function(gr, k) { return '<span class="is-mk' + k + '"><i></i>' + esc(zh ? gr.zh : gr.en) + "</span>"; }).join("") + "</div>" : "";
		stage.innerHTML = '<div class="vz-gs is-fig">' + svg + leg + "</div>";
		return;
	}
	stage.innerHTML = '<div class="vz-gs">' + svg + '<div class="gs-side">' + tab + list + "</div>" + lists + "</div>";
}
