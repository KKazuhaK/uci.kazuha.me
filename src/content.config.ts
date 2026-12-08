import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { glob } from "astro/loaders";
import { LANGS } from "./lib/i18n";

// A grading model: a site model id of the Ask AI worker (SITE_MODELS, e.g. "glm-5.3-flash")
// or a Workers AI id on its GRADE_MODELS list (e.g. "@cf/qwen/qwen2.5-coder-32b-instruct").
// Keep the site ids in step with SITE_MODELS in public/tools/ask-ai/worker.js.
const MODEL_ID = /^(@[a-z]+\/[\w.-]+\/[\w.-]+|deepseek-v4\.1-flash|glm-5\.3-flash|gemma-4)$/;
// One model for everyone, or one per sign-in state (a missing state gets the bank's, then the worker's default).
const gradeModel = z.union([z.string().regex(MODEL_ID), z.object({ signedOut: z.string().regex(MODEL_ID).optional(), signedIn: z.string().regex(MODEL_ID).optional() }).strict()]);
const localizedText = z.object({ "en-US": z.string().min(1), "zh-CN": z.string().min(1) });

const localizedCourseCopy = z.object({
  heroPrimary: z.string(),
  heroSecondary: z.string(),
  readerHeading: z.string(),
  // {course} and {weekPhrase} are filled in per note.
  readerDescription: z.string(),
});

const courses = defineCollection({
  loader: glob({ pattern: "*.json", base: "./src/content/courses" }),
  schema: z.object({
    code: z.string().regex(/^[A-Z0-9]+-[A-Z0-9]+$/),
    name: z.string(),
    fullTitle: z.string(),
    short: z.string(),
    tagline: z.string(),
    dept: z.string(),
    tone: z.enum(["blue", "navy", "gold"]),
    // Taken this term: sorted first on the homepage and Notes home.
    current: z.boolean(),
    order: z.number().int(),
    copy: z.object(Object.fromEntries(LANGS.map((l) => [l, localizedCourseCopy])) as Record<(typeof LANGS)[number], typeof localizedCourseCopy>),
    // Optional "By topic" view on the course hub, in this order. Notes opt in with frontmatter `topics`.
    topics: z
      .array(
        z.object({
          id: z.string().regex(/^[a-z0-9-]+$/),
          label: localizedText,
          summary: localizedText.optional(),
        }),
      )
      .optional(),
  }),
});

// src/content/notes/<COURSE>/<slug>.<lang>.md, slug = lec-NN | week-NN | <special>
const NOTE_FILE = /^([A-Z0-9]+-[A-Z0-9]+)\/([a-z0-9-]+)\.(en-US|zh-CN)\.md$/;

const notes = defineCollection({
  loader: glob({
    pattern: "*/*.md",
    base: "./src/content/notes",
    generateId: ({ entry }) => {
      if (!NOTE_FILE.test(entry)) {
        throw new Error(`Note file "${entry}" must be named <COURSE>/<slug>.<en-US|zh-CN>.md`);
      }
      return entry.replace(/\.md$/, "");
    },
  }),
  schema: z.object({
    title: z.string().min(1),
    summary: z.string().min(1),
    // Only for specials (e.g. final-review) whose label can't be derived from the slug.
    label: z.object({ "en-US": z.string(), "zh-CN": z.string() }).optional(),
    // Override the slug-derived sort position.
    order: z.number().optional(),
    draft: z.boolean().default(false),
    // What the note is: a lecture/week note (default), a topic note that gathers one topic from every
    // lecture (slug topic-<id>, frontmatter topics: [<id>]), or review material (own hub view).
    kind: z.enum(["topic", "review"]).optional(),
    // Topics of the course hub's "By topic" view (ids from the course JSON). A bare id covers the
    // whole note; `sections` limits it to numbered sections, ## N. or ### N.M, as a quoted string
    // ("5-11, 13.3-13.6"). Checked in src/lib/topics.ts; both languages must list the same topics.
    topics: z
      .array(
        z.union([
          z.string(),
          z.object({ id: z.string(), sections: z.string().min(1) }).strict(),
        ]),
      )
      .optional(),
  }),
});

// Question banks: src/content/banks/<COURSE>/<slug>.json, served at notes/<course>/question-bank/<slug>/.
// Spec: docs/question-banks.md. Text fields are Markdown (one string, or one per language).
const bankText = z.union([z.string().min(1), localizedText]);
// A link to a note, written like a note link: "topic-crawling.en-US.md#3-the-basic-crawl-algorithm",
// or one per language (anchors differ between languages).
const bankRef = z.union([z.string().min(1), localizedText]);
const bankAnswer = z.union([
  z.number().int().min(0),
  z.array(z.number().int().min(0)).min(1),
  z.array(z.tuple([bankText, z.number().int().min(0)])).min(1),
  // `rubric`: grading notes for the AI grader on this question only (what earns partial credit, common mistakes).
  // `code`: the answer is code in that language (a code editor box; the AI grader judges it as code).
  // table: a grid to fill in (docs/question-banks.md, "Tables"). head = column titles, the first
  // being the row labels' column; each row = [label, ...cells]. A cell is the expected value (a string;
  // " | " separates accepted alternatives), the values in the order written, old ones crossed out
  // (an array, for "show every update"), or { given } (printed on the sheet, not answered).
  // list: a cell is a list (a hash chain), so arrows separate values ("11 → 16" = "11 16").
  z.object({ head: z.array(z.string()).min(2), rows: z.array(z.array(z.union([z.string(), z.array(z.string()).min(1), z.object({ given: z.string() }).strict()])).min(2)).min(1), list: z.boolean().optional() }).strict(),
  z.object({ model: bankText, keywords: z.array(z.array(z.string().min(1)).min(1)).default([]), code: z.string().min(1).optional(), starter: z.string().optional(), aiModel: gradeModel.optional(), rubric: z.string().min(1).max(1000).optional(),
    // Gradescope-style rubric: what earns the points; the reader ticks the items earned, the AI grader sees them.
    rubricItems: z.array(z.object({ points: z.number().positive(), text: bankText }).strict()).optional() }).strict(),
]);
// What one answerable question (or one part of a multi-part question) has.
const bankAsk = {
  type: z.enum(["single", "multi", "match", "short", "table"]),
  q: bankText,
  // A code block shown under the question.
  code: z.string().optional(),
  codeLang: z.string().optional(),
  // single / multi: the choices. match: the right-hand choices every row picks from.
  options: z.array(bankText).optional(),
  // single: an option index; multi: option indexes; match: [row text, option index] pairs;
  // short: the model answer, plus keyword groups (each group matches if any of its words appears).
  answer: bankAnswer,
  why: bankText.optional(),
  // Overrides the topic's link for this question.
  ref: bankRef.optional(),
  // Points (default: the sum of the rubric items, else 1). Choices score partial credit:
  // multi (right picks − wrong picks) / answer size, match by rows; short answers are self-graded in points.
  points: z.number().positive().optional(),
};
type Ask = { id: string; type: string; options?: unknown[] | undefined; answer: unknown };
function checkAsk(x: Ask, ctx: z.RefinementCtx<unknown>) {
  const fail = (message: string) => ctx.addIssue({ code: "custom", message: `${x.id}: ${message}` });
  const n = x.options?.length ?? 0;
  const a = x.answer;
  if (x.type === "table") {
    const t = a as { head?: unknown[]; rows?: unknown[][] };
    if (typeof a !== "object" || Array.isArray(a) || !Array.isArray(t.head) || !Array.isArray(t.rows)) { fail("a table question's answer is { head, rows }"); return; }
    if (n) fail("a table question has no options");
    for (const [i, r] of t.rows.entries()) {
      if (r.length !== t.head.length) fail(`table row ${i + 1} has ${r.length} cells, the head has ${t.head.length}`);
      if (typeof r[0] !== "string") fail(`table row ${i + 1}: the first cell is the row's label (a string)`);
    }
    if (!t.rows.some((r) => r.slice(1).some((c) => typeof c === "string" || Array.isArray(c)))) fail("a table needs at least one cell to fill in");
    return;
  }
  if (x.type === "short") {
    if (typeof a !== "object" || Array.isArray(a) || !("model" in (a as object))) fail("a short question's answer is { model, keywords }");
    if (n) fail("a short question has no options");
    return;
  }
  if (n < 2) fail(`a ${x.type} question needs at least two options`);
  if (x.type === "single" && !(typeof a === "number" && a < n)) fail("answer must be one option index");
  if (x.type === "multi" && !(Array.isArray(a) && a.every((i) => typeof i === "number" && i < n) && new Set(a as unknown[]).size === a.length)) fail("answer must be distinct option indexes");
  if (x.type === "match" && !(Array.isArray(a) && a.every((r) => Array.isArray(r) && (r[1] as number) < n))) fail("answer must be [row, option index] pairs");
}
const bankHead = {
  id: z.string().regex(/^[A-Za-z0-9_-]+$/),
  topic: z.string(),
  // "real": from a past exam or quiz; "pred": written for practice / predicted. Labels: bank.kindLabels.
  kind: z.enum(["real", "pred"]),
  // Where it came from ("Quiz 1 '26", "Past final"); a question reused on several exams lists them all.
  src: z.array(z.string()).default([]),
};
const bankSingle = z.object({ ...bankHead, ...bankAsk }).strict().superRefine((x, ctx) => checkAsk(x, ctx as z.RefinementCtx<unknown>));
// A multi-part question: a shared stem (text, code, figure) and its parts (a), (b), …, which
// always stay together and in order (shuffling moves the whole question). Each part is answered
// and recorded on its own, as "<id>.<part id>".
const bankPart = z.object({ id: z.string().regex(/^[a-z0-9]+$/), topic: z.string().optional(), ...bankAsk }).strict().superRefine((x, ctx) => checkAsk(x, ctx as z.RefinementCtx<unknown>));
const bankGroup = z
  .object({ ...bankHead, type: z.literal("group"), q: bankText, code: z.string().optional(), codeLang: z.string().optional(), ref: bankRef.optional(), parts: z.array(bankPart).min(2) })
  .strict();
const bankQuestion = z.discriminatedUnion("type", [bankGroup, bankSingle]);

const banks = defineCollection({
  loader: glob({
    pattern: "*/*.json",
    base: "./src/content/banks",
    generateId: ({ entry }) => {
      if (!/^[A-Z0-9]+-[A-Z0-9]+\/[a-z0-9-]+\.json$/.test(entry)) {
        throw new Error(`Question bank "${entry}" must be named <COURSE>/<slug>.json`);
      }
      return entry.replace(/\.json$/, "");
    },
  }),
  schema: z
    .object({
      title: localizedText,
      summary: localizedText,
      // Sort position among the course's banks (hub links).
      order: z.number().default(0),
      // Names for the two kinds of question, e.g. { real: "Past exams", pred: "Predicted" }.
      kindLabels: z.object({ real: localizedText, pred: localizedText }).optional(),
      topics: z.array(z.object({ id: z.string().regex(/^[a-z0-9-]+$/), label: localizedText, ref: bankRef.optional() }).strict()).min(1),
      // Optional "Source" filter: a question belongs to a source when one of its `src` entries starts with one of `match`.
      sources: z.array(z.object({ id: z.string().regex(/^[a-z0-9-]+$/), label: localizedText, match: z.array(z.string().min(1)).min(1) }).strict()).optional(),
      // Reserved: an endpoint that grades short answers (contract in docs/question-banks.md).
      // ai.instructions: extra grading rules for every short answer in this bank (course conventions,
      // how strict to be, notation); added to the grader's prompt. Plain text, ≤ 2000 chars.
      grader: z.object({ ai: z.object({ endpoint: z.url(), instructions: z.string().min(1).max(2000).optional(), model: gradeModel.optional() }).strict().optional() }).strict().optional(),
      questions: z.array(bankQuestion).min(1),
    })
    .strict()
    .superRefine((b, ctx) => {
      const topics = new Set(b.topics.map((t) => t.id));
      const seen = new Set<string>();
      for (const q of b.questions) {
        if (seen.has(q.id)) ctx.addIssue({ code: "custom", message: `duplicate question id ${q.id}` });
        seen.add(q.id);
        if (!topics.has(q.topic)) ctx.addIssue({ code: "custom", message: `${q.id}: unknown topic "${q.topic}"` });
        if (q.type === "group") {
          const parts = new Set<string>();
          for (const p of q.parts) {
            if (parts.has(p.id)) ctx.addIssue({ code: "custom", message: `${q.id}: duplicate part id ${p.id}` });
            parts.add(p.id);
            if (p.topic && !topics.has(p.topic)) ctx.addIssue({ code: "custom", message: `${q.id}.${p.id}: unknown topic "${p.topic}"` });
          }
        }
      }
    }),
});

export const collections = { courses, notes, banks };
