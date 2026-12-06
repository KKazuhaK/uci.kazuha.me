// A small code box for question-bank answers: a transparent <textarea> over a
// highlighted <pre> (VS Code Dark+ colours), line numbers, auto-indent, Tab /
// Shift+Tab, and a starter that "Reset" brings back. No dependencies: the
// tokenizer below knows C-family syntax, which is all the banks ask for; other
// languages get the same box without colours.

const CONTROL = new Set("if else for while do return break continue switch case default new delete throw try catch goto co_return".split(" "));
const KEYWORD = new Set(
  "int double float char bool void auto const static class struct public private protected template typename nullptr true false this unsigned long short signed using namespace operator virtual override explicit inline constexpr sizeof friend enum typedef mutable noexcept final".split(" "),
);
const TYPE = new Set("std string vector list map set unordered_map unordered_set queue stack priority_queue pair size_t greater less".split(" "));
const C_LIKE = new Set(["cpp", "c++", "c", "java", "javascript", "js", "typescript", "ts", "go", "rust", "csharp", "cs"]);

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const TOKEN = /(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|("(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|(^[ \t]*#[^\n]*)|(\b\d[\d.']*[a-zA-Z]*\b)|([A-Za-z_]\w*)/gm;

/** HTML for the code, coloured like VS Code's Dark+ theme. */
export function highlight(code: string, lang: string): string {
  if (!C_LIKE.has(lang.toLowerCase())) return esc(code);
  let out = "";
  let last = 0;
  for (const m of code.matchAll(TOKEN)) {
    const i = m.index!;
    out += esc(code.slice(last, i));
    last = i + m[0].length;
    const t = esc(m[0]);
    if (m[1]) out += `<span class="tk-c">${t}</span>`;
    else if (m[2]) out += `<span class="tk-s">${t}</span>`;
    else if (m[3]) out += `<span class="tk-p">${t}</span>`;
    else if (m[4]) out += `<span class="tk-n">${t}</span>`;
    else {
      const w = m[0];
      const next = code.slice(last).match(/^\s*(\(|<)/);
      const cls = CONTROL.has(w) ? "tk-k2" : KEYWORD.has(w) ? "tk-k" : TYPE.has(w) || /^[A-Z]/.test(w) ? "tk-t" : next?.[1] === "(" ? "tk-f" : "tk-v";
      out += `<span class="${cls}">${t}</span>`;
    }
  }
  return out + esc(code.slice(last)) + "\n";
}

const langName = (l: string) => ({ cpp: "C++", "c++": "C++", c: "C", java: "Java", python: "Python", py: "Python", js: "JavaScript", javascript: "JavaScript", ts: "TypeScript", typescript: "TypeScript" } as Record<string, string>)[l.toLowerCase()] ?? l;

/** Markup for an editor holding `text`. `readOnly` after the answer is submitted. */
export function editorHtml(o: { text: string; lang: string; readOnly: boolean; placeholder: string; resetLabel: string; hasStarter: boolean }): string {
  const lines = Math.max(o.text.split("\n").length, 8);
  return `<div class="bk-editor" data-editor data-lang="${esc(o.lang)}">` +
    `<div class="bk-ed-bar"><span>${esc(langName(o.lang))}</span>${o.readOnly ? "" : `<button type="button" class="bk-ed-reset" data-act="code-reset">${esc(o.resetLabel)}</button>`}</div>` +
    `<div class="bk-ed-body"><div class="bk-ed-gutter" aria-hidden="true">${gutter(lines)}</div>` +
    `<div class="bk-ed-area"><pre class="bk-ed-hl" aria-hidden="true">${highlight(o.text, o.lang)}</pre>` +
    `<textarea data-short class="bk-code" maxlength="3000" rows="${lines}" wrap="off" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" data-gramm="false" data-gramm_editor="false" data-enable-grammarly="false" placeholder="${esc(o.placeholder)}"${o.readOnly ? " readonly" : ""}>${esc(o.text)}</textarea></div></div></div>`;
}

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

/** Keys inside the editor: Tab / Shift+Tab indent, Enter keeps the indentation (one more level after "{"), Esc leaves. */
export function editorKey(e: KeyboardEvent, ta: HTMLTextAreaElement): void {
  if (ta.readOnly || e.metaKey || e.ctrlKey || e.altKey) return;
  const v = ta.value, s = ta.selectionStart, end = ta.selectionEnd;
  const lineStart = v.lastIndexOf("\n", s - 1) + 1;
  const put = (text: string, a: number, b: number, mode: SelectionMode = "end") => {
    ta.setRangeText(text, a, b, mode);
    ta.dispatchEvent(new Event("input", { bubbles: true }));
  };
  if (e.key === "Escape") { ta.blur(); return; }
  if (e.key === "Tab") {
    e.preventDefault();
    if (s === end && !e.shiftKey) { put("    ", s, end); return; }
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
    const after = v.slice(end).match(/^[ \t]*\}/);
    if (before.endsWith("{") && after) {
      // {|} → {\n    |\n}
      put("\n" + indent + "    " + "\n" + indent, s, end, "start");
      const caret = s + 1 + indent.length + 4;
      ta.setSelectionRange(caret, caret);
      return;
    }
    put("\n" + indent + (before.endsWith("{") ? "    " : ""), s, end);
    return;
  }
  if (e.key === "}" && s === end && /^[ \t]+$/.test(v.slice(lineStart, s))) {
    // A closing brace on an indented empty line goes back one level.
    e.preventDefault();
    put(v.slice(lineStart, s).replace(/ {1,4}$|\t$/, "") + "}", lineStart, s);
  }
}
