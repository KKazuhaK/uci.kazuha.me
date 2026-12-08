// Question bank page (pages/notes/[course]/question-bank/[bank]/). Reads the rendered bank from
// <script id="bank-data">, shows one question at a time and keeps progress in localStorage
// (kzh-bank:<COURSE>/<slug>). Spec: docs/question-banks.md.
import type { ClientBank, ClientCell, ClientQuestion, GradeModel, Html } from "../lib/banks";
import { bindCodeUi } from "./reader/code-ui";
import { applyMermaidRendering } from "./reader/mermaid";
import { applyVizRendering } from "./reader/viz";
import { editorHtml, editorKey, refresh } from "./code-editor";

type Lang = "en-US" | "zh-CN";
// n attempts; c = sum of scores; s = the latest attempt's score, 0–1 (partial credit); ok = s === 1.
type Rec = { n: number; c: number; ok: boolean; at: number; s?: number };
type Settings = { mode: "practice" | "review"; kind: "real" | "pred" | "both"; topic: string; source: string; status: "all" | "fresh" | "wrong" | "star"; order: "seq" | "shuf"; recall: boolean; q: string };
type Store = { v: 1; ans: Record<string, Rec>; star: Record<string, boolean>; set: Settings; seed: number };
type Pick = number | number[] | (number | null)[] | string | string[][] | null;

/** What an AI grader endpoint receives (POST, JSON) and must answer. See docs/question-banks.md. */
export interface GradeRequest { bank: string; id: string; lang: Lang; question: string; model: string; keywords: string[][]; answer: string; answerCode?: string; instructions?: string; rubric?: string; aiModel?: GradeModel /* a site model id (e.g. "glm-5.3-flash") or a Workers AI id, for everyone or per sign-in state; per state, the question's answer.aiModel, else the bank's grader.ai.model */; token?: string /* Ask AI sign-in (SSO or access code), only sent to ASK_AI_WORKER_ORIGIN */; pass?: string /* Turnstile pass from the page's chat widget, only sent to ASK_AI_WORKER_ORIGIN */ }

// The Ask AI worker. The reader's Ask AI sign-in (token from /tools/ask-ai/, SSO or
// access code) goes with grade requests to it, never to another grader endpoint.
const ASK_AI_WORKER_ORIGIN = "https://ask-ai.uci.kazuha.me";
// The grading model per sign-in state: the question's choice for a state, else the bank's;
// one id when both states agree, undefined when neither names one (the worker's defaults).
function mergeGradeModel(bank: GradeModel | null, question: GradeModel | null): GradeModel | undefined {
  const split = (m: GradeModel | null) => (m == null ? {} : typeof m === "string" ? { signedOut: m, signedIn: m } : m);
  const b = split(bank), q = split(question);
  const signedOut = q.signedOut ?? b.signedOut, signedIn = q.signedIn ?? b.signedIn;
  if (signedOut === signedIn) return signedOut;
  return { ...(signedOut ? { signedOut } : {}), ...(signedIn ? { signedIn } : {}) };
}

function readAskAiToken(endpoint: string): string | undefined {
  try {
    if (new URL(endpoint).origin !== ASK_AI_WORKER_ORIGIN) return undefined;
    const tok = localStorage.getItem("kazuha_chat_token");
    if (!tok) return undefined;
    const p = JSON.parse(atob(tok.split(".")[1]!.replace(/-/g, "+").replace(/_/g, "/"))) as { exp?: number };
    return p.exp && p.exp > Date.now() / 1000 ? tok : undefined;
  } catch { return undefined; }
}
// The Turnstile pass the Ask AI worker wants (chat-widget.js gets and caches it); undefined
// when the widget isn't on the page or the check fails, so the worker's error shows.
declare global { interface Window { kzhAskAiPass?: { get(force?: boolean): Promise<string> } } }
async function askAiPass(endpoint: string, force = false): Promise<string | undefined> {
  try {
    if (new URL(endpoint).origin !== ASK_AI_WORKER_ORIGIN || !window.kzhAskAiPass) return undefined;
    return (await window.kzhAskAiPass.get(force)) || undefined;
  } catch { return undefined; }
}
// Own API keys (public/assets/js/byok.js, loaded by the page when the bank has an AI grader):
// added on the Ask AI page and sent from this browser straight to the provider.
type ByokEntry = { id: string; provider: string; baseUrl: string; key: string; model: string };
declare global { interface Window { kzhByok?: {
  loadKeys(): ByokEntry[]; label(e: ByokEntry): string;
  complete(e: ByokEntry, o: { system?: string; messages: { role: "user"; content: string }[]; maxTokens?: number }): Promise<string>;
} } }
const GRADER_KEY = "kzh-bank-grader"; // "" = the site's AI, else an own key's id
const ownKeys = (): ByokEntry[] => { try { return window.kzhByok?.loadKeys() ?? []; } catch { return []; } };
function ownGrader(endpoint: string): ByokEntry | undefined {
  try { if (new URL(endpoint).origin !== ASK_AI_WORKER_ORIGIN) return undefined; } catch { return undefined; }
  let id = "";
  try { id = localStorage.getItem(GRADER_KEY) || ""; } catch { /* storage blocked */ }
  return id ? ownKeys().find((e) => e.id === id) : undefined;
}
// The worker's parseGrade: the last balanced {...} that is a valid grade, else null.
function parseGrade(text: string): GradeResponse | null {
  const s = text.replace(/<think>[\s\S]*?<\/think>/g, "");
  let last: GradeResponse | null = null;
  for (let i = s.indexOf("{"); i !== -1; i = s.indexOf("{", i + 1)) {
    let depth = 0, inStr = false, esc = false;
    for (let j = i; j < s.length; j++) {
      const ch = s[j];
      if (inStr) { if (esc) esc = false; else if (ch === "\\") esc = true; else if (ch === '"') inStr = false; continue; }
      if (ch === '"') inStr = true;
      else if (ch === "{") depth++;
      else if (ch === "}" && --depth === 0) {
        let o: { verdict?: unknown; score?: unknown; feedback?: unknown };
        try { o = JSON.parse(s.slice(i, j + 1)); } catch { break; }
        if (!o || (o.verdict !== "correct" && o.verdict !== "partial" && o.verdict !== "incorrect")) break;
        const res: GradeResponse = { verdict: o.verdict };
        const sc = Number(o.score);
        if (o.score !== undefined && Number.isFinite(sc)) res.score = Math.min(1, Math.max(0, sc));
        if (typeof o.feedback === "string" && o.feedback.trim()) res.feedback = o.feedback.trim().slice(0, 1200);
        last = res;
        break;
      }
    }
  }
  return last;
}
export interface GradeResponse { verdict: "correct" | "partial" | "incorrect"; score?: number; feedback?: string }

const T = {
  "en-US": {
    total: "questions", done: "answered", acc: "correct", stars: "starred",
    submit: "Submit", retry: "Edit and resubmit", next: "Next →", prev: "← Previous", skip: "Skip", star: "Star (S)", reveal: "Show the choices",
    recallPh: "Write your answer and the reason first, then show the choices…", mine: "Your answer", shortPh: "Type your answer…", codePh: (l: string) => `Write your ${langName(l)} code… (Tab indents, Esc leaves the box)`, codeReset: "Reset",
    right: "✓ Right", wrong: "✗ Not quite", answer: "Answer", model: "Model answer", why: "Why", review: "Review in the notes ↗",
    multi: "Select every correct choice.", choose: "— choose —", last: (ok: boolean, n: number) => `last time ${ok ? "✓" : "✗"} (${n}×)`,
    kw: (h: number, n: number) => `Key points covered: ${h} / ${n}`, selfMark: "Grade yourself (tick the rubric items you earned, or enter the points):", saveScore: "Record score", full: "Full marks", zero: "0 points", partial: "◐ Partial credit", pts: (a: string, b: string) => `${a} / ${b} pts`, unitScore: (a: string, b: string) => `Score: ${a} / ${b}`, aiSuggest: (a: string) => `suggested ${a}`,
    ai: "Check with AI", aiAgain: "Check again", aiBusy: "Checking…", aiWait: (s: number) => `AI is checking your answer… ${s}s`, aiFail: "The AI check is unavailable right now.", aiBadReply: "Your model's reply wasn't a grade. Try again, or pick another model.", siteAi: "Site AI", addKey: "Add API key…", showModel: "Show the answer",
    verdict: { correct: "AI: correct", partial: "AI: partly correct", incorrect: "AI: incorrect" },
    part: (label: string, i: number, n: number) => `(${label}) Part ${i} of ${n}`,
    none: "No question matches these filters.", cell: (i: number) => `Question ${i}`,
    tblHint: (hist: boolean) => `Type in the cells (Tab / Enter to move).${hist ? " Several values in one cell = its history, oldest first, separated by spaces: 16 7 means 16 crossed out, then 7." : ""} ∞ can be inf, an edge 1->4 or 1→4, an empty cell blank or –.`,
    resubmit: "Resubmit", showAnswer: "Show the answer",
    editScore: "Change score", aiScored: "scored by AI, change it if you disagree",
    tblCells: (a: number, b: number) => `Cells right: ${a} / ${b}`, tblEmpty: "(empty)", stemLabel: "Question", stemFold: "Fold", stemOpen: "Show all",
    exportT: "Copy progress", exportP: "Copied. Paste it into Import progress on another device.", exportManual: "Select and copy the text below.",
    importT: "Import progress", importP: "Paste copied progress. It is merged with this browser's: each question keeps the newer record, and stars are added.", importBad: "That text isn't progress data for this bank.",
    resetT: "Reset progress?", resetP: "Every answer record and star in this bank is deleted. This can't be undone.",
  },
  "zh-CN": {
    total: "题", done: "已做", acc: "正确率", stars: "星标",
    submit: "提交", retry: "修改后重交", next: "下一题 →", prev: "← 上一题", skip: "跳过", star: "星标（S）", reveal: "显示选项",
    recallPh: "先写下自己的答案和理由，再显示选项…", mine: "你写的答案", shortPh: "写下你的答案…", codePh: (l: string) => `写下你的 ${langName(l)} 代码…（Tab 缩进，Esc 离开输入框）`, codeReset: "重置",
    right: "✓ 答对了", wrong: "✗ 不对", answer: "正确答案", model: "参考答案", why: "解析", review: "回笔记复习 ↗",
    multi: "多选题：选出全部正确项。", choose: "— 选择 —", last: (ok: boolean, n: number) => `上次${ok ? "✓" : "✗"}（${n} 次）`,
    kw: (h: number, n: number) => `覆盖要点：${h} / ${n}`, selfMark: "给自己打分（勾选得到的评分项，或直接填分数）：", saveScore: "记录得分", full: "满分", zero: "0 分", partial: "◐ 部分得分", pts: (a: string, b: string) => `${a} / ${b} 分`, unitScore: (a: string, b: string) => `本题得分：${a} / ${b}`, aiSuggest: (a: string) => `建议 ${a}`,
    ai: "AI 批改", aiAgain: "重新批改", aiBusy: "批改中…", aiWait: (s: number) => `AI 正在批改… ${s} 秒`, aiFail: "AI 批改暂时不可用。", aiBadReply: "你的模型没有给出可用的评分。再试一次，或换一个模型。", siteAi: "站点 AI", addKey: "添加 API Key…", showModel: "显示参考答案",
    verdict: { correct: "AI：正确", partial: "AI：部分正确", incorrect: "AI：不正确" },
    part: (label: string, i: number, n: number) => `(${label}) 第 ${i} / ${n} 小题`,
    none: "没有符合筛选条件的题目。", cell: (i: number) => `第 ${i} 题`,
    tblHint: (hist: boolean) => `直接在格子里填（Tab / Enter 换格）。${hist ? "一格里写多个值 = 这一格的修改历史，按先后用空格隔开：16 7 表示 16 被划掉、改成 7。" : ""}∞ 可写 inf，边写 1->4 或 1→4，空格子留空或写 –。`,
    resubmit: "重新提交", showAnswer: "显示答案",
    editScore: "修改分数", aiScored: "AI 打的分，不同意可以改",
    tblCells: (a: number, b: number) => `答对的格子：${a} / ${b}`, tblEmpty: "（空）", stemLabel: "大题题干", stemFold: "收起", stemOpen: "展开题干和图",
    exportT: "复制进度", exportP: "已复制。到另一台设备的「导入进度」里粘贴即可。", exportManual: "请全选并复制下面的文本。",
    importT: "导入进度", importP: "粘贴复制的进度，会与本浏览器的进度合并（每题保留较新的记录，星标会加上）。", importBad: "这段文本不是这个题库的进度数据。",
    resetT: "清空进度？", resetP: "这个题库的所有作答记录和星标都会删除，且无法撤销。",
  },
};

const esc = (x: string) => x.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);

const LANG_NAMES: Record<string, string> = { cpp: "C++", "c++": "C++", c: "C", python: "Python", py: "Python", java: "Java", js: "JavaScript", javascript: "JavaScript", ts: "TypeScript", typescript: "TypeScript", go: "Go", sql: "SQL" };
const langName = (l: string) => LANG_NAMES[l.toLowerCase()] ?? l;

// ---- Tables to fill in ----
// A cell's text as a list of values, written the way people write on an exam sheet:
// "~~16~~ 7", "16, 7" and "16 7" are the same history; "1 -> 4", "1→4" and "4←1" the same edge;
// inf / ∞, T / true, – / null / blank (no value) are equal. In a list table (a hash chain) arrows
// separate values too. A leading ∞ or F (the printed start value, crossed out) is dropped, and a
// value written twice in a row counts once (an edgeTo rewritten with the same edge).
const LAYOUT_KEY = "kzh-bank-layout"; // "stack" (default) | "split" (side by side)
const STEM_KEY = "kzh-bank-stem"; // "min": the pinned stem folded to two lines, figures hidden
function canonTok(x: string): string {
  x = x.replace(/^[([{]+|[)\]}.。]+$/g, "");
  if (/^(?:inf|infinity|∞|\+∞|max|int_max)$/.test(x)) return "∞";
  if (/^(?:-|–|—|null|none|nil|nullptr|n\/a|empty|_)$/.test(x)) return "";
  if (/^(?:t|true|✓|✔|yes)$/.test(x)) return "true";
  if (/^(?:f|false|✗|no)$/.test(x)) return "false";
  if (/^-?\d+\.0+$/.test(x)) x = x.replace(/\.0+$/, "");
  const m = /^(.+)←(.+)$/.exec(x);
  return m ? `${m[2]}→${m[1]}` : x;
}
export function cellToks(raw: string, list: boolean): string[] {
  let s = raw.normalize("NFKC").toLowerCase().replace(/~~/g, " ").replace(/[−﹣－]/g, "-");
  s = s.replace(/\s*(?:->|→|=>|⟶)\s*/g, "→").replace(/\s*(?:<-|←|⟵)\s*/g, "←");
  if (list) s = s.replace(/[→←]/g, " ");
  const t = s.split(/[\s,，、;；|]+/).map(canonTok).filter(Boolean);
  while (t.length > 1 && (t[0] === "∞" || t[0] === "false")) t.shift();
  return t.filter((x, i) => i === 0 || x !== t[i - 1]);
}
// Every accepted answer of a cell as a value list (spellings multiplied out).
function wantToks(c: Extract<ClientCell, { want: unknown }>, list: boolean): string[][] {
  const out: string[][] = [];
  for (const seq of c.want) {
    let combos: string[][] = [[]];
    for (const spellings of seq) combos = combos.flatMap((pre) => spellings.map((sp) => [...pre, sp]));
    for (const combo of combos) out.push(cellToks(combo.join(" "), list));
  }
  return out;
}
// 1 = right; ½ = a history cell whose last value is right (history missing or wrong); else 0.
export function cellScore(c: ClientCell, raw: string, list: boolean): number {
  if (!("want" in c)) return 1;
  const u = cellToks(raw, list), w = wantToks(c, list);
  if (w.some((a) => a.length === u.length && a.every((v, i) => v === u[i]))) return 1;
  if (c.hist && u.length && w.some((a) => a.length && a[a.length - 1] === u[u.length - 1])) return 0.5;
  return 0;
}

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
  // The pinned stem's height (stacked layout), so a part scrolled to lands below it, not under it.
  const stemRO = new ResizeObserver((es) => { for (const e of es) html.style.setProperty("--bk-stem-h", `${(e.target as HTMLElement).offsetHeight}px`); });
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
  // Layout of a multi-part question on a wide screen, for every bank: side by side or stacked.
  const stemMin = () => { try { return localStorage.getItem(STEM_KEY) === "min"; } catch { return false; } };
  const layout = (): "split" | "stack" => { try { return localStorage.getItem(LAYOUT_KEY) === "split" ? "split" : "stack"; } catch { return "stack"; } };

  // ---- Ask AI sign-in (shared with the Ask AI page and the chat widget) ----
  // Sign in → the Ask AI page, which comes back here afterwards (?return=); sign out
  // forgets the sign-in on this whole site.
  const signBox = document.querySelector<HTMLElement>("[data-signin]");
  const syncSignIn = () => {
    if (!signBox || !B.grader.ai) return;
    const on = !!readAskAiToken(B.grader.ai);
    signBox.hidden = false;
    signBox.querySelectorAll<HTMLAnchorElement>("[data-signin-link]").forEach((a) => { a.hidden = on; });
    signBox.querySelector<HTMLElement>("[data-signed]")!.hidden = !on;
  };
  // Grader picker (one per language pane): the site's AI or an own API key.
  const graderSels = [...document.querySelectorAll<HTMLSelectElement>("[data-grader]")];
  const syncGrader = () => {
    if (!B.grader.ai || !window.kzhByok) return;
    try { if (new URL(B.grader.ai).origin !== ASK_AI_WORKER_ORIGIN) return; } catch { return; }
    const keys = ownKeys(), chosen = ownGrader(B.grader.ai)?.id ?? "";
    for (const sel of graderSels) {
      const L = T[sel.lang === "zh-CN" ? "zh-CN" : "en-US"];
      sel.replaceChildren(new Option(L.siteAi, ""), ...keys.map((k) => new Option(window.kzhByok!.label(k), k.id)), new Option(L.addKey, "__add"));
      sel.value = chosen;
      sel.hidden = false;
    }
  };
  syncSignIn();
  syncGrader();
  for (const sel of graderSels) sel.addEventListener("change", () => {
    if (sel.value === "__add") {
      // To the Ask AI page's key form; it comes back here once a key is saved.
      const u = new URL(document.querySelector<HTMLAnchorElement>("[data-signin-link]")!.href, location.href);
      u.search = "";
      u.searchParams.set("addkey", "1");
      u.searchParams.set("return", location.pathname + location.search + location.hash);
      syncGrader();
      location.href = u.toString();
      return;
    }
    try { if (sel.value) localStorage.setItem(GRADER_KEY, sel.value); else localStorage.removeItem(GRADER_KEY); } catch { /* storage blocked */ }
    syncGrader();
  });
  // The address bar follows the current question, so the way back is read on click.
  for (const ev of ["pointerdown", "focusin", "contextmenu", "click"]) signBox?.addEventListener(ev, (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>("[data-signin-link]");
    if (!a) return;
    const u = new URL(a.href, location.href);
    u.searchParams.set("return", location.pathname + location.search + location.hash);
    a.href = u.toString();
  });
  window.addEventListener("storage", (e) => { if (e.key === "kazuha_chat_token" || e.key === null) syncSignIn(); });
  window.addEventListener("storage", (e) => { if (e.key === LAYOUT_KEY) { syncControls(); if (S.set.mode === "practice") render(); } });
  window.addEventListener("pageshow", () => { syncSignIn(); syncGrader(); });
  window.addEventListener("storage", (e) => { if (e.key === "kzh-ask-ai-keys" || e.key === GRADER_KEY || e.key === null) syncGrader(); });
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
      if (!mine || at > mine.at) S.ans[k] = { n: Number(v.n) || 1, c: Number(v.c) || 0, ok: !!v.ok, at, ...(typeof v.s === "number" && v.s >= 0 && v.s <= 1 ? { s: v.s } : {}) };
    }
    // Stars are added, never removed, by an import.
    for (const [k, v] of Object.entries(o.star ?? {})) if (v && k !== "__proto__") S.star[k] = true;
  };

  // ---- View ----
  let view: ClientQuestion[] = [];
  let cur = 0;
  // Practice mode shows one question at a time: a single question, or every part of a
  // multi-part question together, each part with its own answer box and its own grade.
  // State per part (by question id), reset when another question is opened.
  type PS = { pick: Pick; submitted: boolean; revealed: boolean; aiNote: string; showModel: boolean; aiStart: number; aiBusy: boolean; marked: boolean; recallText: string; token: number; score: number | null; earned: number | null; items: number[]; recorded: boolean; auto: boolean; recAt: number; dirty: boolean };
  let ps = new Map<string, PS>();
  let token = 0; // bumped on every new attempt anywhere, so a late grade for an old attempt is dropped
  const stOf = (id: string): PS => {
    let st = ps.get(id);
    if (!st) { st = { pick: null, submitted: false, revealed: false, aiNote: "", showModel: false, aiStart: 0, aiBusy: false, marked: false, recallText: "", token: ++token, score: null, earned: null, items: [], recorded: false, auto: false, recAt: 0, dirty: false }; ps.set(id, st); }
    return st;
  };
  // A submitted part whose answer was changed opens again: the next Submit grades it as a new attempt.
  const reopen = (st: PS) => { Object.assign(st, { submitted: false, aiNote: "", marked: false, showModel: false, aiBusy: false, score: null, earned: null, items: [], recorded: false, auto: false, dirty: false, revealed: true, token: ++token }); };
  // Typing into a submitted answer: its grade fades and the button says Resubmit (no redraw, so typing goes on).
  const markDirty = (st: PS, el: Element) => {
    if (!st.submitted || st.dirty) return;
    st.dirty = true;
    el.closest(".bk-pa")?.querySelectorAll(":scope > .bk-fb:not(.bk-mine)").forEach((f) => f.classList.add("bk-stale"));
    card!.querySelector(".bk-uacts")!.outerHTML = unitActs();
  };
  const byId = new Map(B.questions.map((x) => [x.id, x]));
  // Grades already received this visit, by question id + answer + language: resubmitting
  // the same answer doesn't spend another request ("Check again" always re-sends).
  const aiCache = new Map<string, { note: string; sug: number | null }>();
  // The parts shown together: view indexes [unitStart(i), unitEnd(i)).
  const sameGroup = (a?: ClientQuestion, b?: ClientQuestion) => !!(a?.group && b?.group && a.group.id === b.group.id);
  const unitStart = (i: number) => { while (i > 0 && sameGroup(view[i - 1], view[i])) i--; return i; };
  const unitEnd = (i: number) => { let k = i + 1; while (k < view.length && sameGroup(view[k - 1], view[k])) k++; return k; };
  const unit = () => view.slice(cur, unitEnd(cur));
  // ok = full credit last time, pt = partial credit, no = none.
  const status = (id: string) => { const a = S.ans[id]; return a ? (a.ok ? "ok" : (a.s ?? 0) > 0 ? "pt" : "no") : "new"; };
  const fmt = (n: number) => String(Math.round(n * 100) / 100);
  const rng = (seed: number) => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };

  function build() {
    const f = S.set;
    const words = f.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    view = B.questions.filter((x) =>
      (f.kind === "both" || x.kind === f.kind) &&
      (f.topic === "all" || x.topic === f.topic) &&
      (f.source === "all" || fromSource(x, f.source)) &&
      (f.status === "all" || (f.status === "fresh" && status(x.id) === "new") || (f.status === "wrong" && (status(x.id) === "no" || status(x.id) === "pt")) || (f.status === "star" && S.star[x.id])) &&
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


  // Partial credit for choices, 0–1: multi = right picked / all right − wrong picked / all wrong
  // (Canvas-style: picking everything scores 0), floored at 0; match = share of rows right.
  function frac(x: ClientQuestion, p: Pick): number {
    if (p == null) return 0;
    if (x.type === "single") return p === x.key ? 1 : 0;
    if (x.type === "multi" && Array.isArray(p) && Array.isArray(x.key)) {
      const key = new Set(x.key);
      const wrongN = x.options.length - key.size;
      const right = (p as number[]).filter((i) => key.has(i)).length, wrong = (p as number[]).length - right;
      return Math.max(0, right / key.size - (wrongN ? wrong / wrongN : 0));
    }
    if (x.type === "match" && Array.isArray(p) && Array.isArray(x.key)) return x.key.filter((k, i) => p[i] === k).length / x.key.length;
    if (x.type === "table" && x.table) {
      const g = cellGrades(x, p);
      return g.n ? g.sum / g.n : 0;
    }
    return 0;
  }
  // A keyword matches at the start of a word ("dampen" matches "dampens", "low" not "below");
  // a keyword with CJK characters matches anywhere (no spaces between words).
  const kwHits = (x: ClientQuestion, text: string) => x.keywords.map((g) => g.some((w) => {
    const k = w.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(/[\u3000-\u9fff\uac00-\ud7af]/.test(w) ? k : `(?:^|[^\\p{L}\\p{N}])${k}`, "iu").test(text);
  }));
  // Each answered cell's score (rows × columns, null for a given cell), their sum and count.
  function cellGrades(x: ClientQuestion, p: Pick) {
    const rows = Array.isArray(p) ? (p as unknown[]) : [];
    let sum = 0, n = 0, right = 0;
    const each = x.table!.rows.map((row, r) => row.cells.map((c, j) => {
      if (!("want" in c)) return null;
      const v = (rows[r] as string[] | undefined)?.[j];
      const raw = typeof v === "string" ? v : "";
      // A cell that may stay empty earns nothing by being left blank (else a table of mostly
      // empty slots would score by itself); filled in, it is graded like any other.
      if (!cellToks(raw, x.table!.list).length && wantToks(c, x.table!.list).some((a) => !a.length)) return null;
      const sc = cellScore(c, raw, x.table!.list);
      sum += sc; n++; if (sc >= 1) right++;
      return sc;
    }));
    return { each, sum, n, right };
  }
  // How an expected cell is shown: its first accepted answer, old values crossed out.
  const wantHtml = (c: ClientCell) => {
    if (!("want" in c)) return esc(c.given);
    const seq = c.want[0]!.map((sp) => sp[0] ?? "");
    if (!seq.some((v) => v.trim())) return `<span class="bk-muted">${esc(t().tblEmpty)}</span>`;
    return seq.map((v, i) => (i < seq.length - 1 ? `<s>${esc(v)}</s>` : esc(v))).join("");
  };
  // The table with the answers filled in (review mode, and under a wrong answer).
  const tableAnswer = (x: ClientQuestion) => {
    const tb = x.table!;
    return `<div class="bk-tblw"><table class="bk-tbl"><thead><tr>${tb.head.map((hd) => `<th scope="col">${esc(hd)}</th>`).join("")}</tr></thead><tbody>` +
      tb.rows.map((row) => `<tr><th scope="row">${esc(row.label)}</th>${row.cells.map((c) => `<td class="${"want" in c ? "bk-ans" : "bk-given"}">${wantHtml(c)}</td>`).join("")}</tr>`).join("") + `</tbody></table></div>`;
  };
  const refOf = (x: ClientQuestion) => x.ref ?? topicOf.get(x.topic)?.ref ?? null;

  function stats() {
    const pool = B.questions.filter((x) => S.set.kind === "both" || x.kind === S.set.kind);
    let done = 0, ok = 0;
    // Accuracy = average score of the answered questions (partial credit counts in part).
    for (const x of pool) { const a = S.ans[x.id]; if (a) { done++; ok += a.ok ? 1 : (a.s ?? 0); } }
    const nStar = pool.filter((x) => S.star[x.id]).length;
    const el = document.querySelector<HTMLElement>("[data-stats]");
    if (el) el.innerHTML = `<span><b>${pool.length}</b>${t().total}</span><span><b>${done}</b>${t().done}</span><span><b>${done ? Math.round((ok / done) * 100) : 0}%</b>${t().acc}</span><span><b>${nStar}</b>${t().stars}</span>`;
    const by = new Map<string, { n: number; ok: number; pt: number; no: number }>();
    for (const x of pool) {
      const b = by.get(x.topic) ?? { n: 0, ok: 0, pt: 0, no: 0 };
      b.n++;
      const s = status(x.id);
      if (s === "ok") b.ok++; else if (s === "pt") b.pt++; else if (s === "no") b.no++;
      by.set(x.topic, b);
    }
    const box = document.querySelector<HTMLElement>("[data-topics]");
    if (box) box.innerHTML = B.topics.filter((tp) => by.has(tp.id)).map((tp) => {
      const b = by.get(tp.id)!;
      return `<button type="button" class="bk-trow${S.set.topic === tp.id ? " on" : ""}" data-topic="${esc(tp.id)}"><span>${esc(tp.label[ui()])}</span><span class="bk-muted">${b.ok + b.pt + b.no}/${b.n}</span><span class="bk-track"><i style="width:${(b.ok / b.n) * 100}%;background:var(--bk-ok)"></i><i style="width:${(b.pt / b.n) * 100}%;background:var(--bk-pt)"></i><i style="width:${(b.no / b.n) * 100}%;background:var(--bk-no)"></i></span></button>`;
    }).join("");
  }

  function grid() {
    const g = document.querySelector<HTMLElement>("[data-grid]");
    const n = document.querySelector<HTMLElement>("[data-sheet-count]");
    if (n) n.textContent = view.length ? `(${view.length})` : "";
    if (g) g.innerHTML = view.map((x, i) => {
      const s = status(x.id);
      const on = S.set.mode === "review" ? i === cur : i >= cur && i < unitEnd(cur);
      return `<button type="button" class="bk-cell${s === "ok" ? " ok" : s === "pt" ? " pt" : s === "no" ? " no" : ""}${on ? " cur" : ""}${S.star[x.id] ? " st" : ""}" data-go="${i}" aria-label="${esc(t().cell(i + 1))}"${on ? ' aria-current="true"' : ""}>${i + 1}</button>`;
    }).join("");
  }

  function answerHtml(x: ClientQuestion): string {
    if (x.type === "single" && typeof x.key === "number") return x.options[x.key] ? h(x.options[x.key]!) : "";
    if (x.type === "multi" && Array.isArray(x.key)) return x.key.map((k) => `• ${x.options[k] ? h(x.options[k]!) : ""}`).join("<br>");
    if (x.type === "match" && Array.isArray(x.key)) return x.key.map((k, i) => `${x.rows[i] ? h(x.rows[i]!) : ""} → ${x.options[k] ? h(x.options[k]!) : ""}`).join("<br>");
    if (x.type === "table" && x.table) return tableAnswer(x);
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
      const meta = `<div class="bk-meta"><span class="bk-tag">${esc(tp ? tp.label[ui()] : x.topic)}</span>${hasBoth && x.kind === "pred" ? `<span class="bk-tag pred">${esc(B.kindLabels.pred[ui()])}</span>` : ""}${x.src.length ? `<span>${x.src.map(esc).join(" · ")}</span>` : ""}<span class="bk-pos">${i + 1} / ${view.length}${last ? " · " + esc(L.last(last.ok, last.n)) : ""}</span>` +
        `<button type="button" class="bk-star" data-star-id="${esc(x.id)}" aria-pressed="${!!S.star[x.id]}" aria-label="${esc(L.star)}" title="${esc(L.star)}"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 2.8l2.85 5.78 6.38.93-4.62 4.5 1.09 6.35L12 17.36l-5.7 3 1.09-6.35-4.62-4.5 6.38-.93z"/></svg></button></div>`;
      let body = "";
      if (x.type === "single" || x.type === "multi") {
        body = `<div class="bk-opts">` + x.options.map((o, j) => {
          const ans = Array.isArray(x.key) ? x.key.includes(j) : x.key === j;
          return `<div class="bk-opt${ans ? " right" : ""}"><span class="bk-mark" aria-hidden="true">${ans ? "✓" : ""}</span><span class="bk-k">${j + 1}</span><span>${h(o)}</span></div>`;
        }).join("") + `</div>`;
      } else if (x.type === "match") {
        body = `<div class="bk-fb markdown-body"><p><b>${esc(L.answer)}:</b><br>${answerHtml(x)}</p></div>`;
      } else if (x.type === "table") {
        body = `<div class="bk-fb markdown-body"><p><b>${esc(L.answer)}:</b></p>${answerHtml(x)}</div>`;
      } else {
        body = `<div class="bk-fb markdown-body">` +
          (x.keywords.length ? `<div class="bk-kw">${x.keywords.map((g) => `<span class="hit">${esc(g[0] ?? "")}</span>`).join("")}</div>` : "") +
          `<p><b>${esc(L.model)}:</b></p>${x.model ? h(x.model) : ""}` +
          (x.rubricItems.length ? `<ul class="bk-rubric-list">${x.rubricItems.map((r) => `<li><span class="bk-rip">+${fmt(r.points)}</span> ${h(r.text)}</li>`).join("")}</ul>` : "") + `</div>`;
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

  const starBtn = (x: ClientQuestion) => `<button type="button" class="bk-star" data-act="star" aria-pressed="${!!S.star[x.id]}" aria-label="${esc(t().star)}" title="${esc(t().star)}"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 2.8l2.85 5.78 6.38.93-4.62 4.5 1.09 6.35L12 17.36l-5.7 3 1.09-6.35-4.62-4.5 6.38-.93z"/></svg></button>`;

  // The answer area of one part: input, its own feedback and grade.
  function partBody(x: ClientQuestion): string {
    const L = t();
    const st = stOf(x.id);
    const { submitted } = st;
    const hide = S.set.recall && !st.revealed && !submitted && x.type !== "short" && x.type !== "table";
    let body = "";
    if (hide) {
      body = `<textarea data-recall placeholder="${esc(L.recallPh)}">${esc(st.recallText)}</textarea><div class="bk-acts"><button type="button" class="bk-btn" data-act="reveal">${esc(L.reveal)}</button></div>`;
    } else if (x.type === "match") {
      const p = (Array.isArray(st.pick) ? st.pick : []) as (number | null)[];
      body = x.rows.map((row, i) => {
        const k = Array.isArray(x.key) ? x.key[i] : undefined;
        const cls = submitted ? (p[i] === k ? " right" : " miss") : "";
        return `<div class="bk-mrow${cls}"><div>${h(row)}</div><select class="bk-select" data-row="${i}"><option value="">${esc(L.choose)}</option>${x.options.map((o, j) => `<option value="${j}"${p[i] === j ? " selected" : ""}>${esc(o[ui()].replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'"))}</option>`).join("")}</select></div>`;
      }).join("");
    } else if (x.type === "table" && x.table) {
      const tb = x.table;
      const p = (Array.isArray(st.pick) ? st.pick : []) as string[][];
      const g = submitted ? cellGrades(x, p) : null;
      const hist = tb.rows.some((row) => row.cells.some((c) => "want" in c && c.hist));
      body = `<div class="bk-tblw"><table class="bk-tbl"><thead><tr>${tb.head.map((hd) => `<th scope="col">${esc(hd)}</th>`).join("")}</tr></thead><tbody>` +
        tb.rows.map((row, r) => `<tr><th scope="row">${esc(row.label)}</th>${row.cells.map((c, j) => {
          if (!("want" in c)) return `<td class="bk-given">${esc(c.given)}</td>`;
          const v = p[r]?.[j] ?? "";
          const sc = g?.each[r]?.[j];
          const cls = sc == null ? "" : sc >= 1 ? "right" : sc > 0 ? "pt" : "miss";
          return `<td class="${cls}"><input data-cell="${r}.${j}" value="${esc(v)}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="${esc(`${row.label}, ${tb.head[j + 1] ?? ""}`)}">${sc != null && sc < 1 && st.showModel ? `<span class="bk-want">${wantHtml(c)}</span>` : ""}</td>`;
        }).join("")}</tr>`).join("") + `</tbody></table></div>` +
        (submitted ? "" : `<p class="bk-legend">${esc(L.tblHint(hist))}</p>`);
    } else if (x.type === "short") {
      // A code answer starts from the question's starter code (Reset brings it back).
      if (x.answerCode && x.starter && st.pick == null) st.pick = x.starter;
      const text = typeof st.pick === "string" ? st.pick : "";
      body = x.answerCode
        ? editorHtml({ text, lang: x.answerCode, readOnly: false, placeholder: L.codePh(x.answerCode), resetLabel: L.codeReset, hasStarter: !!x.starter })
        : `<textarea data-short maxlength="3000" placeholder="${esc(L.shortPh)}">${esc(text)}</textarea>`;
    } else {
      const multi = x.type === "multi";
      // Short choices (letters, numbers) sit side by side so the question stays in view.
      const compact = x.options.every((o) => h(o).replace(/<[^>]*>/g, "").trim().length <= 8);
      body = `<div class="bk-opts${compact ? " bk-opts-compact" : ""}" role="${multi ? "group" : "radiogroup"}">` + x.options.map((o, i) => {
        const on = multi ? Array.isArray(st.pick) && (st.pick as number[]).includes(i) : st.pick === i;
        let cls = on ? " sel" : "";
        if (submitted) {
          const ans = multi ? Array.isArray(x.key) && x.key.includes(i) : x.key === i;
          const show = st.showModel || frac(x, st.pick) >= 1; // a missed right choice shows only once the answer is asked for
          cls = ans && (on || show) ? " right" : on ? " miss" : "";
        }
        return `<label class="bk-opt${cls}"><input type="${multi ? "checkbox" : "radio"}" name="bk-o-${esc(x.id)}" data-opt="${i}"${on ? " checked" : ""}><span class="bk-k">${i + 1}</span><span>${h(o)}</span></label>`;
      }).join("") + `</div>${multi ? `<p class="bk-legend">${esc(L.multi)}</p>` : ""}`;
    }
    if (!hide && st.recallText.trim()) body = `<div class="bk-fb bk-mine"><p><b>${esc(L.mine)}</b></p><p class="bk-ai">${esc(st.recallText)}</p></div>` + body;

    let fb = "";
    const ref = refOf(x);
    const refLink = ref ? `<p><a href="${esc(ref[ui()])}" target="_blank" rel="noopener">${esc(L.review)}</a></p>` : "";
    const tail = `${x.why ? h(x.why) : ""}${refLink}`;
    // Below full marks the answer (and the explanation, which gives it away) waits behind a button.
    const showBtn = `<div class="bk-acts"><button type="button" class="bk-btn" data-act="show-model">${esc(L.showAnswer)}</button></div>`;
    if (submitted && x.type === "table") {
      // The cells are marked in place (with the right value under a wrong one).
      const f = frac(x, st.pick);
      const g = cellGrades(x, st.pick);
      const ok = f >= 1;
      fb = `<div class="bk-fb markdown-body ${ok ? "ok" : f > 0 ? "pt" : "no"}"><h3>${esc(ok ? L.right : f > 0 ? L.partial : L.wrong)} · ${esc(L.pts(fmt(f * x.points), fmt(x.points)))}</h3><p>${esc(L.tblCells(g.right, g.n))}</p>${ok || st.showModel ? tail : showBtn + refLink}</div>`;
    } else if (submitted && x.type !== "short") {
      const f = frac(x, st.pick);
      const ok = f >= 1;
      fb = `<div class="bk-fb markdown-body ${ok ? "ok" : f > 0 ? "pt" : "no"}"><h3>${esc(ok ? L.right : f > 0 ? L.partial : L.wrong)} · ${esc(L.pts(fmt(f * x.points), fmt(x.points)))}</h3>${ok ? tail : st.showModel ? `<p><b>${esc(L.answer)}:</b><br>${answerHtml(x)}</p>${tail}` : showBtn + refLink}</div>`;
    } else if (submitted) {
      const hits = kwHits(x, typeof st.pick === "string" ? st.pick : "");
      // With an AI grader the answer is graded on submit and the model answer (and the
      // keywords, which give it away) stay folded behind "Show the answer".
      // Without an AI the reader grades against the model answer, so it shows; with one it shows at full marks or on request.
      const open = !B.grader.ai || st.showModel || (st.marked && (st.earned ?? 0) >= x.points);
      const aiLine = st.aiBusy
        ? `<div class="bk-ai bk-ai-wait">${esc(L.aiWait(Math.floor((Date.now() - st.aiStart) / 1000)))}</div>`
        : st.aiNote ? `<div class="bk-ai" aria-live="polite">${esc(st.aiNote)}</div>` : "";
      const earned = st.earned ?? 0;
      fb = `<div class="bk-fb markdown-body${st.marked ? (earned >= x.points ? " ok" : earned > 0 ? " pt" : " no") : ""}">` +
        aiLine +
        (open
          // Keyword chips mean little for code or a points rubric (they'd say 3 / 3 for a buggy answer).
          ? (x.keywords.length && !x.answerCode && !x.rubricItems.length ? `<p><b>${esc(L.kw(hits.filter(Boolean).length, hits.length))}</b></p><div class="bk-kw">${x.keywords.map((g, i) => `<span class="${hits[i] ? "hit" : ""}">${esc(g[0] ?? "")}</span>`).join("")}</div>` : "") +
            `<p><b>${esc(L.model)}:</b></p>${x.model ? h(x.model) : ""}${tail}`
          : `<div class="bk-acts"><button type="button" class="bk-btn" data-act="show-model">${esc(L.showModel)}</button></div>${refLink}`) +
        (st.marked
          ? `<h3>${esc(earned >= x.points ? L.right : earned > 0 ? L.partial : L.wrong)} · ${esc(L.pts(fmt(earned), fmt(x.points)))}${st.auto ? ` <span class="bk-muted bk-small">(${esc(L.aiScored)})</span>` : ""}</h3><div class="bk-acts"><button type="button" class="bk-btn" data-act="edit-score">${esc(L.editScore)}</button></div>`
          : `<p><b>${esc(L.selfMark)}</b></p>` +
            (x.rubricItems.length ? `<div class="bk-rubric">${x.rubricItems.map((r, i) => `<label class="bk-ri"><input type="checkbox" data-ri="${i}"${st.items.includes(i) ? " checked" : ""}><span class="bk-rip">+${fmt(r.points)}</span><span>${h(r.text)}</span></label>`).join("")}</div>` : "") +
            `<div class="bk-acts bk-scorerow"><label class="bk-scorebox"><input type="number" class="bk-pts" data-score min="0" max="${x.points}" step="0.5" value="${st.score == null ? "" : fmt(st.score)}" placeholder="?"> / ${esc(fmt(x.points))}</label>` +
            `<button type="button" class="bk-btn bk-pri" data-act="score">${esc(L.saveScore)}</button><button type="button" class="bk-btn" data-act="score-full">${esc(L.full)}</button><button type="button" class="bk-btn" data-act="score-zero">${esc(L.zero)}</button>` +
            `${B.grader.ai && !st.aiBusy ? `<button type="button" class="bk-btn" data-act="ai">${esc(st.aiNote ? L.aiAgain : L.ai)}</button>` : ""}</div>`) +
        `</div>`;
    }
    return body + fb;
  }

  // The buttons under the whole question: one Submit for every part, then Next.
  function unitActs(): string {
    const L = t();
    const parts = unit();
    const dirty = parts.some((x) => stOf(x.id).dirty);
    const done = !dirty && parts.every((x) => stOf(x.id).submitted);
    // Score of the whole question once any part is graded (choices on submit, short answers when scored).
    let got = 0, max = 0, any = false;
    for (const x of parts) {
      const st = stOf(x.id);
      max += x.points;
      if (x.type === "short" ? st.marked : st.submitted) { any = true; got += st.earned ?? 0; }
    }
    const total = any ? `<span class="bk-total">${esc(L.unitScore(fmt(got), fmt(max)))}</span>` : "";
    return `<div class="bk-acts bk-uacts"><button type="button" class="bk-btn" data-act="prev"${cur ? "" : " disabled"}>${esc(L.prev)}</button>` +
      (done ? `<button type="button" class="bk-btn bk-pri" data-act="next">${esc(L.next)}</button>`
        : `<button type="button" class="bk-btn bk-pri" data-act="submit">${esc(dirty ? L.resubmit : L.submit)}</button><button type="button" class="bk-btn" data-act="skip">${esc(L.skip)}</button>`) + total + `</div>`;
  }

  // Redraw one part's answer area (and the shared buttons), keeping the question text,
  // figures and the other parts as they are.
  function renderPart(id: string) {
    const x = byId.get(id);
    const sec = card!.querySelector<HTMLElement>(`.bk-pt[data-pid="${CSS.escape(id)}"] > .bk-pa`);
    if (!x || !sec) { render(); return; }
    sec.innerHTML = partBody(x);
    // An edited answer keeps its faded grade until it is resubmitted.
    if (stOf(id).dirty) sec.querySelectorAll(":scope > .bk-fb:not(.bk-mine)").forEach((f) => f.classList.add("bk-stale"));
    card!.querySelector(".bk-uacts")!.outerHTML = unitActs();
    meta();
    grid();
  }
  function meta() {
    const L = t();
    const parts = unit();
    const x = parts[0]!;
    const tp = topicOf.get(x.topic);
    const last = !x.group ? S.ans[x.id] : null;
    const pos = parts.length > 1 ? `${cur + 1}–${cur + parts.length}` : `${cur + 1}`;
    const m = `<div class="bk-meta"><span class="bk-tag">${esc(tp ? tp.label[ui()] : x.topic)}</span>${hasBoth && x.kind === "pred" ? `<span class="bk-tag pred">${esc(B.kindLabels.pred[ui()])}</span>` : ""}${x.src.length ? `<span>${x.src.map(esc).join(" · ")}</span>` : ""}<span class="bk-pos">${pos} / ${view.length}${last && !stOf(x.id).submitted ? " · " + esc(L.last(last.ok, last.n)) : ""}</span>${x.group ? "" : starBtn(x)}</div>`;
    const old = card!.querySelector(":scope > .bk-meta");
    if (old) old.outerHTML = m; else card!.insertAdjacentHTML("afterbegin", m);
  }

  function render() {
    if (S.set.mode === "review") { card!.classList.remove("bk-split", "bk-stack"); renderReview(); return; }
    html.dataset["bankMode"] = "practice";
    card!.setAttribute("aria-live", "polite");
    const parts = unit();
    const x0 = parts[0];
    const stack = layout() === "stack";
    card!.classList.toggle("bk-split", !!x0?.group && !stack);
    card!.classList.toggle("bk-stack", !!x0?.group && stack);
    card!.classList.toggle("bk-stem-min", stemMin());
    if (!x0) { card!.innerHTML = `<p class="bk-empty">${esc(t().none)}</p>`; grid(); writeUrl(); return; }
    const L = t();
    // The stem block is kept while the same question stays open, so a drawn figure or
    // demo isn't rebuilt when the language or a filter changes.
    const stemKey = x0.group ? `${x0.group.id}|${ui()}` : "";
    const oldStem = card!.querySelector<HTMLElement>(":scope > .bk-stem");
    const keepStem = !!(x0.group && oldStem && oldStem.dataset["key"] === stemKey);
    // The fold button only shows in the stacked layout, where the stem stays pinned.
    // Its words are drawn by CSS (data-fold / data-open), so they stay out of the page text the Ask AI widget reads.
    // Only for a stem with something to fold away (a figure, code, or more than one paragraph).
    const stemHtml = x0.group ? h(x0.group.stem) : "";
    const foldable = /<(?:pre|div)\b/.test(stemHtml) || (stemHtml.match(/<p\b/g) ?? []).length > 1;
    const fold = foldable ? `<button type="button" class="bk-btn bk-sm bk-stem-tog" data-act="stem-toggle" data-fold="${esc(L.stemFold)}" data-open="${esc(L.stemOpen)}" aria-label="${esc(`${L.stemFold} / ${L.stemOpen}`)}"></button>` : "";
    const stem = x0.group ? `<div class="bk-stem prose markdown-body" data-key="${esc(stemKey)}" data-label="${esc(L.stemLabel)}">${keepStem ? "" : fold + stemHtml}</div>` : "";
    const secs = parts.map((x) => {
      const head = x.group ? `<div class="bk-phead"><p class="bk-part">${esc(L.part(x.group.label, x.group.i + 1, x.group.n))}</p>${starBtn(x)}</div>` : "";
      return `<section class="bk-pt${x.group ? " bk-pt-g" : ""}" data-pid="${esc(x.id)}"><div class="bk-q prose markdown-body">${head}${h(x.q)}</div><div class="bk-pa">${partBody(x)}</div></section>`;
    }).join("");
    card!.innerHTML = `${stem}${secs}${unitActs()}`;
    meta();
    if (keepStem) card!.querySelector(":scope > .bk-stem")!.replaceWith(oldStem!);
    else if (x0.group) decorate(card!.querySelector<HTMLElement>(":scope > .bk-stem")!);
    stemRO.disconnect();
    const stemEl = card!.querySelector<HTMLElement>(":scope > .bk-stem");
    // Set now too: a part opened from the answer sheet is scrolled to right after this render,
    // before the observer's first callback.
    if (stemEl) { stemRO.observe(stemEl); html.style.setProperty("--bk-stem-h", `${stemEl.offsetHeight}px`); }
    else html.style.removeProperty("--bk-stem-h");
    card!.querySelectorAll<HTMLElement>(".bk-pt > .bk-q").forEach(decorate);
    grid();
    writeUrl();
  }

  function go(i: number, scroll = true) {
    if (!view.length) { render(); return; }
    i = ((i % view.length) + view.length) % view.length;
    if (S.set.mode === "review") {
      cur = i;
      // Move the marker and scroll; the list itself doesn't change.
      if (!card!.querySelector(".bk-rv")) renderReview();
      card!.querySelectorAll(".bk-rv.cur").forEach((el) => el.classList.remove("cur"));
      const el = card!.querySelector<HTMLElement>(`#bk-rv-${cur}`);
      el?.classList.add("cur");
      if (scroll) el?.scrollIntoView({ block: "start" });
      grid(); writeUrl();
      return;
    }
    const start = unitStart(i);
    const moved = start !== cur;
    if (moved || !card!.querySelector(".bk-pt")) { cur = start; ps = new Map(); token++; render(); }
    // A link or answer-sheet click on a later part of the question scrolls to that part;
    // a new question starts at its top when the card's top is off screen (Next from the bottom).
    if (scroll && i !== start) card!.querySelector<HTMLElement>(`.bk-pt[data-pid="${CSS.escape(view[i]!.id)}"]`)?.scrollIntoView({ block: "start" });
    else if (scroll && moved && card!.getBoundingClientRect().top < (parseFloat(getComputedStyle(html).getPropertyValue("--bk-top")) || 90)) card!.scrollIntoView({ block: "start" });
  }
  const goNext = () => go(unitEnd(cur));
  const goPrev = () => go(cur - 1);

  // f: the score of this attempt, 0–1 (1 = full credit).
  // replace: a changed score for the attempt already recorded (no new attempt).
  function record(x: ClientQuestion, f: number, replace = false) {
    const ok = f >= 1;
    const a = S.ans[x.id] ?? { n: 0, c: 0, ok, at: 0 };
    const sc = Math.max(0, Math.min(1, f));
    S.ans[x.id] = replace && S.ans[x.id] ? { n: a.n, c: Math.max(0, a.c - (a.s ?? 0) + sc), ok, at: Date.now(), s: sc } : { n: a.n + 1, c: a.c + sc, ok, at: Date.now(), s: sc };
    save(); stats();
  }
  // Submit every answered part that isn't submitted yet; empty parts stay open.
  function submit() {
    for (const x of unit()) {
      const st = stOf(x.id);
      if (st.submitted && st.dirty) reopen(st);
      if (st.submitted) continue;
      const p = st.pick;
      if (x.type === "short") {
        if (typeof p !== "string" || !p.trim() || (x.starter != null && p === x.starter)) continue;
        st.submitted = true; st.token = ++token;
        if (B.grader.ai) void aiGrade(x);
        renderPart(x.id);
        continue;
      }
      if (x.type === "table") {
        if (!Array.isArray(p) || !(p as string[][]).some((row) => Array.isArray(row) && row.some((v) => typeof v === "string" && v.trim()))) continue;
        st.submitted = true; st.token = ++token;
        record(x, frac(x, p)); st.earned = frac(x, p) * x.points;
        renderPart(x.id);
        continue;
      }
      if (x.type === "match") { if (!Array.isArray(p) || x.rows.some((_, i) => (p as (number | null)[])[i] == null)) continue; }
      else if (p == null || (Array.isArray(p) && !p.length)) continue;
      if (S.set.recall && !st.revealed) continue;
      st.submitted = true; st.token = ++token;
      record(x, frac(x, p)); st.earned = frac(x, p) * x.points;
      renderPart(x.id);
    }
  }
  // Filters changed: in review mode rebuild the list (no scrolling), otherwise reopen the current question.
  function rerender() { build(); stats(); if (S.set.mode === "review") renderReview(); else { const i = cur; cur = -1; go(i, false); } }

  async function aiGrade(x: ClientQuestion, again = false) {
    const st = stOf(x.id);
    if (!B.grader.ai || typeof st.pick !== "string" || st.aiBusy) return;
    const answer = st.pick;
    const aiModel = mergeGradeModel(B.grader.model, x.aiModel);
    const own = answer.trim() ? ownGrader(B.grader.ai) : undefined; // a blank answer needs no AI
    const cacheKey = `${x.id}\u0000${ui()}\u0000${own ? `own:${own.id}` : JSON.stringify(aiModel ?? "")}\u0000${answer.trim()}`;
    const cached = aiCache.get(cacheKey);
    if (cached && !again) { st.aiNote = cached.note; autoScore(x, st, cached.sug); renderPart(x.id); return; }
    const mine = st.token;
    st.aiBusy = true; st.aiStart = Date.now(); st.aiNote = "";
    renderPart(x.id);
    // Seconds counter while waiting (updates only the status line).
    const tick = setInterval(() => {
      const el = card!.querySelector<HTMLElement>(`.bk-pt[data-pid="${CSS.escape(x.id)}"] .bk-ai-wait`);
      if (el) el.textContent = t().aiWait(Math.floor((Date.now() - st.aiStart) / 1000));
    }, 1000);
    const req: GradeRequest = { bank: B.id, id: x.id, lang: ui(), question: x.plain, model: x.modelPlain, keywords: x.keywords, answer, ...(x.answerCode ? { answerCode: x.answerCode } : {}), ...(B.grader.instructions ? { instructions: B.grader.instructions } : {}), ...(x.rubric ? { rubric: x.rubric } : {}), ...(aiModel ? { aiModel } : {}) };
    const askAiToken = readAskAiToken(B.grader.ai);
    if (askAiToken) req.token = askAiToken;
    let note = "";
    let sugOut: number | null = null;
    const show = (data: GradeResponse) => {
      const sug = typeof data.score === "number" ? Math.round(Math.max(0, Math.min(1, data.score)) * x.points * 2) / 2 : null;
      note = `${t().verdict[data.verdict]}${sug != null ? ` · ${t().aiSuggest(t().pts(fmt(sug), fmt(x.points)))}` : ""}${typeof data.feedback === "string" && data.feedback ? `\n${data.feedback}` : ""}`;
      if (sug != null && st.score == null) st.score = sug;
      sugOut = sug;
      aiCache.set(cacheKey, { note, sug });
    };
    if (own) {
      // Own key: the worker writes the prompt (no AI call there), the provider grades.
      try {
        const { token: _t, pass: _p, ...plain } = req;
        const r = await fetch(`${ASK_AI_WORKER_ORIGIN}/grade/prompt`, { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "omit", body: JSON.stringify(plain) });
        const pr = (await r.json().catch(() => null)) as { system?: unknown; user?: unknown; error?: unknown } | null;
        if (!r.ok || typeof pr?.system !== "string" || typeof pr.user !== "string") throw new Error(typeof pr?.error === "string" ? pr.error : t().aiFail);
        const text = await window.kzhByok!.complete(own, { system: pr.system, messages: [{ role: "user", content: pr.user }], maxTokens: 16000 }); // room for thinking (some models always think) before the JSON
        const data = parseGrade(text);
        if (data) show(data); else note = t().aiBadReply;
      } catch (err) {
        note = err instanceof Error && err.message ? err.message : t().aiFail;
      } finally {
        clearInterval(tick);
        if (st.token === mine) st.aiBusy = false;
      }
    } else try {
      // retry = the worker asked for a pass; a pass that was sent and refused is replaced by
      // a fresh one. Signed-in readers send one too (only the owner needs none).
      const send = async (retry: boolean) => {
        const pass = await askAiPass(B.grader.ai!, retry && !!req.pass);
        if (pass) req.pass = pass; else delete req.pass;
        return fetch(B.grader.ai!, { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "omit", body: JSON.stringify(req) });
      };
      let r = await send(false);
      if (r.status === 401 && ((await r.clone().json().catch(() => null)) as { needPass?: boolean } | null)?.needPass) r = await send(true);
      const data = (await r.json().catch(() => null)) as (GradeResponse & { error?: unknown }) | null;
      if (!r.ok || !data || !Object.hasOwn(t().verdict, data.verdict)) {
        // The endpoint's own message (rate limit, daily quota) when it sent one.
        note = r.ok || typeof data?.error !== "string" ? t().aiFail : data.error;
      } else show(data);
    } catch {
      note = t().aiFail;
    } finally {
      clearInterval(tick);
      if (st.token === mine) st.aiBusy = false;
    }
    // Drop the grade when the reader moved on or reopened the answer.
    if (ps.get(x.id) !== st || st.token !== mine || !st.submitted) return;
    st.aiNote = note;
    autoScore(x, st, sugOut);
    if (!st.dirty) { renderPart(x.id); return; }
    // The reader is already editing: no redraw (it would take the caret away), only the status line.
    const w = card!.querySelector<HTMLElement>(`.bk-pt[data-pid="${CSS.escape(x.id)}"] .bk-ai-wait`);
    if (w) { w.textContent = note; w.classList.remove("bk-ai-wait"); }
    card!.querySelector(".bk-uacts")!.outerHTML = unitActs();
  }
  // The AI's score is recorded right away (the reader can change it): unless the reader
  // already scored this attempt by hand.
  function autoScore(x: ClientQuestion, st: PS, sug: number | null) {
    if (sug == null || !st.submitted || st.marked || (st.recorded && !st.auto)) return;
    st.marked = true; st.earned = sug; st.score = sug; st.auto = true;
    record(x, sug / x.points, st.recorded && S.ans[x.id]?.at === st.recAt);
    st.recorded = true; st.recAt = S.ans[x.id]?.at ?? 0;
  }

  // ---- Events ----
  // Every answer control sits in its part's section (data-pid).
  const partOf = (el: Element | null) => {
    const id = el?.closest<HTMLElement>("[data-pid]")?.dataset["pid"];
    const x = id ? byId.get(id) : undefined;
    return x ? { x, st: stOf(x.id) } : null;
  };
  card.addEventListener("change", (e) => {
    const el = e.target as HTMLInputElement | HTMLSelectElement;
    const pt = partOf(el);
    if (!pt) return;
    const { x, st } = pt;
    // A new pick on a graded choice or match row opens the part again.
    const reopened = (el.dataset["opt"] != null || el.dataset["row"] != null) && st.submitted;
    if (reopened) reopen(st);
    if (el.dataset["opt"] != null) {
      const i = Number(el.dataset["opt"]);
      if (x.type === "multi") { const set = new Set(Array.isArray(st.pick) ? (st.pick as number[]) : []); (el as HTMLInputElement).checked ? set.add(i) : set.delete(i); st.pick = [...set]; }
      else st.pick = i;
      renderPart(x.id);
    } else if (el.dataset["ri"] != null) {
      // Ticking rubric items adds up the score.
      const i = Number(el.dataset["ri"]);
      st.items = (el as HTMLInputElement).checked ? [...new Set([...st.items, i])] : st.items.filter((k) => k !== i);
      st.score = st.items.reduce((t, k) => t + (x.rubricItems[k]?.points ?? 0), 0);
      const box = el.closest(".bk-pa")?.querySelector<HTMLInputElement>("[data-score]");
      if (box) box.value = fmt(st.score);
    } else if (el.dataset["row"] != null) {
      const arr = (Array.isArray(st.pick) ? st.pick : new Array<number | null>(x.rows.length).fill(null)) as (number | null)[];
      const row = Number(el.dataset["row"]);
      arr[row] = el.value === "" ? null : Number(el.value);
      st.pick = arr;
      // Redraw only to clear the old marks (a redraw on every change would drop keyboard focus).
      if (reopened) {
        renderPart(x.id);
        card!.querySelector<HTMLSelectElement>(`.bk-pt[data-pid="${CSS.escape(x.id)}"] select[data-row="${row}"]`)?.focus();
      }
    }
  });
  card.addEventListener("input", (e) => {
    const el = e.target as HTMLElement;
    const pt = partOf(el);
    if (!pt) return;
    if (el.hasAttribute("data-cell")) {
      const [r, j] = el.dataset["cell"]!.split(".").map(Number) as [number, number];
      const rows = (Array.isArray(pt.st.pick) ? pt.st.pick : []) as string[][];
      while (rows.length <= r) rows.push([]);
      rows[r]![j] = (el as HTMLInputElement).value;
      pt.st.pick = rows;
      markDirty(pt.st, el);
    } else if (el.hasAttribute("data-short")) {
      pt.st.pick = (el as HTMLTextAreaElement).value;
      if (el.classList.contains("bk-code")) refresh(el as HTMLTextAreaElement);
      markDirty(pt.st, el);
    } else if (el.hasAttribute("data-recall")) pt.st.recallText = (el as HTMLTextAreaElement).value;
    else if (el.hasAttribute("data-score")) { const v = (el as HTMLInputElement).valueAsNumber; pt.st.score = Number.isFinite(v) ? v : null; }
  });
  document.addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>("button");
    if (!b) return;
    const act = b.dataset["act"];
    const pt = partOf(b) ?? (act === "star" && unit()[0] ? { x: unit()[0]!, st: stOf(unit()[0]!.id) } : null);
    if (b.dataset["go"] != null) go(Number(b.dataset["go"]));
    else if (b.dataset["topic"] != null) { S.set.topic = S.set.topic === b.dataset["topic"] ? "all" : b.dataset["topic"]!; syncControls(); save(); cur = 0; rerender(); }
    else if (b.dataset["mode"] != null && b.closest("[data-mode-seg]")) { S.set.mode = b.dataset["mode"] === "review" ? "review" : "practice"; syncControls(); save(); card!.innerHTML = ""; rerender(); if (S.set.mode === "review") go(cur); }
    else if (b.dataset["starId"] != null) { const id = b.dataset["starId"]!; S.star[id] = !S.star[id]; save(); stats(); b.setAttribute("aria-pressed", String(!!S.star[id])); grid(); }
    else if (b.dataset["layout"] != null && b.closest("[data-layout-seg]")) { try { localStorage.setItem(LAYOUT_KEY, b.dataset["layout"] === "stack" ? "stack" : "split"); } catch { /* storage blocked */ } syncControls(); if (S.set.mode === "practice") render(); }
    else if (b.dataset["kind"] != null && b.closest("[data-kind-seg]")) { S.set.kind = b.dataset["kind"] as Settings["kind"]; syncControls(); save(); cur = 0; rerender(); }
    else if (act === "stem-toggle") {
      const min = !card!.classList.contains("bk-stem-min");
      try { if (min) localStorage.setItem(STEM_KEY, "min"); else localStorage.removeItem(STEM_KEY); } catch { /* storage blocked */ }
      card!.classList.toggle("bk-stem-min", min);
    }
    else if (act === "submit") submit();
    else if (act === "next" || act === "skip") goNext();
    else if (act === "prev") goPrev();
    else if (act === "export") doExport();
    else if (act === "signout") { try { localStorage.removeItem("kazuha_chat_token"); localStorage.removeItem("kazuha_chat_pw"); } catch { /* storage blocked */ } syncSignIn(); }
    else if (act === "import") dialog(t().importT, t().importP, "", false, (v) => { try { merge(JSON.parse(v)); save(); rerender(); } catch { dialog(t().importT, t().importBad, null, true, null); } });
    else if (act === "reset") dialog(t().resetT, t().resetP, null, true, () => { S.ans = {}; S.star = {}; save(); rerender(); });
    else if (pt) {
      const { x, st } = pt;
      if (act === "reveal") { st.revealed = true; renderPart(x.id); }
      else if (act === "star") { S.star[x.id] = !S.star[x.id]; save(); stats(); b.setAttribute("aria-pressed", String(!!S.star[x.id])); grid(); }
      else if ((act === "score" || act === "score-full" || act === "score-zero") && !st.marked) {
        const v = act === "score-full" ? x.points : act === "score-zero" ? 0 : st.score;
        if (v == null || !Number.isFinite(v)) { card!.querySelector<HTMLInputElement>(`.bk-pt[data-pid="${CSS.escape(x.id)}"] [data-score]`)?.focus(); return; }
        const pts = Math.max(0, Math.min(x.points, v));
        st.marked = true; st.earned = pts; st.score = pts; st.auto = false;
        record(x, pts / x.points, st.recorded && S.ans[x.id]?.at === st.recAt);
        st.recorded = true; st.recAt = S.ans[x.id]?.at ?? 0;
        renderPart(x.id);
      }
      else if (act === "ai") void aiGrade(x, true);
      else if (act === "edit-score") { st.marked = false; renderPart(x.id); card!.querySelector<HTMLInputElement>(`.bk-pt[data-pid="${CSS.escape(x.id)}"] [data-score]`)?.focus(); }
      else if (act === "show-model") { st.showModel = true; renderPart(x.id); }
      else if (act === "code-reset") {
        const ta = card!.querySelector<HTMLTextAreaElement>(`.bk-pt[data-pid="${CSS.escape(x.id)}"] textarea.bk-code`);
        if (ta && !ta.readOnly) { ta.value = x.starter ?? ""; st.pick = ta.value; refresh(ta); markDirty(st, ta); ta.focus(); }
      }
    }
  });
  // Table cells: Enter moves down the column (then to the top of the next column).
  card!.addEventListener("keydown", (e) => {
    const inp = e.target as HTMLInputElement;
    if (e.key !== "Enter" || !inp.dataset?.["cell"] || e.isComposing) return;
    e.preventDefault();
    const all = [...inp.closest("table")!.querySelectorAll<HTMLInputElement>("input[data-cell]")];
    const pos = (el: HTMLInputElement) => el.dataset["cell"]!.split(".").map(Number) as [number, number];
    const [r, j] = pos(inp);
    const order = all.slice().sort((a, b) => { const [ra, ja] = pos(a), [rb, jb] = pos(b); return ja - jb || ra - rb; });
    const i = order.findIndex((el) => { const [ra, ja] = pos(el); return ra === r && ja === j; });
    // Enter on the last cell submits, like Enter anywhere else on the card.
    if (order[i + 1]) order[i + 1]!.focus(); else submit();
  });
  // Code answers: VS Code keys (brackets, Tab indent, Esc leaves the box).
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
    if (!view[cur]) return;
    if (S.set.mode === "review") {
      if (e.key === "ArrowRight" || e.key === "j") go(cur + 1);
      else if (e.key === "ArrowLeft" || e.key === "k") go(cur - 1);
      return;
    }
    const parts = unit();
    if (e.key === "Enter") { e.preventDefault(); if (parts.every((x) => stOf(x.id).submitted && !stOf(x.id).dirty)) goNext(); else submit(); }
    else if (e.key === "ArrowRight") goNext();
    else if (e.key === "ArrowLeft") goPrev();
    else if (e.key === "s" || e.key === "S") { const x = parts[0]!; S.star[x.id] = !S.star[x.id]; save(); stats(); render(); }
    else if (/^[1-9]$/.test(e.key)) {
      // Number keys answer the first open choice part.
      const x = parts.find((p) => (p.type === "single" || p.type === "multi") && !stOf(p.id).submitted && !(S.set.recall && !stOf(p.id).revealed));
      if (!x) return;
      const st = stOf(x.id);
      const i = Number(e.key) - 1;
      if (i >= x.options.length) return;
      if (x.type === "multi") { const set = new Set(Array.isArray(st.pick) ? (st.pick as number[]) : []); set.has(i) ? set.delete(i) : set.add(i); st.pick = [...set]; }
      else st.pick = i;
      renderPart(x.id);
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
    document.querySelectorAll<HTMLButtonElement>("[data-layout-seg] [data-layout]").forEach((b) => {
      const on = b.dataset["layout"] === layout();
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
  ctl<HTMLInputElement>("recall")?.addEventListener("change", (e) => { S.set.recall = (e.target as HTMLInputElement).checked; save(); for (const st of ps.values()) st.revealed = false; render(); });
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
