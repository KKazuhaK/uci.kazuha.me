// Question bank page (pages/notes/[course]/question-bank/[bank]/). Reads the rendered bank from
// <script id="bank-data">, shows one question at a time and keeps progress in localStorage
// (kzh-bank:<COURSE>/<slug>). Spec: docs/question-banks.md.
import type { ClientBank, ClientQuestion, Html } from "../lib/banks";
import { bindCodeUi } from "./reader/code-ui";
import { applyMermaidRendering } from "./reader/mermaid";
import { applyVizRendering } from "./reader/viz";
import { editorHtml, editorKey, refresh } from "./code-editor";

type Lang = "en-US" | "zh-CN";
// n attempts; c = sum of scores; s = the latest attempt's score, 0–1 (partial credit); ok = s === 1.
type Rec = { n: number; c: number; ok: boolean; s: number; at: number };
const pct = (v: number) => `${Math.round(v * 100)}%`;
type Settings = { mode: "practice" | "review"; kind: "real" | "pred" | "both"; topic: string; source: string; status: "all" | "fresh" | "wrong" | "star"; order: "seq" | "shuf"; recall: boolean; q: string };
type Store = { v: 1; ans: Record<string, Rec>; star: Record<string, boolean>; set: Settings; seed: number };
type Pick = number | number[] | (number | null)[] | string | null;

/** What an AI grader endpoint receives (POST, JSON) and must answer. See docs/question-banks.md. */
export interface GradeRequest { bank: string; id: string; lang: Lang; question: string; model: string; keywords: string[][]; answer: string; answerCode?: string; instructions?: string; rubric?: string; aiModel?: string /* Workers AI model id; the bank's grader.ai.model or the question's answer.aiModel */ }
export interface GradeResponse { verdict: "correct" | "partial" | "incorrect"; score?: number; feedback?: string }

const T = {
  "en-US": {
    total: "questions", done: "answered", acc: "score", stars: "starred",
    submit: "Submit", retry: "Edit and resubmit", next: "Next →", prev: "← Previous", skip: "Skip", star: "Star (S)", reveal: "Show the choices",
    recallPh: "Write your answer and the reason first, then show the choices…", mine: "Your answer", shortPh: "Type your answer…", codePh: (l: string) => `Write your ${langName(l)} code… (Tab indents, Esc leaves the box)`, codeReset: "Reset",
    right: "✓ Right", wrong: "✗ Not quite", partial: (v: number) => `△ Partly right: ${pct(v)}`, answer: "Answer", model: "Model answer", why: "Why", review: "Review in the notes ↗",
    multi: "Select every correct choice.", choose: "— choose —", last: (v: number, n: number) => `last time ${v >= 1 ? "✓" : v <= 0 ? "✗" : pct(v)} (${n}×)`,
    kw: (h: number, n: number) => `Key points covered: ${h} / ${n}`, selfMark: "How did you do?", iWasRight: "I got it", iWasPart: "Partly (50%)", iWasWrong: "I missed it", useAi: (v: number) => `Use the AI's score (${pct(v)})`,
    ai: "Check with AI", aiAgain: "Check again", aiBusy: "Checking…", aiWait: (s: number) => `AI is checking your answer… ${s}s`, aiFail: "The AI check is unavailable right now.", showModel: "Show the answer",
    verdict: { correct: "AI: correct", partial: "AI: partly correct", incorrect: "AI: incorrect" },
    part: (label: string, i: number, n: number) => `(${label}) Part ${i} of ${n}`,
    none: "No question matches these filters.", cell: (i: number) => `Question ${i}`,
    exportT: "Copy progress", exportP: "Copied. Paste it into Import progress on another device.", exportManual: "Select and copy the text below.",
    importT: "Import progress", importP: "Paste copied progress. It is merged with this browser's: each question keeps the newer record, and stars are added.", importBad: "That text isn't progress data for this bank.",
    resetT: "Reset progress?", resetP: "Every answer record and star in this bank is deleted. This can't be undone.",
  },
  "zh-CN": {
    total: "题", done: "已做", acc: "得分率", stars: "星标",
    submit: "提交", retry: "修改后重交", next: "下一题 →", prev: "← 上一题", skip: "跳过", star: "星标（S）", reveal: "显示选项",
    recallPh: "先写下自己的答案和理由，再显示选项…", mine: "你写的答案", shortPh: "写下你的答案…", codePh: (l: string) => `写下你的 ${langName(l)} 代码…（Tab 缩进，Esc 离开输入框）`, codeReset: "重置",
    right: "✓ 答对了", wrong: "✗ 不对", partial: (v: number) => `△ 部分正确：${pct(v)}`, answer: "正确答案", model: "参考答案", why: "解析", review: "回笔记复习 ↗",
    multi: "多选题：选出全部正确项。", choose: "— 选择 —", last: (v: number, n: number) => `上次${v >= 1 ? "✓" : v <= 0 ? "✗" : pct(v)}（${n} 次）`,
    kw: (h: number, n: number) => `覆盖要点：${h} / ${n}`, selfMark: "你答得怎么样？", iWasRight: "我答对了", iWasPart: "部分对（50%）", iWasWrong: "没答对", useAi: (v: number) => `采用 AI 评分（${pct(v)}）`,
    ai: "AI 批改", aiAgain: "重新批改", aiBusy: "批改中…", aiWait: (s: number) => `AI 正在批改… ${s} 秒`, aiFail: "AI 批改暂时不可用。", showModel: "显示参考答案",
    verdict: { correct: "AI：正确", partial: "AI：部分正确", incorrect: "AI：不正确" },
    part: (label: string, i: number, n: number) => `(${label}) 第 ${i} / ${n} 小题`,
    none: "没有符合筛选条件的题目。", cell: (i: number) => `第 ${i} 题`,
    exportT: "复制进度", exportP: "已复制。到另一台设备的「导入进度」里粘贴即可。", exportManual: "请全选并复制下面的文本。",
    importT: "导入进度", importP: "粘贴复制的进度，会与本浏览器的进度合并（每题保留较新的记录，星标会加上）。", importBad: "这段文本不是这个题库的进度数据。",
    resetT: "清空进度？", resetP: "这个题库的所有作答记录和星标都会删除，且无法撤销。",
  },
};

const esc = (x: string) => x.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);

const LANG_NAMES: Record<string, string> = { cpp: "C++", "c++": "C++", c: "C", python: "Python", py: "Python", java: "Java", js: "JavaScript", javascript: "JavaScript", ts: "TypeScript", typescript: "TypeScript", go: "Go", sql: "SQL" };
const langName = (l: string) => LANG_NAMES[l.toLowerCase()] ?? l;

export function startBank(): void {
  const dataEl = document.getElementById("bank-data");
  const card = document.querySelector<HTMLElement>("[data-card]");
  if (!dataEl || !card) return;
  const B = JSON.parse(dataEl.textContent ?? "{}") as ClientBank;
  const html = document.documentElement;
  const ui = (): Lang => (html.dataset["notesLang"] === "zh-CN" ? "zh-CN" : "en-US");
  // Mermaid figures and ```viz demos inside question text (the demos follow the UI language).
  // Sticky panels sit below the sticky filter bar, whose height changes as it wraps.
  const bar = document.querySelector<HTMLElement>(".bk-bar");
  if (bar) new ResizeObserver(() => html.style.setProperty("--bk-top", `${bar.offsetHeight + 22}px`)).observe(bar);
  const decorate = (el: HTMLElement) => {
    void applyMermaidRendering(el, ui());
    const d = document.querySelector<HTMLElement>("[data-card]")!.dataset;
    el.dataset["lang"] = ui();
    applyVizRendering(el, d["vizBase"]!, d["vizVersion"]!).catch((e) => console.warn("viz rendering failed.", e));
  };
  const t = () => T[ui()];
  const h = (x: Html) => x[ui()];
  const topicOf = new Map(B.topics.map((x) => [x.id, x]));
  const hasBoth = B.questions.some((q) => q.kind === "real") && B.questions.some((q) => q.kind === "pred");

  // ---- Storage ----
  const KEY = `kzh-bank:${B.id}`;
  const defaults: Store = { v: 1, ans: {}, star: {}, set: { mode: "practice", kind: hasBoth ? "real" : "both", topic: "all", source: "all", status: "all", order: "seq", recall: false, q: "" }, seed: 1 };
  let S: Store = { ...defaults, set: { ...defaults.set } }; // never mutate defaults (writeUrl compares against them)
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<Store> | null;
    if (raw && typeof raw === "object" && raw.ans) S = { ...defaults, ...raw, set: { ...defaults.set, ...raw.set }, v: 1 };
  } catch { /* storage blocked or corrupt: start fresh */ }
  if (!hasBoth) S.set.kind = "both";
  if (S.set.topic !== "all" && !topicOf.has(S.set.topic)) S.set.topic = "all";
  const sourceOf = new Map(B.sources.map((x) => [x.id, x]));
  if (!S.set.source || (S.set.source !== "all" && !sourceOf.has(S.set.source))) S.set.source = "all";
  const fromSource = (x: ClientQuestion, id: string) => x.src.some((s) => sourceOf.get(id)!.match.some((m) => s.startsWith(m)));
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* private mode */ } };
  const merge = (r: unknown) => {
    const o = r as Partial<Store>;
    if (!o || typeof o !== "object" || typeof o.ans !== "object" || !o.ans) throw new Error("bad");
    // Progress copied from another bank would land on questions that merely share an id.
    if (typeof (o as { bank?: unknown }).bank === "string" && (o as { bank: string }).bank !== B.id) throw new Error("other bank");
    const now = Date.now();
    for (const [k, v] of Object.entries(o.ans)) {
      if (!v || typeof v.at !== "number" || k === "__proto__") continue;
      const at = Math.min(v.at, now); // a clock ahead of ours must not win forever
      const mine = S.ans[k];
      const sc = typeof v.s === "number" && v.s >= 0 && v.s <= 1 ? v.s : v.ok ? 1 : 0; // older records have no score
      if (!mine || at > mine.at) S.ans[k] = { n: Number(v.n) || 1, c: Number(v.c) || 0, ok: sc >= 1, s: sc, at };
    }
    // Stars are added, never removed, by an import.
    for (const [k, v] of Object.entries(o.star ?? {})) if (v && k !== "__proto__") S.star[k] = true;
  };

  // ---- View ----
  let view: ClientQuestion[] = [];
  let cur = 0;
  let pick: Pick = null;
  let submitted = false;
  let revealed = false;
  let aiNote = "";
  let aiScore: number | null = null; // the AI grader's score for this attempt (0–1), offered as the mark
  let showModel = false; // short answers with an AI grader: the model answer stays folded until asked
  let aiStart = 0;       // when the running grade request started (for the seconds counter)
  let aiPending: number | null = null; // attemptNo of the grade request in flight
  // Grades already received this visit, by question id + answer + language: resubmitting
  // the same answer doesn't spend another request ("Check again" always re-sends).
  const aiCache = new Map<string, { note: string; score: number }>();
  const aiBusy = () => aiPending === attemptNo;
  let attemptNo = 0;    // bumped on every new attempt, so a late grade is dropped
  // The current short answer has been self-marked (this attempt).
  let marked = false;
  // What the reader wrote before showing the choices (recall mode), kept for comparison.
  let recallText = "";
  // Latest score of a question (null = never answered); records saved before partial credit have only ok.
  const scoreOf = (id: string): number | null => { const a = S.ans[id]; return a ? (Number.isFinite(a.s) ? Math.min(1, Math.max(0, a.s)) : a.ok ? 1 : 0) : null; };
  const status = (id: string) => { const v = scoreOf(id); return v == null ? "new" : v >= 1 ? "ok" : v <= 0 ? "no" : "part"; };
  const rng = (seed: number) => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };

  function build() {
    const f = S.set;
    const words = f.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    view = B.questions.filter((x) =>
      (f.kind === "both" || x.kind === f.kind) &&
      (f.topic === "all" || x.topic === f.topic) &&
      (f.source === "all" || fromSource(x, f.source)) &&
      (f.status === "all" || (f.status === "fresh" && status(x.id) === "new") || (f.status === "wrong" && (status(x.id) === "no" || status(x.id) === "part")) || (f.status === "star" && S.star[x.id])) &&
      words.every((w) => (x.plain + " " + x.src.join(" ")).toLowerCase().includes(w)));
    if (f.order === "shuf") {
      // Shuffle whole questions: the parts of a multi-part question stay together, in order.
      const units: ClientQuestion[][] = [];
      for (const x of view) {
        const last = units[units.length - 1];
        if (x.group && last && last[0]!.group?.id === x.group.id) last.push(x);
        else units.push([x]);
      }
      const r = rng(S.seed);
      for (let i = units.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [units[i], units[j]] = [units[j]!, units[i]!]; }
      view = units.flat();
    }
    if (cur >= view.length) cur = 0;
  }

  // Score of an answer, 0–1, with partial credit:
  // single: 1 or 0;
  // multi: (correct choices picked / all correct choices) − (wrong choices picked / all wrong choices), at least 0
  //   (Canvas-style: picking everything scores 0, leaving one right choice out loses only its share);
  // match: share of rows matched right.
  function scoreAnswer(x: ClientQuestion, p: Pick): number {
    if (p == null) return 0;
    if (x.type === "single") return p === x.key ? 1 : 0;
    if (x.type === "multi" && Array.isArray(p) && Array.isArray(x.key) && x.key.length) {
      const key = new Set(x.key);
      const wrongN = x.options.length - key.size;
      const hit = (p as number[]).filter((i) => key.has(i)).length;
      const bad = (p as number[]).filter((i) => !key.has(i)).length;
      return Math.max(0, hit / key.size - (wrongN ? bad / wrongN : 0));
    }
    if (x.type === "match" && Array.isArray(p) && Array.isArray(x.key) && x.key.length) return x.key.filter((k, i) => p[i] === k).length / x.key.length;
    return 0;
  }
  // A keyword matches at the start of a word ("dampen" matches "dampens", "low" not "below");
  // a keyword with CJK characters matches anywhere (no spaces between words).
  const kwHits = (x: ClientQuestion, text: string) => x.keywords.map((g) => g.some((w) => {
    const k = w.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(/[\u3000-\u9fff\uac00-\ud7af]/.test(w) ? k : `(?:^|[^\\p{L}\\p{N}])${k}`, "iu").test(text);
  }));
  const refOf = (x: ClientQuestion) => x.ref ?? topicOf.get(x.topic)?.ref ?? null;

  function stats() {
    const pool = B.questions.filter((x) => S.set.kind === "both" || x.kind === S.set.kind);
    let done = 0, ok = 0; // ok = sum of scores (partial credit)
    for (const x of pool) { const v = scoreOf(x.id); if (v != null) { done++; ok += v; } }
    const nStar = pool.filter((x) => S.star[x.id]).length;
    const el = document.querySelector<HTMLElement>("[data-stats]");
    if (el) el.innerHTML = `<span><b>${pool.length}</b>${t().total}</span><span><b>${done}</b>${t().done}</span><span><b>${done ? Math.round((ok / done) * 100) : 0}%</b>${t().acc}</span><span><b>${nStar}</b>${t().stars}</span>`;
    // Per topic: the green part is the points earned, the red part the points lost.
    const by = new Map<string, { n: number; ok: number; no: number }>();
    for (const x of pool) {
      const b = by.get(x.topic) ?? { n: 0, ok: 0, no: 0 };
      b.n++;
      const v = scoreOf(x.id);
      if (v != null) { b.ok += v; b.no += 1 - v; }
      by.set(x.topic, b);
    }
    const box = document.querySelector<HTMLElement>("[data-topics]");
    if (box) box.innerHTML = B.topics.filter((tp) => by.has(tp.id)).map((tp) => {
      const b = by.get(tp.id)!;
      return `<button type="button" class="bk-trow${S.set.topic === tp.id ? " on" : ""}" data-topic="${esc(tp.id)}"><span>${esc(tp.label[ui()])}</span><span class="bk-muted">${Math.round(b.ok + b.no)}/${b.n}</span><span class="bk-track"><i style="width:${(b.ok / b.n) * 100}%;background:var(--bk-ok)"></i><i style="width:${(b.no / b.n) * 100}%;background:var(--bk-no)"></i></span></button>`;
    }).join("");
  }

  function grid() {
    const g = document.querySelector<HTMLElement>("[data-grid]");
    const n = document.querySelector<HTMLElement>("[data-sheet-count]");
    if (n) n.textContent = view.length ? `(${view.length})` : "";
    if (g) g.innerHTML = view.map((x, i) => {
      const s = status(x.id);
      return `<button type="button" class="bk-cell${s === "ok" ? " ok" : s === "no" ? " no" : s === "part" ? " part" : ""}${i === cur ? " cur" : ""}${S.star[x.id] ? " st" : ""}" data-go="${i}" aria-label="${esc(t().cell(i + 1))}"${i === cur ? ' aria-current="true"' : ""}>${i + 1}</button>`;
    }).join("");
  }

  function answerHtml(x: ClientQuestion): string {
    if (x.type === "single" && typeof x.key === "number") return x.options[x.key] ? h(x.options[x.key]!) : "";
    if (x.type === "multi" && Array.isArray(x.key)) return x.key.map((k) => `• ${x.options[k] ? h(x.options[k]!) : ""}`).join("<br>");
    if (x.type === "match" && Array.isArray(x.key)) return x.key.map((k, i) => `${x.rows[i] ? h(x.rows[i]!) : ""} → ${x.options[k] ? h(x.options[k]!) : ""}`).join("<br>");
    return "";
  }

  // Review mode: the whole filtered list with every answer shown (no answering, no records).
  function renderReview() {
    const L = t();
    html.dataset["bankMode"] = "review";
    card!.setAttribute("aria-live", "off"); // don't read out the whole list
    if (!view.length) { card!.innerHTML = `<p class="bk-empty">${esc(L.none)}</p>`; grid(); writeUrl(); return; }
    card!.innerHTML = view.map((x, i) => {
      const tp = topicOf.get(x.topic);
      const last = S.ans[x.id];
      const meta = `<div class="bk-meta"><span class="bk-tag">${esc(tp ? tp.label[ui()] : x.topic)}</span>${hasBoth && x.kind === "pred" ? `<span class="bk-tag pred">${esc(B.kindLabels.pred[ui()])}</span>` : ""}${x.src.length ? `<span>${x.src.map(esc).join(" · ")}</span>` : ""}<span class="bk-pos">${i + 1} / ${view.length}${last ? " · " + esc(L.last(scoreOf(x.id) ?? 0, last.n)) : ""}</span>` +
        `<button type="button" class="bk-star" data-star-id="${esc(x.id)}" aria-pressed="${!!S.star[x.id]}" aria-label="${esc(L.star)}" title="${esc(L.star)}"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 2.8l2.85 5.78 6.38.93-4.62 4.5 1.09 6.35L12 17.36l-5.7 3 1.09-6.35-4.62-4.5 6.38-.93z"/></svg></button></div>`;
      let body = "";
      if (x.type === "single" || x.type === "multi") {
        body = `<div class="bk-opts">` + x.options.map((o, j) => {
          const ans = Array.isArray(x.key) ? x.key.includes(j) : x.key === j;
          return `<div class="bk-opt${ans ? " right" : ""}"><span class="bk-mark" aria-hidden="true">${ans ? "✓" : ""}</span><span class="bk-k">${j + 1}</span><span>${h(o)}</span></div>`;
        }).join("") + `</div>`;
      } else if (x.type === "match") {
        body = `<div class="bk-fb markdown-body"><p><b>${esc(L.answer)}:</b><br>${answerHtml(x)}</p></div>`;
      } else {
        body = `<div class="bk-fb markdown-body">` +
          (x.keywords.length ? `<div class="bk-kw">${x.keywords.map((g) => `<span class="hit">${esc(g[0] ?? "")}</span>`).join("")}</div>` : "") +
          `<p><b>${esc(L.model)}:</b></p>${x.model ? h(x.model) : ""}</div>`;
      }
      const ref = refOf(x);
      const tail = `${x.why ? h(x.why) : ""}${ref ? `<p><a href="${esc(ref[ui()])}" target="_blank" rel="noopener">${esc(L.review)}</a></p>` : ""}`;
      const newGroup = x.group && view[i - 1]?.group?.id !== x.group.id;
      const stem = newGroup ? `<div class="bk-stem prose markdown-body">${h(x.group!.stem)}</div>` : "";
      const head = x.group ? `<p class="bk-part">${esc(L.part(x.group.label, x.group.i + 1, x.group.n))}</p>` : "";
      return `<article class="bk-rv${x.group && !newGroup ? " bk-rv-part" : ""}${i === cur ? " cur" : ""}" id="bk-rv-${i}" data-rv="${i}">${meta}${stem}<div class="bk-q prose markdown-body">${head}${h(x.q)}</div>${body}${tail ? `<div class="bk-fb markdown-body">${tail}</div>` : ""}</article>`;
    }).join("");
    decorate(card!);
    grid();
    writeUrl();
  }

  function render() {
    if (S.set.mode === "review") { card!.classList.remove("bk-split"); renderReview(); return; }
    html.dataset["bankMode"] = "practice";
    card!.classList.toggle("bk-split", !!view[cur]?.group);
    card!.setAttribute("aria-live", "polite");
    const x = view[cur];
    if (!x) { card!.innerHTML = `<p class="bk-empty">${esc(t().none)}</p>`; grid(); writeUrl(); return; }
    const L = t();
    const last = S.ans[x.id];
    const tp = topicOf.get(x.topic);
    const meta = `<div class="bk-meta"><span class="bk-tag">${esc(tp ? tp.label[ui()] : x.topic)}</span>${hasBoth && x.kind === "pred" ? `<span class="bk-tag pred">${esc(B.kindLabels.pred[ui()])}</span>` : ""}${x.src.length ? `<span>${x.src.map(esc).join(" · ")}</span>` : ""}<span class="bk-pos">${cur + 1} / ${view.length}${last && !submitted ? " · " + esc(L.last(scoreOf(x.id) ?? 0, last.n)) : ""}</span>` +
      `<button type="button" class="bk-star" data-act="star" aria-pressed="${!!S.star[x.id]}" aria-label="${esc(L.star)}" title="${esc(L.star)}" aria-keyshortcuts="s"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 2.8l2.85 5.78 6.38.93-4.62 4.5 1.09 6.35L12 17.36l-5.7 3 1.09-6.35-4.62-4.5 6.38-.93z"/></svg></button></div>`;
    const hide = S.set.recall && !revealed && !submitted && x.type !== "short";
    let body = "";
    if (hide) {
      body = `<textarea data-recall placeholder="${esc(L.recallPh)}">${esc(recallText)}</textarea><div class="bk-acts"><button type="button" class="bk-btn bk-pri" data-act="reveal">${esc(L.reveal)}</button></div>`;
    } else if (x.type === "match") {
      const p = (Array.isArray(pick) ? pick : []) as (number | null)[];
      body = x.rows.map((row, i) => {
        const k = Array.isArray(x.key) ? x.key[i] : undefined;
        const st = submitted ? (p[i] === k ? " right" : " miss") : "";
        return `<div class="bk-mrow${st}"><div>${h(row)}</div><select class="bk-select" data-row="${i}"${submitted ? " disabled" : ""}><option value="">${esc(L.choose)}</option>${x.options.map((o, j) => `<option value="${j}"${p[i] === j ? " selected" : ""}>${esc(o[ui()].replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'"))}</option>`).join("")}</select></div>`;
      }).join("");
    } else if (x.type === "short") {
      // A code answer starts from the question's starter code (Reset brings it back).
      if (x.answerCode && x.starter && pick == null) pick = x.starter;
      const text = typeof pick === "string" ? pick : "";
      body = x.answerCode
        ? editorHtml({ text, lang: x.answerCode, readOnly: submitted, placeholder: L.codePh(x.answerCode), resetLabel: L.codeReset, hasStarter: !!x.starter })
        : `<textarea data-short maxlength="3000" placeholder="${esc(L.shortPh)}"${submitted ? " readonly" : ""}>${esc(text)}</textarea>`;
    } else {
      const multi = x.type === "multi";
      // Short choices (letters, numbers) sit side by side so the question stays in view.
      const compact = x.options.every((o) => h(o).replace(/<[^>]*>/g, "").trim().length <= 8);
      body = `<div class="bk-opts${compact ? " bk-opts-compact" : ""}" role="${multi ? "group" : "radiogroup"}">` + x.options.map((o, i) => {
        const on = multi ? Array.isArray(pick) && (pick as number[]).includes(i) : pick === i;
        let cls = on ? " sel" : "";
        if (submitted) { const ans = multi ? Array.isArray(x.key) && x.key.includes(i) : x.key === i; cls = ans ? " right" : on ? " miss" : ""; }
        return `<label class="bk-opt${cls}"><input type="${multi ? "checkbox" : "radio"}" name="bk-o" data-opt="${i}"${on ? " checked" : ""}${submitted ? " disabled" : ""}><span class="bk-k">${i + 1}</span><span>${h(o)}</span></label>`;
      }).join("") + `</div>${multi ? `<p class="bk-legend">${esc(L.multi)}</p>` : ""}`;
    }

    if (!hide && recallText.trim()) body = `<div class="bk-fb bk-mine"><p><b>${esc(L.mine)}</b></p><p class="bk-ai">${esc(recallText)}</p></div>` + body;
    let fb = "";
    const ref = refOf(x);
    const tail = `${x.why ? h(x.why) : ""}${ref ? `<p><a href="${esc(ref[ui()])}" target="_blank" rel="noopener">${esc(L.review)}</a></p>` : ""}`;
    if (submitted && x.type !== "short") {
      const v = scoreAnswer(x, pick);
      const ok = v >= 1;
      fb = `<div class="bk-fb markdown-body ${ok ? "ok" : v > 0 ? "part" : "no"}"><h3>${esc(ok ? L.right : v > 0 ? L.partial(v) : L.wrong)}</h3>${ok ? "" : `<p><b>${esc(L.answer)}:</b><br>${answerHtml(x)}</p>`}${tail}</div>`;
    } else if (submitted && x.type === "short") {
      const hits = kwHits(x, typeof pick === "string" ? pick : "");
      // With an AI grader the answer is graded on submit and the model answer (and the
      // keywords, which give it away) stay folded behind "Show the answer".
      const open = !B.grader.ai || showModel || marked;
      const aiLine = aiBusy()
        ? `<div class="bk-ai bk-ai-wait">${esc(L.aiWait(Math.floor((Date.now() - aiStart) / 1000)))}</div>`
        : aiNote ? `<div class="bk-ai" aria-live="polite">${esc(aiNote)}</div>` : "";
      const mv = scoreOf(x.id) ?? 0;
      fb = `<div class="bk-fb markdown-body${marked ? (mv >= 1 ? " ok" : mv > 0 ? " part" : " no") : ""}">` +
        aiLine +
        (open
          ? (x.keywords.length ? `<p><b>${esc(L.kw(hits.filter(Boolean).length, hits.length))}</b></p><div class="bk-kw">${x.keywords.map((g, i) => `<span class="${hits[i] ? "hit" : ""}">${esc(g[0] ?? "")}</span>`).join("")}</div>` : "") +
            `<p><b>${esc(L.model)}:</b></p>${x.model ? h(x.model) : ""}${tail}`
          : `<div class="bk-acts"><button type="button" class="bk-btn" data-act="show-model">${esc(L.showModel)}</button></div>`) +
        (marked
          ? `<h3>${esc(mv >= 1 ? L.right : mv > 0 ? L.partial(mv) : L.wrong)}</h3>`
          : `<p><b>${esc(L.selfMark)}</b></p><div class="bk-acts">${aiScore != null ? `<button type="button" class="bk-btn primary" data-act="mark-ai">${esc(L.useAi(aiScore))}</button>` : ""}<button type="button" class="bk-btn" data-act="mark-ok">${esc(L.iWasRight)}</button><button type="button" class="bk-btn" data-act="mark-part">${esc(L.iWasPart)}</button><button type="button" class="bk-btn" data-act="mark-no">${esc(L.iWasWrong)}</button>${B.grader.ai && !aiBusy() ? `<button type="button" class="bk-btn" data-act="ai">${esc(aiNote ? L.aiAgain : L.ai)}</button>` : ""}</div>`) +
        `</div>`;
    }

    const acts = `<div class="bk-acts"><button type="button" class="bk-btn" data-act="prev"${cur ? "" : " disabled"}>${esc(L.prev)}</button>` +
      (hide ? "" : submitted ? `<button type="button" class="bk-btn bk-pri" data-act="next">${esc(L.next)}</button><button type="button" class="bk-btn" data-act="retry">${esc(L.retry)}</button>` : `<button type="button" class="bk-btn bk-pri" data-act="submit">${esc(L.submit)}</button>`) +
      (!submitted && !hide ? `<button type="button" class="bk-btn" data-act="skip">${esc(L.skip)}</button>` : "") + `</div>`;
    // The buttons sit right under the answer, above the feedback, so Submit and
    // Next are in the same spot (feedback appears below them, not above).
    // The question block is kept while the same question stays on screen (picking an
    // option, submitting, starring re-render only the rest), so a drawn Mermaid figure
    // or an expanded code block isn't rebuilt on every click.
    // A part of a multi-part question shows the shared stem above it; the stem block is
    // kept too while moving between parts of the same question.
    const qKey = `${x.id}|${ui()}`;
    const stemKey = x.group ? `${x.group.id}|${ui()}` : "";
    const qEl = card!.querySelector<HTMLElement>(":scope > .bk-q");
    if (qEl && qEl.dataset["key"] === qKey) {
      for (const el of [...card!.children]) if (el !== qEl && !el.classList.contains("bk-stem")) el.remove();
      card!.insertAdjacentHTML("afterbegin", meta);
      qEl.insertAdjacentHTML("afterend", `${body}${acts}${fb}`);
    } else {
      const oldStem = card!.querySelector<HTMLElement>(":scope > .bk-stem");
      const keepStem = !!(x.group && oldStem && oldStem.dataset["key"] === stemKey);
      const stem = x.group ? `<div class="bk-stem prose markdown-body" data-key="${esc(stemKey)}">${keepStem ? "" : h(x.group.stem)}</div>` : "";
      const head = x.group ? `<p class="bk-part">${esc(L.part(x.group.label, x.group.i + 1, x.group.n))}</p>` : "";
      card!.innerHTML = `${meta}${stem}<div class="bk-q prose markdown-body" data-key="${esc(qKey)}">${head}${h(x.q)}</div>${body}${acts}${fb}`;
      if (keepStem) card!.querySelector(":scope > .bk-stem")!.replaceWith(oldStem!);
      else if (x.group) decorate(card!.querySelector<HTMLElement>(":scope > .bk-stem")!);
      decorate(card!.querySelector<HTMLElement>(":scope > .bk-q")!);
    }
    grid();
    writeUrl();
  }

  function go(i: number, scroll = true) {
    if (!view.length) { render(); return; }
    cur = ((i % view.length) + view.length) % view.length;
    if (S.set.mode === "review") {
      // Move the marker and scroll; the list itself doesn't change.
      if (!card!.querySelector(".bk-rv")) renderReview();
      card!.querySelectorAll(".bk-rv.cur").forEach((el) => el.classList.remove("cur"));
      const el = card!.querySelector<HTMLElement>(`#bk-rv-${cur}`);
      el?.classList.add("cur");
      if (scroll) el?.scrollIntoView({ block: "start" });
      grid(); writeUrl();
      return;
    }
    pick = null; submitted = false; revealed = false; aiNote = ""; aiScore = null; marked = false; recallText = ""; showModel = false; attemptNo++;
    render();
  }
  function record(x: ClientQuestion, score: number) {
    const v = Math.min(1, Math.max(0, score));
    const a = S.ans[x.id] ?? { n: 0, c: 0, ok: false, s: 0, at: 0 };
    S.ans[x.id] = { n: a.n + 1, c: a.c + v, ok: v >= 1, s: v, at: Date.now() };
    save(); stats();
  }
  function submit() {
    const x = view[cur];
    if (!x || submitted) return;
    if (x.type === "short") {
      if (typeof pick !== "string" || !pick.trim()) return;
      submitted = true; render();
      if (B.grader.ai) void aiGrade();
      return;
    }
    if (x.type === "match") { if (!Array.isArray(pick) || x.rows.some((_, i) => (pick as (number | null)[])[i] == null)) return; }
    else if (pick == null || (Array.isArray(pick) && !pick.length)) return;
    submitted = true;
    record(x, scoreAnswer(x, pick));
    render();
  }
  // Filters changed: in review mode rebuild the list (no scrolling), otherwise reopen the current question.
  function rerender() { build(); stats(); if (S.set.mode === "review") renderReview(); else go(cur); }

  async function aiGrade(again = false) {
    const x = view[cur];
    if (!x || !B.grader.ai || typeof pick !== "string" || aiBusy()) return;
    const aiModel = x.aiModel ?? B.grader.model;
    const cacheKey = `${x.id}\u0000${ui()}\u0000${aiModel ?? ""}\u0000${pick.trim()}`;
    const cached = aiCache.get(cacheKey);
    if (cached && !again) { aiNote = cached.note; aiScore = cached.score; render(); return; }
    aiPending = attemptNo;
    aiStart = Date.now();
    aiNote = "";
    aiScore = null;
    const attempt = attemptNo;
    render();
    // Seconds counter while waiting (updates only the status line).
    const tick = setInterval(() => {
      const el = card!.querySelector<HTMLElement>(".bk-ai-wait");
      if (el) el.textContent = t().aiWait(Math.floor((Date.now() - aiStart) / 1000));
    }, 1000);
    const req: GradeRequest = { bank: B.id, id: x.id, lang: ui(), question: x.plain, model: x.modelPlain, keywords: x.keywords, answer: pick, ...(x.answerCode ? { answerCode: x.answerCode } : {}), ...(B.grader.instructions ? { instructions: B.grader.instructions } : {}), ...(x.rubric ? { rubric: x.rubric } : {}), ...(aiModel ? { aiModel } : {}) };
    try {
      const r = await fetch(B.grader.ai, { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "omit", body: JSON.stringify(req) });
      const data = (await r.json().catch(() => null)) as (GradeResponse & { error?: unknown }) | null;
      if (attempt !== attemptNo || view[cur] !== x || !submitted) return; // the reader moved on
      if (!r.ok || !data || !Object.hasOwn(t().verdict, data.verdict)) {
        // The endpoint's own message (rate limit, daily quota) when it sent one.
        aiNote = r.ok || typeof data?.error !== "string" ? t().aiFail : data.error;
      } else {
        aiNote = `${t().verdict[data.verdict]}${typeof data.score === "number" ? ` (${Math.round(data.score * 100)}%)` : ""}${typeof data.feedback === "string" && data.feedback ? `\n${data.feedback}` : ""}`;
        // The score offered as the mark: the grader's own, or its verdict's (partial = 50%).
        aiScore = typeof data.score === "number" && data.score >= 0 && data.score <= 1 ? data.score : data.verdict === "correct" ? 1 : data.verdict === "partial" ? 0.5 : 0;
        aiCache.set(cacheKey, { note: aiNote, score: aiScore });
      }
    } catch {
      if (attempt !== attemptNo || view[cur] !== x || !submitted) return;
      aiNote = t().aiFail;
    } finally {
      if (aiPending === attempt) aiPending = null;
      clearInterval(tick);
    }
    render();
  }

  // ---- Events ----
  card.addEventListener("change", (e) => {
    const el = e.target as HTMLInputElement | HTMLSelectElement;
    const x = view[cur];
    if (!x) return;
    if (el.dataset["opt"] != null) {
      const i = Number(el.dataset["opt"]);
      if (x.type === "multi") { const s = new Set(Array.isArray(pick) ? (pick as number[]) : []); (el as HTMLInputElement).checked ? s.add(i) : s.delete(i); pick = [...s]; }
      else pick = i;
      render();
    } else if (el.dataset["row"] != null) {
      const arr = (Array.isArray(pick) ? pick : new Array<number | null>(x.rows.length).fill(null)) as (number | null)[];
      arr[Number(el.dataset["row"])] = el.value === "" ? null : Number(el.value);
      pick = arr;
    }
  });
  card.addEventListener("input", (e) => {
    const el = e.target as HTMLElement;
    if (el.hasAttribute("data-short")) {
      pick = (el as HTMLTextAreaElement).value;
      if (el.classList.contains("bk-code")) refresh(el as HTMLTextAreaElement);
    }
    else if (el.hasAttribute("data-recall")) recallText = (el as HTMLTextAreaElement).value;
  });
  document.addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>("button");
    if (!b) return;
    const x = view[cur];
    const act = b.dataset["act"];
    if (b.dataset["go"] != null) go(Number(b.dataset["go"]));
    else if (b.dataset["topic"] != null) { S.set.topic = S.set.topic === b.dataset["topic"] ? "all" : b.dataset["topic"]!; syncControls(); save(); cur = 0; rerender(); }
    else if (b.dataset["mode"] != null && b.closest("[data-mode-seg]")) { S.set.mode = b.dataset["mode"] === "review" ? "review" : "practice"; attemptNo++; syncControls(); save(); card!.innerHTML = ""; rerender(); if (S.set.mode === "review") go(cur); }
    else if (b.dataset["starId"] != null) { const id = b.dataset["starId"]!; S.star[id] = !S.star[id]; save(); stats(); b.setAttribute("aria-pressed", String(!!S.star[id])); grid(); }
    else if (b.dataset["kind"] != null && b.closest("[data-kind-seg]")) { S.set.kind = b.dataset["kind"] as Settings["kind"]; syncControls(); save(); cur = 0; rerender(); }
    else if (act === "submit") submit();
    else if (act === "retry" && x) {
      // Keep the answer, unlock it, and grade the next submit as a new attempt.
      submitted = false; aiNote = ""; aiScore = null; marked = false; showModel = false; attemptNo++;
      render();
      card!.querySelector<HTMLElement>("textarea[data-short], .bk-opts input:not(:disabled), select[data-row]")?.focus();
    }
    else if (act === "next" || act === "skip") go(cur + 1);
    else if (act === "prev") go(cur - 1);
    else if (act === "reveal") { revealed = true; render(); }
    else if (act === "star" && x) { S.star[x.id] = !S.star[x.id]; save(); stats(); render(); card!.querySelector<HTMLElement>('[data-act="star"]')?.focus(); }
    else if ((act === "mark-ok" || act === "mark-part" || act === "mark-no" || act === "mark-ai") && x && !marked) {
      const v = act === "mark-ok" ? 1 : act === "mark-part" ? 0.5 : act === "mark-ai" ? (aiScore ?? 0) : 0;
      marked = true; record(x, v); render();
    }
    else if (act === "ai") void aiGrade(true);
    else if (act === "show-model") { showModel = true; render(); }
    else if (act === "code-reset" && x) {
      const ta = card!.querySelector<HTMLTextAreaElement>("textarea.bk-code");
      if (ta && !ta.readOnly) { ta.value = x.starter ?? ""; pick = ta.value; refresh(ta); ta.focus(); }
    }
    else if (act === "export") doExport();
    else if (act === "import") dialog(t().importT, t().importP, "", false, (v) => { try { merge(JSON.parse(v)); save(); rerender(); } catch { dialog(t().importT, t().importBad, null, true, null); } });
    else if (act === "reset") dialog(t().resetT, t().resetP, null, true, () => { S.ans = {}; S.star = {}; save(); rerender(); });
  });
  // Code answers: Tab indents (4 spaces) instead of moving focus; Esc leaves the box
  // so the keyboard can still Tab out.
  card!.addEventListener("keydown", (e) => {
    const ta = e.target as HTMLTextAreaElement;
    if (!ta.classList?.contains("bk-code") || ta.readOnly) return;
    editorKey(e, ta);
  });
  // The highlighted copy under a code box follows its horizontal scroll.
  card!.addEventListener("scroll", (e) => {
    const ta = e.target as HTMLElement;
    if (ta.classList?.contains("bk-code")) ta.parentElement!.querySelector<HTMLElement>(".bk-ed-hl")!.scrollLeft = ta.scrollLeft;
  }, true);
  document.addEventListener("keydown", (e) => {
    // Leave focused controls and links their own keys (Enter on a link or button, arrows in a field).
    if ((e.target as HTMLElement).closest?.("a, button, summary, input, textarea, select, [contenteditable]") || dlg?.open || e.metaKey || e.ctrlKey || e.altKey) return;
    const x = view[cur];
    if (!x) return;
    if (S.set.mode === "review") {
      if (e.key === "ArrowRight" || e.key === "j") go(cur + 1);
      else if (e.key === "ArrowLeft" || e.key === "k") go(cur - 1);
      return;
    }
    if (e.key === "Enter") { e.preventDefault(); if (submitted) go(cur + 1); else submit(); }
    else if (e.key === "ArrowRight") go(cur + 1);
    else if (e.key === "ArrowLeft") go(cur - 1);
    else if (e.key === "s" || e.key === "S") { S.star[x.id] = !S.star[x.id]; save(); stats(); render(); }
    else if (/^[1-9]$/.test(e.key) && !submitted && (x.type === "single" || x.type === "multi") && !(S.set.recall && !revealed)) {
      const i = Number(e.key) - 1;
      if (i >= x.options.length) return;
      if (x.type === "multi") { const s = new Set(Array.isArray(pick) ? (pick as number[]) : []); s.has(i) ? s.delete(i) : s.add(i); pick = [...s]; }
      else pick = i;
      render();
    }
  });

  // ---- Filters ----
  const ctl = <E extends HTMLElement>(k: string) => document.querySelector<E>(`[data-f="${k}"]`);
  function syncControls() {
    document.querySelectorAll<HTMLButtonElement>("[data-mode-seg] [data-mode]").forEach((b) => {
      const on = b.dataset["mode"] === S.set.mode;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", String(on));
    });
    document.querySelectorAll<HTMLButtonElement>("[data-kind-seg] [data-kind]").forEach((b) => {
      const on = b.dataset["kind"] === S.set.kind;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", String(on));
    });
    const tp = ctl<HTMLSelectElement>("topic"); if (tp) tp.value = S.set.topic;
    const sc = ctl<HTMLSelectElement>("source"); if (sc) sc.value = S.set.source;
    const st = ctl<HTMLSelectElement>("status"); if (st) st.value = S.set.status;
    const od = ctl<HTMLSelectElement>("order"); if (od) od.value = S.set.order;
    const rc = ctl<HTMLInputElement>("recall"); if (rc) rc.checked = S.set.recall;
    const q = ctl<HTMLInputElement>("q"); if (q) q.value = S.set.q;
  }
  for (const k of ["topic", "source", "status", "order"] as const) ctl<HTMLSelectElement>(k)?.addEventListener("change", (e) => {
    (S.set as Record<string, unknown>)[k] = (e.target as HTMLSelectElement).value;
    // A source with no question of the current kind (e.g. predicted questions while "Past exams" is on) widens the kind.
    if (k === "source" && S.set.source !== "all" && S.set.kind !== "both" && !B.questions.some((x) => x.kind === S.set.kind && fromSource(x, S.set.source))) { S.set.kind = "both"; syncControls(); }
    if (k === "order") S.seed = Math.floor(Math.random() * 1e9);
    cur = 0; save(); rerender();
  });
  ctl<HTMLInputElement>("recall")?.addEventListener("change", (e) => { S.set.recall = (e.target as HTMLInputElement).checked; save(); revealed = false; render(); });
  let timer = 0;
  ctl<HTMLInputElement>("q")?.addEventListener("input", (e) => {
    S.set.q = (e.target as HTMLInputElement).value;
    clearTimeout(timer);
    timer = window.setTimeout(() => { cur = 0; save(); rerender(); }, S.set.mode === "review" ? 350 : 150);
  });

  // ---- Dialog (export / import / reset) ----
  const dlg = document.querySelector<HTMLDialogElement>("[data-dialog]");
  let onOk: ((v: string) => void) | null = null;
  function dialog(title: string, text: string, box: string | null, readOnly: boolean, ok: ((v: string) => void) | null) {
    if (!dlg) return;
    dlg.querySelector("[data-dlg-title]")!.textContent = title;
    dlg.querySelector("[data-dlg-text]")!.textContent = text;
    const ta = dlg.querySelector<HTMLTextAreaElement>("[data-dlg-box]")!;
    ta.hidden = box == null; ta.value = box ?? ""; ta.readOnly = readOnly;
    onOk = ok;
    dlg.showModal();
    if (box != null) ta.select();
  }
  dlg?.querySelector("[data-dlg-ok]")?.addEventListener("click", () => { const f = onOk; const v = dlg.querySelector<HTMLTextAreaElement>("[data-dlg-box]")!.value; dlg.close(); f?.(v); });
  dlg?.querySelector("[data-dlg-no]")?.addEventListener("click", () => dlg.close());
  async function doExport() {
    const text = JSON.stringify({ bank: B.id, ans: S.ans, star: S.star });
    try { await navigator.clipboard.writeText(text); dialog(t().exportT, t().exportP, text, true, null); }
    catch { dialog(t().exportT, t().exportManual, text, true, null); }
  }

  // ---- Language ----
  function uiText() {
    const l = ui();
    document.querySelectorAll<HTMLOptionElement>(".bk-bar option").forEach((o) => { const v = o.getAttribute(l === "zh-CN" ? "data-zh-cn" : "data-en-us"); if (v) o.textContent = v; });
    const q = ctl<HTMLInputElement>("q");
    if (q) { const ph = q.getAttribute(l === "zh-CN" ? "data-ph-zh-cn" : "data-ph-en-us") ?? ""; q.placeholder = ph; q.setAttribute("aria-label", ph); }
  }
  new MutationObserver(() => { uiText(); stats(); render(); }).observe(html, { attributes: true, attributeFilter: ["data-notes-lang"] });

  // Copy / collapse buttons on code blocks, the same as on note pages.
  bindCodeUi(card!, ui);

  // ---- Address bar ----
  // ?id=<question>&kind=&topic=&source=&status=&order=&q=<search>, only the values that
  // differ from the defaults; other parameters (?lang=) are left alone. The URL
  // wins over saved settings on load, so a shared link opens the same question.
  const P = { id: "id", mode: "mode", kind: "kind", topic: "topic", source: "source", status: "status", order: "order", q: "q" } as const;
  function readUrl(): string | null {
    const u = new URLSearchParams(location.search);
    if (u.get(P.mode) === "review") S.set.mode = "review"; else if (u.get(P.mode) === "practice") S.set.mode = "practice";
    const kind = u.get(P.kind), topic = u.get(P.topic), status = u.get(P.status), order = u.get(P.order), q = u.get(P.q);
    if (kind === "real" || kind === "pred" || kind === "both") S.set.kind = hasBoth ? kind : "both";
    if (topic && (topic === "all" || topicOf.has(topic))) S.set.topic = topic;
    const source = u.get(P.source);
    if (source && (source === "all" || sourceOf.has(source))) S.set.source = source;
    if (status === "all" || status === "fresh" || status === "wrong" || status === "star") S.set.status = status;
    if (order === "seq" || order === "shuf") S.set.order = order;
    if (q != null) S.set.q = q;
    const id = u.get(P.id);
    return id && B.questions.some((x) => x.id === id) ? id : null;
  }
  function writeUrl() {
    const u = new URLSearchParams(location.search);
    const d = defaults.set;
    const put = (k: string, v: string, def: string) => { if (v && v !== def) u.set(k, v); else u.delete(k); };
    put(P.mode, S.set.mode, d.mode); put(P.kind, S.set.kind, d.kind); put(P.topic, S.set.topic, d.topic); put(P.source, S.set.source, d.source); put(P.status, S.set.status, d.status);
    put(P.order, S.set.order, d.order); put(P.q, S.set.q.trim(), "");
    put(P.id, view[cur]?.id ?? "", "");
    const qs = u.toString();
    const next = location.pathname + (qs ? `?${qs}` : "") + location.hash;
    if (next !== location.pathname + location.search + location.hash) history.replaceState(history.state, "", next);
  }

  const startId = readUrl();
  save();
  syncControls();
  uiText();
  build();
  if (startId && !view.some((x) => x.id === startId)) {
    // The linked question is filtered out: widen the filters until it shows.
    S.set = { ...S.set, kind: "both", topic: "all", source: "all", status: "all", q: "" };
    syncControls(); save(); build();
  }
  stats();
  // Scroll to the linked question only when the link named one.
  go(startId ? Math.max(0, view.findIndex((x) => x.id === startId)) : 0, !!startId);
}
