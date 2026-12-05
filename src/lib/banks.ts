// Question banks (src/content/banks/<COURSE>/<slug>.json → notes/<course>/question-bank/<slug>/).
// Spec: docs/question-banks.md. At build time every text field is rendered with the note renderer
// (Markdown, KaTeX, Shiki) and note links are resolved, so the page's script only shows HTML.
import { getCollection, type CollectionEntry } from "astro:content";
import { LANGS, type Lang } from "./i18n";
import { renderMarkdown } from "./markdown/render";
import { noteLinkResolver } from "./note-links";
import { courseSlug } from "./notes";
import { courseUrl, url } from "./urls";

export type BankEntry = CollectionEntry<"banks">;
type Text = string | Record<Lang, string>;

export function parseBankId(id: string): { course: string; slug: string } {
  const [course, slug] = id.split("/") as [string, string];
  return { course, slug };
}

/**
 * Code whose lines are labelled "#1  def run(self):", "#10     f(…)" (exam style, so a
 * question can say "line #15"): the code without the labels, or null when the
 * lines aren't numbered 1, 2, 3, … The code starts where line 1's code starts.
 */
export function stripLineLabels(code: string): string | null {
  const lines = code.replace(/\n+$/, "").split("\n");
  const first = /^#1(\s+)\S/.exec(lines[0] ?? "");
  if (!first) return null;
  const col = 2 + first[1]!.length;
  const out: string[] = [];
  for (const [i, line] of lines.entries()) {
    const m = /^#(\d+)/.exec(line);
    if (!m || Number(m[1]) !== i + 1 || m[0].length >= col || /\S/.test(line.slice(m[0].length, col))) return null;
    out.push(line.slice(col));
  }
  return out.join("\n");
}

export function bankUrl(course: string, slug: string): string {
  return url(`notes/${courseSlug(course)}/question-bank/${slug}/`);
}

let cache: Promise<Map<string, BankEntry[]>> | null = null;
/** course code -> its banks, in order. */
export function getBanks(): Promise<Map<string, BankEntry[]>> {
  cache ??= getCollection("banks").then((all) => {
    const map = new Map<string, BankEntry[]>();
    for (const b of all) {
      const { course } = parseBankId(b.id);
      map.set(course, [...(map.get(course) ?? []), b]);
    }
    for (const list of map.values()) list.sort((a, b) => a.data.order - b.data.order || a.id.localeCompare(b.id));
    return map;
  });
  return cache;
}

/** Both languages' HTML for one text field; a plain string is the same in both. */
export type Html = Record<Lang, string>;

export interface ClientQuestion {
  id: string;
  topic: string;
  kind: "real" | "pred";
  src: string[];
  type: "single" | "multi" | "match" | "short";
  q: Html;
  /** Plain text of the question, for search and the AI grader. */
  plain: string;
  options: Html[];
  /** single: index; multi: indexes; match: option index per row; short: null. */
  key: number | number[] | null;
  rows: Html[];
  model: Html | null;
  modelPlain: string;
  keywords: string[][];
  /** short: the language when the answer is code ("cpp", "python"), else null. */
  answerCode: string | null;
  /** short: grading notes for the AI grader, else null. */
  rubric: string | null;
  why: Html | null;
  ref: Record<Lang, string> | null;
}

export interface ClientBank {
  v: 1;
  id: string;
  topics: { id: string; label: Record<Lang, string>; ref: Record<Lang, string> | null }[];
  kindLabels: { real: Record<Lang, string>; pred: Record<Lang, string> };
  grader: { ai: string | null; instructions: string | null };
  questions: ClientQuestion[];
}

const plainOf = (t: Text) => (typeof t === "string" ? t : t["en-US"]);
const allOf = (t: Text) => (typeof t === "string" ? t : LANGS.map((l) => t[l]).join("\n"));

/** Everything the page's script needs, rendered. */
export async function bankPayload(bank: BankEntry): Promise<ClientBank> {
  const { course } = parseBankId(bank.id);
  // Links are resolved as if written in a note of this course.
  const resolveLink = await noteLinkResolver(`${course}/bank.en-US`);
  const md = async (t: Text): Promise<Html> => {
    const out = {} as Html;
    for (const l of LANGS) {
      const src = typeof t === "string" ? t : t[l];
      // Sequential on purpose: the renderer keeps per-call state.
      const r = await renderMarkdown(src, { lang: l, codeUi: true, baseUrl: courseUrl(courseSlug(course)), resolveLink });
      out[l] = r.html;
    }
    return out;
  };
  // A one-paragraph result is unwrapped so options and rows stay inline.
  const inline = async (t: Text): Promise<Html> => {
    const h = await md(t);
    for (const l of LANGS) {
      const m = /^<p>([\s\S]*)<\/p>\s*$/.exec(h[l]);
      if (m && !m[1]!.includes("<p>")) h[l] = m[1]!;
    }
    return h;
  };
  const ref = (r: Text | undefined): Record<Lang, string> | null => {
    if (!r) return null;
    const out = {} as Record<Lang, string>;
    for (const l of LANGS) {
      const raw = typeof r === "string" ? r.replace(/\.(en-US|zh-CN)\.md(?=#|$)/, `.${l}.md`) : r[l];
      // A string ref keeps its anchor only in its own language (anchors differ between languages).
      const href = typeof r === "string" && !r.includes(`.${l}.md`) ? raw.replace(/#.*$/, "") : raw;
      const resolved = resolveLink(href);
      if (resolved === null) throw new Error(`${bank.id}: "${href}" is not a note link (write it like "topic-x.en-US.md#anchor")`);
      if (resolved === false) throw new Error(`${bank.id}: "${href}" points to a note that doesn't exist (a string ref needs the note in both languages)`);
      out[l] = resolved;
    }
    return out;
  };

  const each = async (xs: Text[], f: (t: Text) => Promise<Html>) => {
    const out: Html[] = [];
    for (const x of xs) out.push(await f(x));
    return out;
  };

  const questions: ClientQuestion[] = [];
  for (const q of bank.data.questions) {
    const a = q.answer;
    // A fence longer than any backtick run inside the code.
    const fence = "`".repeat(Math.max(3, ...[...(q.code ?? "").matchAll(/`+/g)].map((m) => m[0].length + 1)));
    const withCode = (c: string): Text => {
      const code = `\n\n${fence}${q.codeLang ?? "text"}\n${c}\n${fence}`;
      return typeof q.q === "string" ? q.q + code : { "en-US": q.q["en-US"] + code, "zh-CN": q.q["zh-CN"] + code };
    };
    let qHtml = await md(q.code ? withCode(q.code) : q.q);
    // Exam-style "#1  def …" labels: highlight the code without them and draw the
    // labels with CSS (.bk-ln), so "#3 x = 1" isn't read as a comment. Only when the
    // block really got highlighted (per-line spans); otherwise keep the labels as text.
    const numbered = q.code ? stripLineLabels(q.code) : null;
    if (numbered != null) {
      const h = await md(withCode(numbered));
      const tag = (s: string) => { const i = s.lastIndexOf("<pre "); return i < 0 ? null : { i, end: s.indexOf(">", i) }; };
      const ok = LANGS.every((l) => { const t = tag(h[l]); return t && /class="/.test(h[l].slice(t.i, t.end)) && h[l].includes('<span class="line">', t.end); });
      if (ok) {
        for (const l of LANGS) { const t = tag(h[l])!; h[l] = h[l].slice(0, t.i) + h[l].slice(t.i, t.end).replace('class="', 'class="bk-ln ') + h[l].slice(t.end); }
        qHtml = h;
      }
    }
    const isShort = q.type === "short" && typeof a === "object" && !Array.isArray(a);
    const short = isShort ? (a as { model: Text; keywords: string[][]; code?: string; rubric?: string }) : null;
    const pairs = q.type === "match" ? (a as [Text, number][]) : [];
    questions.push({
      id: q.id,
      topic: q.topic,
      kind: q.kind,
      src: q.src,
      type: q.type,
      q: qHtml,
      // Searched by the page (both languages) and sent to the AI grader as the question.
      plain: [allOf(q.q), q.code ?? "", ...pairs.map((p) => allOf(p[0])), ...(q.options ?? []).map(allOf)].join("\n"),
      options: await each(q.options ?? [], inline),
      key: q.type === "single" ? (a as number) : q.type === "multi" ? (a as number[]) : q.type === "match" ? pairs.map((p) => p[1]) : null,
      rows: await each(pairs.map((p) => p[0]), inline),
      model: short ? await md(short.model) : null,
      modelPlain: short ? plainOf(short.model) : "",
      keywords: short ? short.keywords : [],
      answerCode: short?.code ?? null,
      rubric: short?.rubric ?? null,
      why: q.why ? await md(q.why) : null,
      ref: ref(q.ref),
    });
  }
  const kl = bank.data.kindLabels ?? {
    real: { "en-US": "Past exams", "zh-CN": "真题" },
    pred: { "en-US": "Predicted", "zh-CN": "预测题" },
  };
  return {
    v: 1,
    id: bank.id,
    topics: bank.data.topics.map((t) => ({ id: t.id, label: t.label, ref: ref(t.ref) })),
    kindLabels: kl,
    grader: { ai: bank.data.grader?.ai?.endpoint ?? null, instructions: bank.data.grader?.ai?.instructions ?? null },
    questions,
  };
}
