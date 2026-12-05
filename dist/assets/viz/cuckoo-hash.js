// Cuckoo hashing (ICS 46 Lecture 16): two tables T1 / T2 with h1 / h2 (or the
// one-table variation with two hash functions). insert(x) checks both nests,
// then puts x at h1(x) in T1; an occupant y is kicked out to its other nest,
// bouncing between the tables until a slot is free. A cycle (the slides'
// "any key evicted 3 times" rule) ends the insert with "rehash needed".
// Search and delete look at exactly two slots.
import { checkParams, tr } from "./_core.js?v=a1eee22de1";
import { arrayView } from "./_array.js?v=a1eee22de1";

const MAXOPS = 16;

export const meta = {
	name: "cuckoo-hash",
	summary: "Cuckoo hashing with two tables (or one table, two hash functions): insert with kick-outs bouncing between the nests, search and delete in two probes, cycle detection (a key evicted 3 times) → rehash.",
	groupLabel: { en: "operation", zh: "操作" },
	switch: { key: "tables", label: { en: "Layout", zh: "布局" }, options: [
		{ value: "2", label: { en: "Two tables", zh: "两张表" } },
		{ value: "1", label: { en: "One table", zh: "一张表" } }
	] },
	params: {
		m: { type: "int", min: 2, max: 13, required: true, desc: "Size of each table." },
		tables: { type: "enum", values: ["2", "1"], default: "2", desc: "2 = T1 and T2 (the slides); 1 = one table with two hash functions (the slides' variation, Lab 7)." },
		ops: { type: "string", required: true, desc: "insert(k), search(k), delete(k) (put / get / remove also), separated by ';'. At most 16." },
		hashes: { type: "string", default: "", desc: "\"12:1/1, 26:4/2\" gives h1(k)/h2(k) per key. Integer keys not listed use h1 = k % m, h2 = (k / m) % m." },
		code: { type: "enum", values: ["cpp", "none"], default: "cpp", desc: "Code panel." }
	},
	example: { m: 11, ops: "insert(12); insert(26); insert(92); insert(23); insert(28)" }
};

const KEY = "[^\\s,;:/()\"]{1,4}";

function parseHashes(text) {
	const map = {};
	const parts = String(text || "").split(/\s*[,，]\s*/).map(function(s) { return s.trim(); }).filter(Boolean);
	for (const p of parts) {
		const m = new RegExp("^(" + KEY + ")\\s*:\\s*(\\d+)\\s*/\\s*(\\d+)$").exec(p);
		if (!m) return { error: "\"hashes\": can't read \"" + p + "\" (use key:h1/h2, e.g. 12:1/1)" };
		map[m[1]] = [Number(m[2]), Number(m[3])];
	}
	return { map: map };
}
function isNum(s) { return /^\d+$/.test(s); }
function norm(k) { return isNum(k) ? String(Number(k)) : k; }
function parseOps(text) {
	const parts = String(text).split(";").map(function(s) { return s.trim(); }).filter(Boolean);
	if (parts.length === 0) return { error: "\"ops\" is empty" };
	if (parts.length > MAXOPS) return { error: "\"ops\" has " + parts.length + " operations; at most " + MAXOPS };
	const ops = [];
	for (const p of parts) {
		const m = new RegExp("^(insert|put|search|get|find|delete|remove)\\(\\s*\"?(" + KEY + ")\"?\\s*\\)$").exec(p);
		if (!m) return { error: "\"ops\": can't read \"" + p + "\" (use insert(k), search(k), delete(k))" };
		const op = m[1] === "insert" || m[1] === "put" ? "insert" : (m[1] === "delete" || m[1] === "remove") ? "delete" : "search";
		ops.push({ op: op, key: norm(m[2]) });
	}
	return { ops: ops };
}
function hashPair(key, m, map) {
	if (map[key]) return map[key];
	const k = Number(key);
	return [k % m, Math.floor(k / m) % m];
}

// Runs the operations; returns { frames-ready events } via the callback.
function simulate(config, push, T) {
	const m = config.m, two = Number(config.tables) !== 1;
	const map = parseHashes(config.hashes).map;
	const ops = parseOps(config.ops).ops;
	const tab = [[], []];
	for (let i = 0; i < m; i++) { tab[0].push(null); tab[1].push(null); }
	const H = function(k) { return hashPair(k, m, map); };
	const name = function(t) { return two ? "T" + (t + 1) : "T"; };
	const fn = function(t) { return "h" + (t + 1); };
	const state = { n: 0, hand: null, kicks: 0, result: "—", failed: false };
	const where = function(k) {
		const h = H(k);
		if (two) {
			if (tab[0][h[0]] === k) return [0, h[0]];
			if (tab[1][h[1]] === k) return [1, h[1]];
		} else {
			if (tab[0][h[0]] === k) return [0, h[0]];
			if (tab[0][h[1]] === k) return [0, h[1]];
		}
		return null;
	};
	const look = function(k) { // the two cells probed for k
		const h = H(k);
		return two ? [[0, h[0]], [1, h[1]]] : [[0, h[0]], [0, h[1]]];
	};
	push({ tab: tab, state: state, group: 0, lines: [], msg: two
		? T("Two empty tables T1 and T2 of size " + m + ". Every key x lives either at h1(x) in T1 or at h2(x) in T2 — nowhere else.", "两张大小为 " + m + " 的空表 T1、T2。每个键 x 只可能在 T1 的 h1(x) 或 T2 的 h2(x)，别处都不可能。")
		: T("One empty table of size " + m + " with two hash functions: every key x lives at h1(x) or at h2(x).", "一张大小为 " + m + " 的空表、两个哈希函数：每个键 x 只可能在 h1(x) 或 h2(x)。") });
	ops.forEach(function(o, idx) {
		const g = idx + 1, k = o.key, h = H(k);
		const hs = "h1(" + k + ") = " + h[0] + ", h2(" + k + ") = " + h[1];
		if (state.failed) return;
		if (o.op === "search" || o.op === "delete") {
			const cells = look(k);
			const at = where(k);
			const marks = cells.map(function(c) { return [c[0], c[1], at && at[0] === c[0] && at[1] === c[1] ? (o.op === "search" ? "sorted" : "swap") : "cmp"]; });
			if (o.op === "search") {
				state.result = at ? "true" : "false";
				push({ tab: tab, state: state, group: g, marks: marks, lines: [1, 2, 3], msg: at
					? T(hs + ": check " + name(cells[0][0]) + "[" + cells[0][1] + "] and " + name(cells[1][0]) + "[" + cells[1][1] + "] — `" + k + "` is in " + name(at[0]) + "[" + at[1] + "]. Found: at most two probes, O(1) worst case.", hs + "：查看 " + name(cells[0][0]) + "[" + cells[0][1] + "] 和 " + name(cells[1][0]) + "[" + cells[1][1] + "]——`" + k + "` 在 " + name(at[0]) + "[" + at[1] + "]。找到：最多两次探测，最坏 O(1)。")
					: T(hs + ": `" + k + "` is in neither " + name(cells[0][0]) + "[" + cells[0][1] + "] nor " + name(cells[1][0]) + "[" + cells[1][1] + "], so it is not in the table (it can't be anywhere else).", hs + "：`" + k + "` 既不在 " + name(cells[0][0]) + "[" + cells[0][1] + "] 也不在 " + name(cells[1][0]) + "[" + cells[1][1] + "]，所以不在表中（它不可能在别处）。") });
			} else {
				state.result = "—";
				if (at) {
					push({ tab: tab, state: state, group: g, marks: marks, lines: [5, 6, 7], msg: T(hs + ": `" + k + "` is in " + name(at[0]) + "[" + at[1] + "] …", hs + "：`" + k + "` 在 " + name(at[0]) + "[" + at[1] + "]……") });
					tab[at[0]][at[1]] = null; state.n--;
					push({ tab: tab, state: state, group: g, marks: [[at[0], at[1], "cmp"]], lines: [6, 7], msg: T("… so empty that slot. No tombstone is needed: no search ever walks past a slot, it only looks at the two nests. O(1) worst case.", "……清空这个槽即可。不需要墓碑：查找从不“越过”某个槽，只看两个巢。最坏 O(1)。") });
				} else {
					push({ tab: tab, state: state, group: g, marks: marks, lines: [5, 6, 7], msg: T(hs + ": `" + k + "` is in neither nest: nothing to delete.", hs + "：`" + k + "` 不在任何一个巢里：无需删除。") });
				}
			}
			return;
		}
		// insert
		state.result = "—";
		const at0 = where(k);
		if (at0) {
			push({ tab: tab, state: state, group: g, marks: look(k).map(function(c) { return [c[0], c[1], c[0] === at0[0] && c[1] === at0[1] ? "sorted" : "cmp"]; }), lines: [10], msg: T(hs + ": `" + k + "` is already in " + name(at0[0]) + "[" + at0[1] + "] — nothing to insert.", hs + "：`" + k + "` 已在 " + name(at0[0]) + "[" + at0[1] + "]——无需插入。") });
			return;
		}
		push({ tab: tab, state: state, group: g, marks: look(k).map(function(c) { return [c[0], c[1], "cmp"]; }), lines: [10], msg: T(hs + ". Check both nests first: `" + k + "` isn't there, so insert it into " + name(0) + " at h1(" + k + ") = " + h[0] + ".", hs + "。先查两个巢：`" + k + "` 不在，于是插入 " + name(0) + " 的 h1(" + k + ") = " + h[0] + "。") });
		let x = k, t = 0, i = h[0];
		const evicted = {};
		state.kicks = 0;
		for (;;) {
			const y = tab[t][i];
			if (y === null) {
				tab[t][i] = x; state.n++; state.hand = null;
				push({ tab: tab, state: state, group: g, marks: [[t, i, "swap"]], lines: two ? [14] : [14], msg: T(name(t) + "[" + i + "] is empty: place `" + x + "` there. Done" + (state.kicks ? " after " + state.kicks + " kick-out" + (state.kicks === 1 ? "" : "s") : "") + ".", name(t) + "[" + i + "] 是空的：把 `" + x + "` 放进去。完成" + (state.kicks ? "（共踢出 " + state.kicks + " 次）" : "") + "。") });
				break;
			}
			tab[t][i] = x;
			state.kicks++;
			evicted[y] = (evicted[y] || 0) + 1;
			state.hand = y;
			const hy = H(y);
			let nt, ni;
			if (two) { nt = 1 - t; ni = hy[nt]; } else { nt = 0; ni = i === hy[0] ? hy[1] : hy[0]; }
			push({ tab: tab, state: state, group: g, marks: [[t, i, "swap"], [nt, ni, "cmp"]], lines: [15, 16], msg: T(name(t) + "[" + i + "] holds `" + y + "`: put `" + x + "` there and kick `" + y + "` out (evicted " + evicted[y] + "×). Its other nest is " + (two ? fn(nt) + "(" + y + ") = " + ni + " in " + name(nt) : (ni === hy[0] ? "h1" : "h2") + "(" + y + ") = " + ni) + ".",
				name(t) + "[" + i + "] 存着 `" + y + "`：把 `" + x + "` 放进去，踢出 `" + y + "`（第 " + evicted[y] + " 次被踢）。它的另一个巢是 " + (two ? name(nt) + " 的 " + fn(nt) + "(" + y + ") = " + ni : (ni === hy[0] ? "h1" : "h2") + "(" + y + ") = " + ni) + "。") });
			if (evicted[y] >= 3) {
				state.failed = true;
				push({ tab: tab, state: state, group: g, marks: [[nt, ni, "cmp"]], lines: [17, 18], msg: T("`" + y + "` has now been evicted 3 times: the kick-outs go round a cycle and would never end. Stop and rehash — pick new h1, h2 (usually a bigger table) and reinsert every key, O(n). (Later operations are not run.)", "`" + y + "` 已被踢出 3 次：踢出在一个环上打转，永远不会结束。停止并重新哈希——换新的 h1、h2（通常同时扩大表），再把所有键重新插入，O(n)。（后面的操作不再执行。）") });
				break;
			}
			x = y; t = nt; i = ni;
		}
	});
	if (!state.failed) {
		push({ tab: tab, state: state, group: ops.length, lines: [], msg: T("Done: n = " + state.n + " keys in " + (two ? "2 × " + m : m) + " slots (load factor " + (state.n / (two ? 2 * m : m)).toFixed(2) + ").", "完成：" + (two ? "2 × " + m : m) + " 个槽中有 n = " + state.n + " 个键（负载因子 " + (state.n / (two ? 2 * m : m)).toFixed(2) + "）。") });
	}
}

export function validate(config) {
	const errors = checkParams(meta.params, config);
	if (errors.length) return errors;
	const h = parseHashes(config.hashes);
	if (h.error) return [h.error];
	const o = parseOps(config.ops);
	if (o.error) return [o.error];
	for (const k in h.map) {
		if (h.map[k][0] >= config.m || h.map[k][1] >= config.m) return ["\"hashes\": " + k + ":" + h.map[k].join("/") + " has a value not below m = " + config.m];
	}
	for (const x of o.ops) if (!isNum(x.key) && !h.map[x.key]) return ["\"ops\": key " + x.key + " is not an integer, so \"hashes\" must give its h1/h2"];
	return [];
}

const CODE2 = [
	"bool search(const Key& x) const {",          // 1
	"    return T1[h1(x)] == x",                  // 2
	"        || T2[h2(x)] == x;      // 2 probes",// 3
	"}",                                          // 4
	"void remove(const Key& x) {",                // 5
	"    if (T1[h1(x)] == x) T1[h1(x)] = EMPTY;",  // 6
	"    else if (T2[h2(x)]==x) T2[h2(x)] = EMPTY;", // 7
	"}",                                          // 8
	"void insert(Key x) {",                       // 9
	"    if (search(x)) return;",                 // 10
	"    for (int t = 0; ; t = 1 - t) {",         // 11
	"        Key* slot = (t == 0) ? &T1[h1(x)]",  // 12
	"                             : &T2[h2(x)];", // 13
	"        if (*slot == EMPTY) {*slot = x; return;}", // 14
	"        std::swap(x, *slot); // kick out",   // 15
	"        // x = the evicted key, other table",// 16
	"        if (cycle()) {  // evicted 3 times",  // 17
	"            rehash(); insert(x); return; }", // 18
	"    }",                                      // 19
	"}"                                           // 20
];
const CODE1 = [
	"bool search(const Key& x) const {",          // 1
	"    return T[h1(x)] == x",                   // 2
	"        || T[h2(x)] == x;       // 2 probes",// 3
	"}",                                          // 4
	"void remove(const Key& x) {",                // 5
	"    if (T[h1(x)] == x) T[h1(x)] = EMPTY;",    // 6
	"    else if (T[h2(x)] == x) T[h2(x)] = EMPTY;", // 7
	"}",                                          // 8
	"void insert(Key x) {",                       // 9
	"    if (search(x)) return;",                 // 10
	"    int i = h1(x);",                         // 11
	"    for (;;) {",                             // 12
	"        // T[i] is x's nest",                // 13
	"        if (T[i] == EMPTY) {T[i] = x; return;}", // 14
	"        std::swap(x, T[i]);   // kick out",  // 15
	"        i = (i == h1(x)) ? h2(x) : h1(x);",  // 16
	"        if (cycle()) {  // evicted 3 times",  // 17
	"            rehash(); insert(x); return; }", // 18
	"    }",                                      // 19
	"}"                                           // 20
];

export function code(config) {
	return { cpp: Number(config.tables) === 1 ? CODE1 : CODE2 };
}

export function legend(config) {
	const T = tr(config);
	return [
		{ cls: "is-cmp", label: T("Nest checked", "查看的巢") },
		{ cls: "is-swap", label: T("Placed / emptied", "放入 / 清空") },
		{ cls: "is-sorted", label: T("Search hit", "查找命中") }
	];
}

export const input = {
	key: "ops",
	label: { en: "Operations", zh: "操作" },
	format: function(config) { return config.ops; },
	parse: function(text) { const r = parseOps(text); return r.error ? { error: r.error } : { value: text }; },
	random: function(config) {
		const m = (config && config.m) || 11;
		const ks = [];
		while (ks.length < Math.min(m, 6)) { const k = 10 + Math.floor(Math.random() * 90); if (ks.indexOf(k) < 0) ks.push(k); }
		return ks.map(function(k) { return "insert(" + k + ")"; }).concat(["search(" + ks[ks.length - 1] + ")", "delete(" + ks[0] + ")"]).join("; ");
	}
};

export function steps(config) {
	const T = tr(config);
	const two = Number(config.tables) !== 1;
	const frames = [];
	simulate(config, function(f) {
		const marks = {};
		(f.marks || []).forEach(function(mk) { marks[mk[0] + ":" + mk[1]] = mk[2]; });
		const rows = (two ? [0, 1] : [0]).map(function(t) {
			return f.tab[t].map(function(v, i) {
				return { id: v === null ? "e" + t + "-" + i : "k" + v, label: v === null ? "" : v, role: marks[t + ":" + i] || "" };
			});
		});
		frames.push({ group: f.group, msg: f.msg, lines: f.lines, rows: rows, two: two,
			vars: [[T("in hand", "手上的键"), f.state.hand === null ? "—" : String(f.state.hand)], [T("kick-outs", "踢出次数"), String(f.state.kicks)], ["n", String(f.state.n)], [T("returned", "返回值"), f.state.result]] });
	}, T);
	return frames;
}

export function render(stage, frame) {
	// A new layout (one table <-> two tables) starts from an empty stage.
	if (stage.getAttribute("data-ck-rows") !== String(frame.rows.length)) {
		stage.innerHTML = "";
		stage.setAttribute("data-ck-rows", String(frame.rows.length));
	}
	frame.rows.forEach(function(cells, t) {
		arrayView(stage, "t" + t).update({ cells: cells, index: true, caption: frame.two ? "T" + (t + 1) : "T" });
	});
}
