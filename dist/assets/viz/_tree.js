// Shared tree drawing for viz components (bst, binary-tree, binary-heap,
// tree-traversal). A component describes each frame as plain data, nodes with a
// stable `id`, and the view keeps one SVG per stage and moves it from frame to
// frame: a node that changes place glides there (its edges follow), a new node
// fades in, a removed one fades out, and colours cross-fade. Every tree demo
// therefore looks and moves the same way.
//
//   import { treeView } from "./_tree.js?v=6842617e33";
//   export function render(stage, frame) {
//     treeView(stage).update({
//       nodes: [{ id, label, col, depth, role, val, badge, tag, dashed }],
//       edges: [{ from, to, role, dashed }],
//       cols, rows,          // optional: fixed grid size, so the drawing doesn't resize between frames
//       empty: "(empty tree)"
//     });
//   }
//
// col / depth are grid units: x = (col + 0.5) columns, y = depth rows (cols may
// be fractional). Trees are drawn the textbook way: build the frame with any
// left-to-right cols (in-order, heap positions), then call
// `tidyFrame(nodes, edges)` (Reingold–Tilford: parents centred over their
// children, short even edges) and size `cols` from its result. Only a heap,
// whose links belong to fixed slots, keeps `heapPlace(i, depth)` positions. role is one of the shared
// state names (the same as the array cells and the legend swatches):
//   cmp (being compared), min (chosen / successor), swap (moved / changed),
//   sorted (done / hit), ghost (placeholder), out (left the structure), dim.
// Red-black node colours: role rbred / rbblack fill the node (they combine with a
// state, e.g. "cmp rbred"). `tag` is a pointer name drawn as a pill above the
// node ("h", "x", "h, x"); leave room for it with a top offset (depth + 0.6).
// Edge roles: path (the path just taken), active (being followed), red (a red
// link in a red-black tree), glue (keys of one multi-key node, e.g. a 2-3 node).
// An edge joins two nodes by id and follows them as they move. For structures
// whose links belong to positions, not elements (a heap's slots), give
// `at: [col1, depth1, col2, depth2]` and a `key` instead: a fixed line.
// This file only touches the DOM inside treeView(); importing it is DOM-free.

export const NODE_R = 20;
export const COL_W = 50;
export const ROW_H = 62;
const PAD = 28;
const MOVE_MS = 450;

// The player's motion budget for this step (see motionFor in _player.js), capped at `base`.
function motionMs(host, base) {
	const v = host.dataset ? host.dataset.vzMotion : undefined;
	return v === undefined || v === "" ? base : Math.min(base, Number(v));
}

const CSS = `
.vz-tree-wrap { overflow-x: auto; }
.vz-tree { display: block; margin: 0 auto; font-family: "Consolas", "Menlo", monospace; overflow: visible; }
.vz-te { stroke: var(--vz-muted); stroke-width: 1.4; fill: none; transition: stroke var(--vz-t, .3s), stroke-width var(--vz-t, .3s), opacity var(--vz-t, .3s); }
.vz-te.is-path { stroke: var(--vz-swap-bd); stroke-width: 3.5; }
.vz-te.is-active { stroke: var(--vz-cmp-bd); stroke-width: 3; }
.vz-te.is-dashed { stroke-dasharray: 4 3; }
.vz-te.is-red { stroke: #d1453b; stroke-width: 5; }
.vz-te.is-glue { stroke: var(--vz-border); stroke-width: 7; stroke-linecap: round; opacity: .55; }
.vz-tn { transition: opacity var(--vz-t, .3s); }
.vz-tn circle { fill: var(--vz-surface); stroke: var(--vz-border); stroke-width: 1.6; transition: fill var(--vz-t, .3s), stroke var(--vz-t, .3s), stroke-width var(--vz-t, .3s); }
.vz-tn text { fill: var(--vz-ink); font-weight: 600; text-anchor: middle; dominant-baseline: central; font-size: 15px; transition: fill var(--vz-t, .3s); }
.vz-tn .vz-tn-val { fill: var(--vz-blue); font-size: 10px; font-weight: 700; text-anchor: start; }
.vz-tn .vz-tn-badge { fill: var(--vz-blue); font-size: 10px; font-weight: 700; text-anchor: end; }
.vz-tn.is-cmp circle { fill: var(--vz-cmp-bg); stroke: var(--vz-cmp-bd); stroke-width: 3; }
.vz-tn.is-min circle { fill: var(--vz-min-bg); stroke: var(--vz-min-bd); stroke-width: 2.5; }
.vz-tn.is-min text { fill: var(--vz-min-fg); }
.vz-tn.is-swap circle { fill: var(--vz-swap-bg); stroke: var(--vz-swap-bd); stroke-width: 2.5; }
.vz-tn.is-swap text { fill: var(--vz-swap-fg); }
.vz-tn.is-sorted circle { fill: var(--vz-sorted-bg); stroke: var(--vz-sorted-bd); stroke-width: 2.5; }
.vz-tn.is-sorted text { fill: var(--vz-sorted-fg); }
.vz-tn.is-dashed circle, .vz-tn.is-out circle { stroke-dasharray: 4 3; }
.vz-tn.is-ghost circle { stroke-dasharray: 4 3; fill: none; }
.vz-tn.is-ghost text, .vz-tn.is-dim text { fill: var(--vz-muted); }
.vz-tn.is-dim circle { stroke-dasharray: 2 3; }
.vz-tn .vz-tn-val, .vz-tn .vz-tn-badge { transition: fill var(--vz-t, .3s); }
.vz-tn.is-rbred circle { fill: #d1453b; }
.vz-tn.is-rbblack circle { fill: #2b3445; }
.vz-tn.is-rbred:not(.is-cmp):not(.is-swap) circle { stroke: #a8322a; }
.vz-tn.is-rbblack:not(.is-cmp):not(.is-swap) circle { stroke: #1b2230; }
.vz-tn.is-rbred .vz-tn-lbl, .vz-tn.is-rbblack .vz-tn-lbl { fill: #fff; }
.viz-legend .vz-swatch.is-rbred { background: #d1453b; border-color: #a8322a; border-radius: 50%; }
.viz-legend .vz-swatch.is-rbchanged { background: none; border: 2.5px solid var(--vz-swap-bd); border-radius: 50%; }
.viz-legend .vz-swatch.is-rbblack { background: #2b3445; border-color: #1b2230; border-radius: 50%; }
.vz-tn-tag { transition: opacity var(--vz-t, .3s); }
.vz-tn-tag rect { fill: var(--vz-blue); }
.vz-tn-tag line { stroke: var(--vz-blue); stroke-width: 1.6; }
.vz-tree .vz-tn .vz-tn-tag text { fill: #fff; font-size: 11px; font-weight: 700; text-anchor: middle; dominant-baseline: central; }
.vz-tn-tag.is-empty { opacity: 0; }
.vz-tn.is-entering, .vz-te.is-entering, .vz-tn.is-leaving, .vz-te.is-leaving { opacity: 0; }
.vz-tree-empty { fill: var(--vz-muted); font-size: 13px; text-anchor: middle; }
@media (prefers-reduced-motion: reduce) {
	.vz-tn, .vz-tn circle, .vz-tn text, .vz-te { transition: none; }
}
`;

const SVGNS = "http://www.w3.org/2000/svg";

// role may be one state or several ("cmp sorted", or an array): each becomes an is-* class.
function roleClasses(role) {
	if (!role) return "";
	const list = Array.isArray(role) ? role : String(role).split(/\s+/);
	return list.filter(Boolean).map(function(r) { return " is-" + String(r).replace(/^is-/, ""); }).join("");
}

function ensureCss() {
	if (document.getElementById("viz-tree-style")) return;
	const st = document.createElement("style");
	st.id = "viz-tree-style";
	st.textContent = CSS;
	document.head.appendChild(st);
}

function el(tag, attrs, parent) {
	const e = document.createElementNS(SVGNS, tag);
	for (const k in attrs) e.setAttribute(k, attrs[k]);
	if (parent) parent.appendChild(e);
	return e;
}

function reducedMotion() {
	return typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Grid place of heap index i (1-based) in a tree whose lowest level is `depth`. */
export function heapPlace(i, depth) {
	const d = Math.floor(Math.log2(i));
	const span = Math.pow(2, depth - d);
	return { col: (i - Math.pow(2, d)) * span + span / 2 - 0.5, depth: d };
}

/**
 * Tidy layout (Reingold–Tilford): the textbook tree drawing. Given the nodes
 * (id, col, depth) and edges of one tree, returns { id: col } where every
 * parent sits centred over its children, a lone child sits half a gap to its
 * own side, and subtrees are pushed apart only as far as their facing
 * contours need (TIDY_GAP columns), so edges stay short and even. The
 * incoming cols only give the left-to-right order of siblings and which side
 * a lone child is on. Keys joined by "glue" edges (a 2-3 node) move as one
 * node, one column per key. Returns null when the edges don't form one tree
 * (e.g. a fixed-slot heap, or a frame half-way through a pointer change).
 */
export const TIDY_GAP = 1.5;
export function tidyCols(list, edges) {
	if (!list.length) return null;
	const byId = {};
	list.forEach(function(n) { byId[n.id] = n; });
	// glue groups: union-find over glue edges
	const up = {};
	const find = function(x) { while (up[x] !== undefined && up[x] !== x) x = up[x]; return x; };
	list.forEach(function(n) { up[n.id] = n.id; });
	const links = [];
	for (const e of edges || []) {
		if (e.at) return null;
		if (!(e.from in byId) || !(e.to in byId)) continue;
		// glue: keys of one 2-3 node, or any link drawn flat on one level (an LLRB red link in its 2-3 view)
		if (e.role === "glue" || byId[e.from].depth === byId[e.to].depth) up[find(e.to)] = find(e.from);
		else links.push(e);
	}
	const groups = {};
	list.forEach(function(n) { const g = find(n.id); (groups[g] = groups[g] || []).push(n); });
	const kids = {}, hasParent = {};
	for (const g in groups) {
		groups[g].sort(function(p, q) { return p.col - q.col; });
		kids[g] = [];
	}
	for (const e of links) {
		const from = find(e.from), to = find(e.to);
		if (from === to || hasParent[to]) return null;
		kids[from].push(to); hasParent[to] = true;
	}
	const roots = Object.keys(groups).filter(function(g) { return !hasParent[g]; });
	if (roots.length !== 1) return null;
	const colOf = function(g) { return groups[g][0].col; };
	const half = function(g) { return (groups[g].length - 1) / 2; };
	const center = {}, seen = {};
	// place(g) → contours relative to g's centre: lc[d] / rc[d] = leftmost / rightmost edge at depth d
	function place(g) {
		if (seen[g]) throw new Error("cycle");
		seen[g] = true;
		center[g] = 0;
		const ch = kids[g].slice().sort(function(a, b) { return colOf(a) - colOf(b); });
		const lc = [-half(g)], rc = [half(g)], sub = [g];
		if (!ch.length) return { lc: lc, rc: rc, sub: sub };
		const parts = ch.map(place);
		const offs = [0];
		// pack the children left to right against the contour built so far
		let accL = parts[0].lc.slice(), accR = parts[0].rc.slice();
		for (let k = 1; k < parts.length; k++) {
			const P = parts[k];
			let o = -Infinity;
			for (let d = 0; d < Math.min(accR.length, P.lc.length); d++) o = Math.max(o, accR[d] - P.lc[d] + TIDY_GAP);
			offs.push(o);
			P.lc.forEach(function(v, d) { accL[d] = accL[d] === undefined ? v + o : Math.min(accL[d], v + o); });
			P.rc.forEach(function(v, d) { accR[d] = accR[d] === undefined ? v + o : Math.max(accR[d], v + o); });
		}
		let shift;
		if (parts.length === 1) {
			// a lone child: half a gap (plus the node widths) to the side it hangs on
			const side = colOf(ch[0]) < groups[g][0].col ? -1 : 1;
			shift = side * (TIDY_GAP / 2 + half(g) / 2 + half(ch[0]) / 2);
		} else shift = -(offs[0] + offs[offs.length - 1]) / 2;
		parts.forEach(function(P, k) {
			const o = offs[k] + shift;
			P.sub.forEach(function(x) { center[x] += o; sub.push(x); });
			P.lc.forEach(function(v, d) { lc[d + 1] = lc[d + 1] === undefined ? v + o : Math.min(lc[d + 1], v + o); });
			P.rc.forEach(function(v, d) { rc[d + 1] = rc[d + 1] === undefined ? v + o : Math.max(rc[d + 1], v + o); });
		});
		return { lc: lc, rc: rc, sub: sub };
	}
	try { place(roots[0]); } catch (err) { return null; }
	const out = {};
	let min = Infinity;
	for (const g in groups) groups[g].forEach(function(n, i) { out[n.id] = center[g] + i - half(g); min = Math.min(min, out[n.id]); });
	for (const id in out) out[id] -= min;
	return out;
}

/**
 * Lay a frame out tidily in place: sets each node's col from tidyCols (edges as
 * { from, to, role } or [from, to]). Leaves the cols alone when the edges don't
 * form one tree. Returns the width in columns.
 */
export function tidyFrame(nodes, edges) {
	const es = (edges || []).map(function(e) { return Array.isArray(e) ? { from: e[0], to: e[1] } : e; });
	const tc = tidyCols(nodes, es);
	if (tc) nodes.forEach(function(n) { n.col = tc[n.id]; });
	return nodes.reduce(function(m, n) { return Math.max(m, n.col + 1); }, 1);
}

/**
 * Tidy every frame of a demo (tidyFrame) and line them up: the root keeps one
 * x for the whole demo, so a growing tree spreads out around it instead of
 * sliding sideways. Returns the shared width in columns (use it as `cols`).
 */
export function tidyFrames(frames) {
	let L = 0, R = 0;
	const roots = frames.map(function(f) {
		tidyFrame(f.nodes, f.edges);
		if (!f.nodes.length) return 0;
		const top = f.nodes.reduce(function(m, n) { return Math.min(m, n.depth); }, Infinity);
		const at = f.nodes.filter(function(n) { return n.depth === top; });
		const rx = at.reduce(function(a, n) { return a + n.col; }, 0) / at.length;
		f.nodes.forEach(function(n) { L = Math.max(L, rx - n.col); R = Math.max(R, n.col - rx); });
		return rx;
	});
	frames.forEach(function(f, i) { f.nodes.forEach(function(n) { n.col += L - roots[i]; }); });
	return Math.ceil(L + R + 1);
}

function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
// For a glide that interrupts one still running: starts at speed, no stop-and-go.
function easeOut(t) { return 1 - Math.pow(1 - t, 3); }

// Edge endpoints cut back by the node radius, so lines stop at the circles
// (node fills are translucent in dark mode).
function trimmed(a, b) {
	const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
	const ux = dx / len * NODE_R, uy = dy / len * NODE_R;
	return [a.x + ux, a.y + uy, b.x - ux, b.y - uy];
}

/**
 * The tree view for this stage: created on first use, then reused for every
 * frame while its SVG is still in the stage (the player empties the stage on a
 * new config). `key` lets one stage hold several trees.
 */
export function treeView(stage, key) {
	ensureCss();
	const slot = "_vzTree" + (key || "");
	const host = stage;
	let v = host[slot];
	if (!v || !host.contains(v.wrap)) {
		v = host[slot] = createView(host);
	}
	return v;
}

function createView(host) {
	const wrap = document.createElement("div");
	wrap.className = "vz-tree-wrap";
	const langEl = host.closest ? host.closest("[data-lang]") : null;
	const svg = el("svg", { "class": "vz-tree", role: "img", "aria-label": langEl && langEl.getAttribute("data-lang") === "zh-CN" ? "树" : "tree" });
	svg.style.maxWidth = "100%";
	svg.style.height = "auto";
	const gE = el("g", {}, svg), gN = el("g", {}, svg);
	const empty = el("text", { "class": "vz-tree-empty" }, svg);
	wrap.appendChild(svg);
	host.appendChild(wrap);

	const nodes = new Map(); // id → { g, circle, text, val, badge, cur:{x,y}, from, to, bow }
	const edges = new Map(); // "from>to" → { line, from, to }
	let raf = 0;
	let first = true;

	function px(n) { return { x: PAD + (n.col + 0.5) * COL_W, y: PAD + n.depth * ROW_H }; }

	function placeEdges() {
		edges.forEach(function(e) {
			if (e.at) {
				const t = trimmed(px({ col: e.at[0], depth: e.at[1] }), px({ col: e.at[2], depth: e.at[3] }));
				e.line.setAttribute("x1", t[0]); e.line.setAttribute("y1", t[1]);
				e.line.setAttribute("x2", t[2]); e.line.setAttribute("y2", t[3]);
				return;
			}
			const a = nodes.get(e.from), b = nodes.get(e.to);
			if (!a || !b) return;
			const t = trimmed(a.cur, b.cur);
			e.line.setAttribute("x1", t[0]); e.line.setAttribute("y1", t[1]);
			e.line.setAttribute("x2", t[2]); e.line.setAttribute("y2", t[3]);
		});
	}

	function setTag(n, tag) {
		const t = tag === undefined || tag === null ? "" : String(tag);
		if (n.tagText === t) return;
		n.tagText = t;
		if (!t) { n.tag.setAttribute("class", "vz-tn-tag is-empty"); return; }
		while (n.tag.firstChild) n.tag.removeChild(n.tag.firstChild);
		const w = Math.max(18, t.length * 7 + 10), top = -NODE_R - 26;
		el("line", { x1: 0, y1: top + 17, x2: 0, y2: -NODE_R }, n.tag);
		el("rect", { x: -w / 2, y: top, width: w, height: 17, rx: 4 }, n.tag);
		const tx = el("text", { x: 0, y: top + 8.5 }, n.tag);
		tx.textContent = t;
		n.tag.setAttribute("class", "vz-tn-tag");
	}

	function placeNode(n) {
		n.g.setAttribute("transform", "translate(" + n.cur.x + "," + n.cur.y + ")");
	}

	function tick(start, dur, easing) {
		cancelAnimationFrame(raf);
		const step = function(now) {
			const t = Math.min(1, (now - start) / dur), k = easing(t);
			nodes.forEach(function(n) {
				if (!n.from) return;
				// bow: perpendicular offset, largest half-way
				const s = Math.sin(Math.PI * k);
				n.cur = { x: n.from.x + (n.to.x - n.from.x) * k + s * n.bowX, y: n.from.y + (n.to.y - n.from.y) * k + s * n.bowY };
				placeNode(n);
				if (t === 1) n.from = null;
			});
			placeEdges();
			if (t < 1) raf = requestAnimationFrame(step);
		};
		raf = requestAnimationFrame(step);
	}

	function update(view) {
		const list = view.nodes || [];
		const cols = Math.max(view.cols || 0, list.reduce(function(m, n) { return Math.max(m, n.col + 1); }, 1));
		const rows = Math.max(view.rows || 0, list.reduce(function(m, n) { return Math.max(m, n.depth + 1); }, 1));
		const W = Math.max(cols * COL_W + PAD * 2, 200), H = (rows - 1) * ROW_H + PAD * 2;
		svg.setAttribute("viewBox", "0 0 " + W + " " + H);
		svg.setAttribute("width", W);
		empty.setAttribute("x", W / 2); empty.setAttribute("y", H / 2);
		empty.textContent = list.length ? "" : (view.empty || "");

		const dur = motionMs(host, MOVE_MS);
		const animate = !first && !reducedMotion() && dur > 0;
		// Was anything still gliding from the last step?
		let wasMoving = false;
		nodes.forEach(function(n) { if (n.from) wasMoving = true; });
		if (!animate && wasMoving) {
			// No time to move this step: land every glide now.
			cancelAnimationFrame(raf);
			nodes.forEach(function(n) { if (n.from) { n.cur = n.to; n.from = null; placeNode(n); } });
			wasMoving = false;
		}
		const seen = new Set();
		const retargeted = new Set();
		let moving = false;
		list.forEach(function(d) {
			const id = String(d.id);
			seen.add(id);
			const to = px(d);
			let n = nodes.get(id);
			if (!n) {
				const g = el("g", { "class": "vz-tn" }, gN);
				n = {
					g: g,
					circle: el("circle", { r: NODE_R, cx: 0, cy: 0 }, g),
					text: el("text", { "class": "vz-tn-lbl", x: 0, y: 0 }, g),
					val: el("text", { "class": "vz-tn-val", x: NODE_R + 1, y: -NODE_R + 2 }, g),
					badge: el("text", { "class": "vz-tn-badge", x: -NODE_R + 1, y: -NODE_R - 1 }, g),
					tag: el("g", { "class": "vz-tn-tag is-empty" }, g),
					cur: to, from: null
				};
				nodes.set(id, n);
				placeNode(n);
				if (animate) {
					n.g.classList.add("is-entering");
					requestAnimationFrame(function() { requestAnimationFrame(function() { n.g.classList.remove("is-entering"); }); });
				}
			} else if (n.leaving) {
				n.leaving = false;
				clearTimeout(n.leaveTimer);
				n.g.classList.remove("is-leaving");
			}
			n.text.textContent = d.label === undefined || d.label === null ? "" : String(d.label);
			n.val.textContent = d.val === undefined || d.val === null ? "" : String(d.val);
			n.badge.textContent = d.badge === undefined || d.badge === null ? "" : String(d.badge);
			setTag(n, d.tag);
			n.g.setAttribute("class", "vz-tn" + roleClasses(d.role) + (d.dashed ? " is-dashed" : "") + (n.g.classList.contains("is-entering") ? " is-entering" : ""));
			if (n.cur.x !== to.x || n.cur.y !== to.y) {
				if (animate) {
					const inFlight = !!n.from;
					n.from = { x: n.cur.x, y: n.cur.y };
					n.to = to;
					// Two nodes trading places (a heap exchange) bow to opposite sides so
					// they don't run through each other: perpendicular, signed by direction.
					const dx = to.x - n.from.x, dy = to.y - n.from.y, len = Math.hypot(dx, dy) || 1;
					// (-dy, dx) already points the other way for the node going the other way.
					// A node redirected mid-glide goes straight, or its path kinks.
					n.bowX = inFlight ? 0 : -dy / len * 14; n.bowY = inFlight ? 0 : dx / len * 14;
					retargeted.add(id);
					moving = true;
				} else {
					n.cur = to; n.from = null; placeNode(n);
				}
			}
		});
		nodes.forEach(function(n, id) {
			if (seen.has(id) || n.leaving) return;
			if (animate) {
				n.leaving = true;
				if (n.from) { n.from = null; placeNode(n); } // fade out where it is, no jump back
				n.g.classList.add("is-leaving");
				n.leaveTimer = setTimeout(function() { n.g.remove(); nodes.delete(id); }, dur);
			} else {
				n.g.remove(); nodes.delete(id);
			}
		});

		const eseen = new Set();
		(view.edges || []).forEach(function(d) {
			const k = d.at ? "@" + (d.key !== undefined ? d.key : d.at.join(",")) : d.from + ">" + d.to;
			eseen.add(k);
			let e = edges.get(k);
			if (!e) {
				e = { line: el("line", { "class": "vz-te" }, gE), from: String(d.from), to: String(d.to), at: d.at || null };
				edges.set(k, e);
				if (animate) {
					e.line.classList.add("is-entering");
					requestAnimationFrame(function() { requestAnimationFrame(function() { e.line.classList.remove("is-entering"); }); });
				}
			} else if (e.leaving) {
				e.leaving = false;
				clearTimeout(e.leaveTimer);
			}
			e.at = d.at || null; // a fixed edge follows the current layout (size can change)
			e.line.setAttribute("class", "vz-te" + roleClasses(d.role) + (d.dashed ? " is-dashed" : "") + (e.line.classList.contains("is-entering") ? " is-entering" : ""));
		});
		edges.forEach(function(e, k) {
			if (eseen.has(k) || e.leaving) return;
			if (animate) {
				e.leaving = true;
				e.line.classList.add("is-leaving");
				e.leaveTimer = setTimeout(function() { e.line.remove(); edges.delete(k); }, dur);
			} else {
				e.line.remove(); edges.delete(k);
			}
		});

		if (moving) {
			// A glide still running from the last frame goes on from where it is now
			// (the tween restarts its clock), instead of jumping back to its start.
			nodes.forEach(function(n, id) {
				if (n.from && !retargeted.has(id)) { n.from = { x: n.cur.x, y: n.cur.y }; n.bowX = 0; n.bowY = 0; }
			});
			placeEdges();
			tick(performance.now(), dur, wasMoving ? easeOut : ease);
		} else {
			// Nothing new to move: a glide still running from the last frame (fast
			// Play) carries on to its end.
			placeEdges();
		}
		first = false;
	}

	return { wrap: wrap, svg: svg, update: update };
}
