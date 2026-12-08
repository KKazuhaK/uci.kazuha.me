// Question banks (src/content/banks/<COURSE>/<slug>.json → notes/<course>/question-bank/<slug>/).
// Spec: docs/question-banks.md. At build time every text field is rendered with the note renderer
// (Markdown, KaTeX, Shiki) and note links are resolved, so the page's script only shows HTML.
import { getCollection, type CollectionEntry } from "astro:content";
import { LANGS, type Lang } from "./i18n";
import { renderMarkdown } from "./markdown/render";
import { validateViz } from "./viz-validate";
import { noteLinkResolver } from "./note-links";
import { courseSlug } from "./notes";
import { courseUrl, url } from "./urls";

/** A grading model id for everyone, or one per sign-in state (docs/question-banks.md). */
export type GradeModel = string | { signedOut?: string | undefined; signedIn?: string | undefined };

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
  type: "single" | "multi" | "match" | "short" | "table";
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
  /** Code the editor starts with (and Reset brings back). */
  starter: string | null;
  /** AI grader model for this question (overrides the bank's). */
  aiModel: GradeModel | null;
  /** What the question is worth, and the rubric items that make it up (short answers). */
  points: number;
  rubricItems: { points: number; text: Html }[];
  /** short: grading notes for the AI grader, else null. */
  rubric: string | null;
  why: Html | null;
  ref: Record<Lang, string> | null;
  /** table: the grid (head, and per row its label and cells), else null. */
  table: ClientTable | null;
  /** A part of a multi-part question: its question's id, the shared stem, and the part's label and place. */
  group: { id: string; stem: Html; label: string; i: number; n: number } | null;
}

/**
 * A table to fill in. A cell is printed on the sheet ({ given }) or answered: `want` lists the accepted
 * answers, each a sequence of values (several values = the cell's history, old ones crossed out), each
 * value a set of accepted spellings. `hist`: the cell asks for its history (partial credit for the last value).
 */
export type ClientCell = { given: string } | { want: string[][][]; hist: boolean };
export interface ClientTable { head: string[]; rows: { label: string; cells: ClientCell[] }[]; list: boolean }

export interface ClientBank {
  v: 1;
  id: string;
  topics: { id: string; label: Record<Lang, string>; ref: Record<Lang, string> | null }[];
  kindLabels: { real: Record<Lang, string>; pred: Record<Lang, string> };
  sources: { id: string; label: Record<Lang, string>; match: string[] }[];
  grader: { ai: string | null; instructions: string | null; model: GradeModel | null };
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
      if (r.viz.length) await validateViz(r.viz, `${bank.id} (${l})`);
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

  type Data = (typeof bank.data.questions)[number];
  type Single = Extract<Data, { type: "single" | "multi" | "match" | "short" | "table" }>;
  type Part = Extract<Data, { type: "group" }>["parts"][number];

  // Question text with its code block. Exam-style "#1  def …" labels: highlight the code
  // without them and draw the labels with CSS (.bk-ln), so "#3 x = 1" isn't read as a
  // comment. Only when the block really got highlighted (per-line spans); otherwise keep
  // the labels as text.
  async function withCodeHtml(text: Text, code: string | undefined, codeLang: string | undefined): Promise<Html> {
    if (!code) return md(text);
    // A fence longer than any backtick run inside the code.
    const fence = "`".repeat(Math.max(3, ...[...code.matchAll(/`+/g)].map((m) => m[0].length + 1)));
    const withCode = (c: string): Text => {
      const block = `\n\n${fence}${codeLang ?? "text"}\n${c}\n${fence}`;
      return typeof text === "string" ? text + block : { "en-US": text["en-US"] + block, "zh-CN": text["zh-CN"] + block };
    };
    const numbered = stripLineLabels(code);
    if (numbered != null) {
      const h = await md(withCode(numbered));
      const tag = (x: string) => { const i = x.lastIndexOf("<pre "); return i < 0 ? null : { i, end: x.indexOf(">", i) }; };
      const ok = LANGS.every((l) => { const t = tag(h[l]); return t && /class="/.test(h[l].slice(t.i, t.end)) && h[l].includes('<span class="line">', t.end); });
      if (ok) {
        for (const l of LANGS) { const t = tag(h[l])!; h[l] = h[l].slice(0, t.i) + h[l].slice(t.i, t.end).replace('class="', 'class="bk-ln ') + h[l].slice(t.end); }
        return h;
      }
    }
    return md(withCode(code));
  }

  async function ask(q: Single | Part, head: { id: string; topic: string; kind: "real" | "pred"; src: string[]; ref: Text | undefined; stemPlain: string; group: ClientQuestion["group"] }): Promise<ClientQuestion> {
    const a = q.answer;
    const isShort = q.type === "short" && typeof a === "object" && !Array.isArray(a);
    const short = isShort ? (a as { model: Text; keywords: string[][]; code?: string; starter?: string; aiModel?: GradeModel; rubric?: string; rubricItems?: { points: number; text: Text }[] }) : null;
    const items = short?.rubricItems ?? [];
    const points = (q as { points?: number }).points ?? (items.length ? items.reduce((t, i) => t + i.points, 0) : 1);
    const pairs = q.type === "match" ? (a as [Text, number][]) : [];
    const tbl = q.type === "table" ? (a as { head: string[]; rows: (string | string[] | { given: string })[][]; list?: boolean }) : null;
    // "a | b" = either; a value's spellings are compared after the page's normalisation (scripts/bank.ts).
    const alts = (v: string) => v.split(" | ").map((x) => x.trim());
    const table: ClientTable | null = tbl && {
      head: tbl.head,
      list: !!tbl.list,
      rows: tbl.rows.map((r) => ({
        label: r[0] as string,
        cells: r.slice(1).map((c): ClientCell => typeof c === "object" && !Array.isArray(c) ? { given: c.given }
          // A string: whole-cell alternatives. An array: the history, one value per entry.
          : Array.isArray(c) ? { want: [c.map(alts)], hist: c.length > 1 } : { want: alts(c).map((x) => [[x]]), hist: false }),
      })),
    };
    return {
      id: head.id,
      topic: head.topic,
      kind: head.kind,
      src: head.src,
      type: q.type,
      q: await withCodeHtml(q.q, q.code, q.codeLang),
      // Searched by the page (both languages) and sent to the AI grader as the question
      // (a part carries its question's stem first).
      plain: [head.stemPlain, allOf(q.q), q.code ?? "", ...pairs.map((p) => allOf(p[0])), ...(q.options ?? []).map(allOf), tbl ? [tbl.head.join(" | "), ...tbl.rows.map((r) => r.map((c) => (typeof c === "object" && !Array.isArray(c) ? c.given : "")).join(" | "))].join("\n") : ""].filter(Boolean).join("\n"),
      options: await each(q.options ?? [], inline),
      key: q.type === "single" ? (a as number) : q.type === "multi" ? (a as number[]) : q.type === "match" ? pairs.map((p) => p[1]) : null,
      rows: await each(pairs.map((p) => p[0]), inline),
      model: short ? await md(short.model) : null,
      modelPlain: short ? plainOf(short.model) : "",
      keywords: short ? short.keywords : [],
      answerCode: short?.code ?? null,
      starter: short?.code ? (short.starter ?? null) : null,
      aiModel: short?.aiModel ?? null,
      // The AI grader sees the rubric items with their points, then the free-text notes.
      rubric: [items.length ? `Rubric (${points} pts total; score = points earned / ${points}):\n` + items.map((i) => `- [${i.points} pts] ${plainOf(i.text)}`).join("\n") : "", short?.rubric ?? ""].filter(Boolean).join("\n").slice(0, 1000) || null,
      points,
      rubricItems: await Promise.all(items.map(async (i) => ({ points: i.points, text: await inline(i.text) }))),
      why: q.why ? await md(q.why) : null,
      ref: ref(q.ref ?? head.ref),
      table,
      group: head.group,
    };
  }

  const questions: ClientQuestion[] = [];
  for (const q of bank.data.questions) {
    if (q.type === "group") {
      const stem = await withCodeHtml(q.q, q.code, q.codeLang);
      const stemPlain = [allOf(q.q), q.code ?? ""].filter(Boolean).join("\n");
      for (const [i, p] of q.parts.entries()) {
        questions.push(await ask(p, {
          id: `${q.id}.${p.id}`, topic: p.topic ?? q.topic, kind: q.kind, src: q.src, ref: q.ref, stemPlain,
          group: { id: q.id, stem, label: p.id, i, n: q.parts.length },
        }));
      }
    } else {
      questions.push(await ask(q, { id: q.id, topic: q.topic, kind: q.kind, src: q.src, ref: undefined, stemPlain: "", group: null }));
    }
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
    sources: bank.data.sources ?? [],
    grader: { ai: bank.data.grader?.ai?.endpoint ?? null, instructions: bank.data.grader?.ai?.instructions ?? null, model: bank.data.grader?.ai?.model ?? null },
    questions,
  };
}
