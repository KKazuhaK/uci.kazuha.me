// A small code box for question-bank answers: a transparent <textarea> over a
// highlighted <pre> (VS Code Dark+ colours), line numbers, auto-indent, Tab /
// Shift+Tab, and a starter that "Reset" brings back. No dependencies: a small
// tokenizer per language family (C/C++, Java-like, C#, JS/TS, Go, Rust, Python,
// shell, SQL); any other language gets the same box with strings and numbers coloured.

// Each language: line comment, block comments, string quotes, preprocessor lines,
// control keywords (purple), other keywords (blue), built-in types (teal).
// Identifiers before "(" are functions (yellow), Capitalized ones types; the rest
// variables (light blue). A language not listed gets strings and numbers only.
interface LangDef { line?: string; block?: boolean; quotes: string; triple?: boolean; pre?: boolean; ci?: boolean; ctl: string; kw: string; types?: string }
const C_CTL = "if else for while do return break continue switch case default goto";
const DEFS: Record<string, LangDef> = {
  cpp: { line: "//", block: true, quotes: `"'`, pre: true, ctl: C_CTL + " new delete throw try catch co_return co_await", kw: "int double float char bool void auto const static class struct public private protected template typename nullptr true false this unsigned long short signed using namespace operator virtual override explicit inline constexpr sizeof friend enum typedef mutable noexcept final", types: "std string vector list map set unordered_map unordered_set queue stack priority_queue pair size_t greater less unique_ptr shared_ptr" },
  java: { line: "//", block: true, quotes: `"'`, ctl: C_CTL + " new throw try catch finally", kw: "int double float char boolean void byte long short final static class interface enum extends implements public private protected abstract null true false this super import package var instanceof synchronized", types: "String Integer List ArrayList Map HashMap Set HashSet Object" },
  csharp: { line: "//", block: true, quotes: `"'`, ctl: C_CTL + " new throw try catch finally foreach yield await", kw: "int double float char bool void var string class struct interface enum public private protected internal static readonly const null true false this base using namespace async override virtual", types: "List Dictionary String Task" },
  js: { line: "//", block: true, quotes: "\"'`", ctl: C_CTL + " new throw try catch finally await yield of in", kw: "var let const function class extends import export from as async static get set null undefined true false this super typeof instanceof void delete interface type enum implements public private readonly", types: "number string boolean any unknown never Array Map Set Promise Object" },
  go: { line: "//", block: true, quotes: "\"'`", ctl: C_CTL + " range select defer go fallthrough", kw: "func var const type struct interface map chan package import nil true false", types: "int int64 float64 string bool byte rune error" },
  rust: { line: "//", block: true, quotes: `"'`, ctl: C_CTL + " loop match in", kw: "fn let mut const static struct enum impl trait pub use mod crate self Self super as ref where true false unsafe move dyn", types: "i32 i64 u32 u64 usize f64 bool str String Vec Option Some None Box Result Ok Err" },
  python: { line: "#", quotes: `"'`, triple: true, ctl: "if elif else for while return break continue try except finally raise with yield pass match case await", kw: "def class lambda import from as global nonlocal and or not in is None True False async del assert self", types: "int float str bool list dict set tuple" },
  shell: { line: "#", quotes: `"'`, ctl: "if then else elif fi for while do done case esac return exit", kw: "function local export echo cd set unset read", types: "" },
  sql: { line: "--", block: true, quotes: "'", ci: true, ctl: "case when then else end", kw: "select from where group by order having join inner left right outer on as and or not in is null insert into values update set delete create table primary key foreign references distinct limit union all exists between like count sum avg min max", types: "int integer varchar text date boolean" },
};
const ALIAS: Record<string, string> = { "c++": "cpp", c: "cpp", h: "cpp", hpp: "cpp", cc: "cpp", cs: "csharp", "c#": "csharp", javascript: "js", typescript: "js", ts: "js", jsx: "js", tsx: "js", kotlin: "java", scala: "java", dart: "java", swift: "java", py: "python", python3: "python", sh: "shell", bash: "shell", zsh: "shell", rs: "rust", golang: "go" };
const defOf = (lang: string): LangDef | null => { const l = lang.toLowerCase(); return DEFS[ALIAS[l] ?? l] ?? null; };

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const reEsc = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
const cache = new Map<LangDef, { re: RegExp; ctl: Set<string>; kw: Set<string>; types: Set<string> }>();

function compile(d: LangDef) {
  let c = cache.get(d);
  if (c) return c;
  const comment = [d.line ? `${reEsc(d.line)}[^\\n]*` : "", d.block ? "\\/\\*[\\s\\S]*?(?:\\*\\/|$)" : ""].filter(Boolean).join("|") || "(?!)";
  const strs = [...d.quotes].map((q) => {
    const e = reEsc(q);
    const triple = d.triple ? `${e}${e}${e}[\\s\\S]*?(?:${e}${e}${e}|$)|` : "";
    return q === "`" ? `\`(?:\\\\.|[^\`\\\\])*\`?` : `${triple}${e}(?:\\\\.|[^${e}\\\\\\n])*${e}?`;
  }).join("|") || "(?!)";
  const pre = d.pre ? "^[ \\t]*#[^\\n]*" : "(?!)";
  const re = new RegExp(`(${comment})|(${strs})|(${pre})|(\\b\\d[\\d.'_]*[a-zA-Z]*\\b)|([A-Za-z_$][\\w$]*)`, "gm");
  const set = (w = "") => new Set(w.split(" ").filter(Boolean).map((x) => (d.ci ? x.toLowerCase() : x)));
  c = { re, ctl: set(d.ctl), kw: set(d.kw), types: set(d.types) };
  cache.set(d, c);
  return c;
}

/** HTML for the code, coloured like VS Code's Dark+ theme. */
export function highlight(code: string, lang: string): string {
  const d = defOf(lang);
  const g = compile(d ?? { quotes: `"'`, ctl: "", kw: "" });
  let out = "";
  let last = 0;
  for (const m of code.matchAll(g.re)) {
    const i = m.index!;
    out += esc(code.slice(last, i));
    last = i + m[0].length;
    const t = esc(m[0]);
    if (m[1]) out += `<span class="tk-c">${t}</span>`;
    else if (m[2]) out += `<span class="tk-s">${t}</span>`;
    else if (m[3]) out += `<span class="tk-p">${t}</span>`;
    else if (m[4]) out += `<span class="tk-n">${t}</span>`;
    else if (!d) out += t;
    else {
      const w = d.ci ? m[0].toLowerCase() : m[0];
      const call = /^\s*\(/.test(code.slice(last));
      const cls = g.ctl.has(w) ? "tk-k2" : g.kw.has(w) ? "tk-k" : g.types.has(w) || /^[A-Z][a-z]/.test(m[0]) ? "tk-t" : call ? "tk-f" : "tk-v";
      out += `<span class="${cls}">${t}</span>`;
    }
  }
  return out + esc(code.slice(last)) + "\n";
}

const langName = (l: string) => ({ cpp: "C++", "c++": "C++", c: "C", java: "Java", csharp: "C#", cs: "C#", python: "Python", py: "Python", js: "JavaScript", javascript: "JavaScript", ts: "TypeScript", typescript: "TypeScript", go: "Go", rust: "Rust", sql: "SQL", sh: "Shell", bash: "Bash", shell: "Shell" } as Record<string, string>)[l.toLowerCase()] ?? l;

/** Markup for an editor holding `text`. `readOnly` after the answer is submitted. */
export function editorHtml(o: { text: string; lang: string; readOnly: boolean; placeholder: string; resetLabel: string; hasStarter: boolean }): string {
  const lines = Math.max(o.text.split("\n").length, 8);
  return `<div class="bk-editor" data-editor data-lang="${esc(o.lang)}">` +
    `<div class="bk-ed-bar"><span>${esc(langName(o.lang))}</span>${o.readOnly ? "" : `<button type="button" class="bk-ed-reset" data-act="code-reset">${RESET_ICON}<span>${esc(o.resetLabel)}</span></button>`}</div>` +
    `<div class="bk-ed-body"><div class="bk-ed-gutter" aria-hidden="true">${gutter(lines)}</div>` +
    `<div class="bk-ed-area"><pre class="bk-ed-hl" aria-hidden="true">${highlight(o.text, o.lang)}</pre>` +
    `<textarea data-short class="bk-code" maxlength="3000" rows="${lines}" wrap="off" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" data-gramm="false" data-gramm_editor="false" data-enable-grammarly="false" placeholder="${esc(o.placeholder)}"${o.readOnly ? " readonly" : ""}>${esc(o.text)}</textarea></div></div></div>`;
}

// Lucide rotate-ccw
const RESET_ICON = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>';

const gutter = (n: number) => Array.from({ length: n }, (_, i) => i + 1).join("\n");

/** Repaint the colours and line numbers after the text changed. */
export function refresh(ta: HTMLTextAreaElement): void {
  const ed = ta.closest<HTMLElement>("[data-editor]");
  if (!ed) return;
  const lang = ed.dataset["lang"] || "";
  ed.querySelector(".bk-ed-hl")!.innerHTML = highlight(ta.value, lang);
  const n = Math.max(ta.value.split("\n").length, 8);
  ta.rows = n;
  const g = ed.querySelector(".bk-ed-gutter")!;
  if (g.textContent!.split("\n").length !== n) g.textContent = gutter(n);
}

/** Keys inside the editor, as in VS Code: brackets and quotes close themselves, Tab / Shift+Tab indent,
 *  Backspace in the indentation removes a level, Enter keeps the indentation (one more level after an opening bracket or ":"), Esc leaves. */
export function editorKey(e: KeyboardEvent, ta: HTMLTextAreaElement): void {
  if (ta.readOnly || e.isComposing || e.metaKey || e.ctrlKey || e.altKey) return;
  const v = ta.value, s = ta.selectionStart, end = ta.selectionEnd;
  const lineStart = v.lastIndexOf("\n", s - 1) + 1;
  const put = (text: string, a: number, b: number, mode: SelectionMode = "end") => {
    ta.setRangeText(text, a, b, mode);
    ta.dispatchEvent(new Event("input", { bubbles: true }));
  };
  if (e.key === "Escape") { ta.blur(); return; }
  // VS Code's bracket and quote behaviour: auto-close, wrap a selection, type over the
  // closing character, delete an empty pair together.
  const OPEN: Record<string, string> = { "(": ")", "[": "]", "{": "}", '"': '"', "'": "'", "`": "`" };
  const CLOSE = new Set([")", "]", "}", '"', "'", "`"]);
  const next = v.charAt(s), prev = v.charAt(s - 1);
  if (Object.hasOwn(OPEN, e.key)) {
    const close = OPEN[e.key]!;
    const quote = close === e.key;
    if (s !== end) {
      e.preventDefault();
      put(e.key + v.slice(s, end) + close, s, end, "end");
      ta.setSelectionRange(s + 1, end + 1);
      return;
    }
    if (quote && next === e.key) { e.preventDefault(); ta.setSelectionRange(s + 1, s + 1); return; }
    // Close only before whitespace, the end, or a closing character; a quote not right after a word character.
    const okNext = next === "" || /[\s)\]};,:]/.test(next);
    const okPrev = !quote || !/[\w]/.test(prev);
    if (okNext && okPrev) {
      e.preventDefault();
      put(e.key + close, s, end, "start");
      ta.setSelectionRange(s + 1, s + 1);
      return;
    }
  }
  if (CLOSE.has(e.key) && s === end && next === e.key) {
    e.preventDefault();
    ta.setSelectionRange(s + 1, s + 1);
    return;
  }
  if (e.key === "Backspace" && s === end && s > 0 && Object.hasOwn(OPEN, prev) && OPEN[prev] === next) {
    e.preventDefault();
    put("", s - 1, s + 1);
    return;
  }
  // Backspace in the indentation removes one level (back to the previous tab stop), like VS Code.
  if (e.key === "Backspace" && s === end && s > lineStart && / $/.test(prev) && /^ +$/.test(v.slice(lineStart, s))) {
    e.preventDefault();
    const col = s - lineStart;
    put("", s - (col % 4 || 4), s);
    return;
  }
  if (e.key === "Tab") {
    e.preventDefault();
    // Up to the next tab stop.
    if (s === end && !e.shiftKey) { put(" ".repeat(4 - ((s - lineStart) % 4)), s, end); return; }
    // Indent or outdent every selected line.
    const a = lineStart, b = end;
    const block = v.slice(a, b).split("\n").map((l) => (e.shiftKey ? l.replace(/^ {1,4}|^\t/, "") : "    " + l)).join("\n");
    put(block, a, b, "select");
    return;
  }
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    const indent = /^[ \t]*/.exec(v.slice(lineStart, s))![0];
    const before = v.slice(lineStart, s).trimEnd();
    const after = v.slice(end).match(/^[ \t]*[}\])]/);
    if (/[{[(]$/.test(before) && after) {
      // {|} → {\n    |\n}  (also for [] and ())
      put("\n" + indent + "    " + "\n" + indent, s, end, "start");
      const caret = s + 1 + indent.length + 4;
      ta.setSelectionRange(caret, caret);
      return;
    }
    put("\n" + indent + (/[{[(:]$/.test(before) ? "    " : ""), s, end);
    return;
  }
  if (e.key === "}" && s === end && /^[ \t]+$/.test(v.slice(lineStart, s))) {
    // A closing brace on an indented empty line goes back one level.
    e.preventDefault();
    put(v.slice(lineStart, s).replace(/ {1,4}$|\t$/, "") + "}", lineStart, s);
  }
}
