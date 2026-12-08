# Question banks

A question bank is a practice page for one course: questions answered one at a time, with filters,
an answer sheet and per-topic progress kept in the reader's browser. Any course can have one or more.

| | |
|---|---|
| Data | `src/content/banks/<COURSE>/<slug>.json` (schema: `banks` in `src/content.config.ts`) |
| Page | `notes/<course>/question-bank/<slug>/` (`src/pages/notes/[course]/question-bank/[bank]/index.astro`) |
| Logic | `src/scripts/bank.ts` (browser), `src/lib/banks.ts` (build: rendering, links) |
| Hub | the course hub gets a **Question banks** view (`?view=bank`, shown when the course has a bank): one card per bank in `order`, with title, summary, question counts and the reader's progress (from the bank's localStorage record) |
| Progress | `localStorage["kzh-bank:<COURSE>/<slug>"]`; Copy / Import progress moves it between devices (import: each question keeps the newer record, stars are added; progress of another bank is refused) |

Adding a bank to a new course: write the JSON file (the course needs `src/content/courses/<COURSE>.json`). Nothing else.

## File

```json
{
  "title": { "en-US": "Final Exam Question Bank", "zh-CN": "期末题库" },
  "summary": { "en-US": "…", "zh-CN": "…" },
  "order": 0,
  "kindLabels": { "real": { "en-US": "Past exams", "zh-CN": "真题" }, "pred": { "en-US": "Predicted", "zh-CN": "预测题" } },
  "topics": [
    { "id": "crawl", "label": { "en-US": "Web crawling", "zh-CN": "网络爬虫" }, "ref": "topic-crawling.en-US.md" }
  ],
  "grader": { "ai": { "endpoint": "https://…" } },
  "questions": [ … ]
}
```

- `title`, `summary`: both languages. `order`: position among the course's banks (default 0).
- `kindLabels` (optional): names for the two kinds of question. Default: Past exams / 真题 and Predicted / 预测题. When a bank has both kinds, the page shows a three-way switch (first kind, both, second kind) that starts on `real`.
- `sources` (optional): a **Source** filter, e.g. quizzes vs homework vs the sample exam: `[{ "id": "quiz", "label": {…}, "match": ["Quiz"] }]`. A question belongs to a source when one of its `src` entries starts with one of `match`. Choosing a source that has no question of the current kind switches the kind to both. Address bar: `?source=<id>`.
- `topics`: the filter and progress groups, in order. `ref` (optional) is the "Review in the notes" link for the topic's questions (see Links).
- `grader` (optional): see AI grading. `grader.ai.instructions` (≤ 2000 chars) are the course's own grading rules, added to the grader's prompt for every short answer in the bank. `grader.ai.model` (optional) picks the grading model for the whole bank; a question overrides it with `answer.aiModel`. Each is either one model for everyone or one per sign-in state, `{ "signedOut": "…", "signedIn": "…" }` (either key optional; a missing state falls back to the bank's choice for that state, then the worker's default). A model is a site model id of the worker (`SITE_MODELS`: `deepseek-v4.1-flash` signed in only, `glm-5.3-flash` owner only, `gemma-4` anyone) or a Workers AI id on its `GRADE_MODELS` list (e.g. `"@cf/qwen/qwen2.5-coder-32b-instruct"`, extendable with the worker variable of the same name); anything else fails the build (and is refused by the worker). Without either, the worker's global defaults (`DEFAULT_MODELS`) grade: Gemma 4 signed out, DeepSeek V4.1 Flash signed in. Signed-out readers only ever get free Workers AI: a paid site model named for them grades with Gemma. Leave it out and the page has no AI button.

## Questions

**Layout.** On a wide screen a multi-part question is stacked by default: the shared stem pinned at the top (a labelled, blue-tinted panel that scrolls inside when long) and the parts full width under it; the bar's switch picks side by side instead (stem left, parts right), kept for every bank in `localStorage["kzh-bank-layout"]`.

**Answering and scoring.** Practice mode opens one question at a time: a single question, or **every part of a multi-part question on one card**, each part with its own answer box and its own grade, and one Submit for all of them (parts left empty stay open). Scoring is Gradescope-style partial credit: every question or part has `points` (default: the sum of its `rubricItems`, else 1). Choices score themselves (see Scoring below). A short answer is graded by the reader: tick the rubric items earned (they add up) or type the points. With an AI grader, the AI's score (× points, rounded to ½) is recorded as soon as its grade arrives, marked as the AI's; **Change score** reopens the scoring and overwrites that attempt's record (no new attempt). A score the reader entered by hand is never replaced by a later AI check. The card shows each part's points and the question's total; the answer sheet colours full marks green, partial credit amber, none red; "Wrong last time" includes partial credit. Answers stay editable after grading: changing a graded answer fades its grade and turns Submit into **Resubmit**, which grades it as a new attempt (a new pick on a choice opens it again at once). Below full marks the answer, the right choice, a table's right values and the `why` stay behind **Show the answer**.

Every question must stand on its own: questions are shuffled, filtered and shown one at a time, so never write "same as before", "same setup" or "the graph above". Repeat the data (sentences, numbers, HTML, the graph) in each question that needs it.

**Multi-part questions** (a big question with sub-questions (a), (b), …, as on ICS 46 exams): `"type": "group"` with the shared **stem** in `q` (and `code` / `codeLang`, or a figure in the text: a ` ```viz ` block with `"figure": true`), an optional `ref`, and `parts`. Each part has its own `id` (`a`, `b`, … lowercase letters/digits), `type`, `q`, `options` / `answer` / `why` / `ref` / `code` exactly like a normal question, and may override `topic`. The question's `kind` and `src` apply to every part.

```json
{ "id": "mt-3", "topic": "bst", "kind": "real", "src": ["Midterm '26"], "type": "group",
  "q": "Consider this BST:\n\n```viz bst\n{\"keys\": \"8, 3, 10\", \"figure\": true}\n```",
  "parts": [
    { "id": "a", "type": "single", "q": "What is its height?", "options": ["0", "1", "2"], "answer": 1 },
    { "id": "b", "type": "short", "q": "Insert 5 and give the in-order traversal.", "answer": { "model": "3 5 8 10", "keywords": [] } }
  ] }
```

- On the page every part is a card of its own with the stem shown above it (kept, not redrawn, while moving between parts), labeled "(a) Part 1 of 3". Each part is answered, graded (AI included: the grader gets the stem plus the part) and recorded on its own, as `<id>.<part id>` (`mt-3.a`), so the answer sheet and progress count parts.
- **Shuffling moves whole questions**: the parts always stay together and in their written order. Filters (topic, status, search) work per part, so a filter can show a part without its siblings; it still shows the stem.
- Because of that, a part may rely on the stem but should not rely on another part's answer: if (b) continues from (a)'s result, say in (b) what the starting state is.
- Review mode prints the stem once, then the parts.

```json
{ "id": "q2-4", "topic": "crawl", "kind": "real", "src": ["Quiz 2 '26", "Past quizzes"], "type": "single",
  "q": "In the crawler code below, what would happen if line #14 was removed?",
  "code": "#1  def run(self): …", "codeLang": "python",
  "options": ["The crawl would never end", "There would be duplicated URLs in the frontier", "No changes in behavior"],
  "answer": 0,
  "why": "The URL is never marked complete, so it keeps being handed out." }
```

| Field | |
|---|---|
| `id` | Unique in the bank, `[A-Za-z0-9_-]`. Progress is keyed by it: **never renumber or reuse an id**, or readers' records move to another question |
| `topic` | A topic id of this bank |
| `kind` | `real` (from a past exam or quiz) or `pred` (written for practice, predicted) |
| `src` | Where it came from; a question that appeared on several exams lists them all (shown on the card, searchable) |
| `type` | `single`, `multi`, `match`, `short` or `table` |
| `q` | The question (Markdown) |
| `code`, `codeLang` | A code block shown under the question (Shiki; `codeLang` default `text`) |
| `options` | `single` / `multi`: the choices. `match`: the right-hand choices every row picks from |
| `answer` | `single`: an option index. `multi`: option indexes. `match`: `[row text, option index]` pairs. `short`: `{ "model": "…", "keywords": [["never end", "infinite"], ["mark", "complete"]] }`; add `"rubric": "…"` (≤ 1000 chars, grading notes for the AI on this question: what earns partial credit, common mistakes) and/or `"rubricItems": [{ "points": 2, "text": "Base case returns 0" }, …]` (the rubric the reader ticks and the AI grader scores against, Gradescope style) and/or `"code": "cpp"` (any language name) when the answer is code: a VS Code–style box (Dark+ colours for C-family languages, line numbers, Tab / Shift+Tab, Backspace removes a whole indent level, auto-indent, no spell or grammar checking, Esc leaves it), for any language name (colours for C/C++, Java and similar, C#, JavaScript/TypeScript, Go, Rust, Python, shell and SQL; other languages get the box with strings and numbers coloured), optionally with `"starter"`: the code it opens with (a signature, a skeleton with blanks), which its **Reset** button brings back and the AI grader judges correctness, edge cases and complexity rather than wording |
| `why` | The explanation shown after answering (Markdown, optional) |
| `ref` | Overrides the topic's notes link for this question (optional) |
| `points` | What the question (or part) is worth (optional; default the sum of its `rubricItems`, else 1) |

Every text field (`q`, `options`, rows, `model`, `why`) is Markdown, rendered at build time with the note renderer (inline code, `$…$` math, links, tables, code fences, ` ```mermaid ` figures and ` ```viz ` demos — validated at build time like a note's, and played in the page's UI language; a demo that steps through the solution gives the answer away, so in a question draw only the figure: add `"figure": true` (first frame's picture only, e.g. `binary-tree` with `*` for unlabeled nodes, `llrb` with `tree`, `bst` with `keys`, `graph-search` / `shortest-path` with `edges`); never describe a given structure as a child table or an edge list in prose), either one string or `{ "en-US": …, "zh-CN": … }`. A one-paragraph option or row renders inline. Since it is Markdown: escape a literal `<`, `_`, `*` or a `#` at line start (`&lt;`, `\_`, `\*`, `\#`), and end a line with two spaces to keep a line break.

The build fails on a broken bank: unknown topic, duplicate id, an answer index out of range, a `short` or `table` question with options, a table row whose length differs from `head`, or a `ref` to a note that doesn't exist.

### Tables

For exam questions that are a table to fill in (a hash table's slots, BFS / DFS `edgeTo` / `distTo`, Dijkstra and Bellman-Ford traces), `"type": "table"`: the page draws the grid with an input in every cell to answer, and grades each cell itself on submit (no AI, no self-marking).

```json
{ "id": "b", "type": "table", "q": "Run Dijkstra from 0. Fill in distTo[] and edgeTo[] with every update …",
  "answer": { "head": ["v", "distTo", "edgeTo"],
    "rows": [["0", { "given": "0" }, { "given": "–" }],
             ["4", "4", "1→4 | 1"],
             ["5", ["16", "7"], ["1→5 | 1", "4→5 | 4"]]] } }
```

- `head`: the column titles, the first one over the row labels. `rows`: each row is its label, then one entry per column.
- A cell is a **string** (the expected value; `" | "` separates accepted answers, e.g. an edge or its parent vertex; `""` = must stay empty, and `"50 | "` = 50 or empty), an **array** (the cell's history in order, old values crossed out on paper: `["16", "7"]`; each entry may have `" | "` alternatives; leave a printed start value like ∞ out of it), or `{ "given": "…" }` (printed on the sheet, not answered).
- `"list": true`: every cell is a list (a hash chain), so arrows separate values too (`11 → 16` = `11 16`); give both orders as alternatives when either is fine.
- What the reader types is compared value by value, the way it is written on paper: values separated by spaces or commas, `~~16~~ 7` = `16 7`; `1->4`, `1 → 4` and `4←1` are the same edge; `inf` = `∞`; `T` / `true`; a blank, `–` or `null` is no value; numbers `7.0` = `7`; letters ignore case. A leading `∞` or `F` (the printed start value, crossed out) is dropped, and a value repeated right after itself counts once.
- Scoring: each cell to answer 1 when right; a history cell ½ when only its last value is right; the part's score is the average over those cells × `points`. A cell that may stay empty (`""`, or an alternative like `"50 | "`) counts only when filled in, so blank slots earn nothing by themselves. Enter moves down a column; on the last cell it submits. After submit the cells are coloured and a wrong cell shows the right value under it; review mode shows the filled-in table.

### Short answers

The reader types an answer and submits. The page then shows:

- **Key points covered**: each keyword group counts once if any of its words or phrases appears in the answer, case-insensitive, at the start of a word (`dampen` matches "dampens"; `low` doesn't match "below"). A keyword with Chinese characters matches anywhere. Write groups as the ideas a grader looks for, with synonyms: `[["dead end", "no out-link", "sink"], ["visit rate", "steady", "stationary"]]`. The first word of each group is its label.
- The model answer and `why`.
- **I got it / I missed it**: the reader marks the attempt. That mark is what counts in the progress.

## Links

`ref` is written like a link between notes: `"topic-crawling.en-US.md#3-the-basic-crawl-algorithm"`, or `"../ICS-46/lec-09.en-US.md"` for another course. A string ref is used in both languages: the page links the other language's version of the same note, **without the anchor**, because heading anchors differ between languages, so the note must exist in both languages (the build fails otherwise). To keep an anchor in both, give one per language: `{ "en-US": "final-review.en-US.md#8-text-classification", "zh-CN": "final-review.zh-CN.md#8-文本分类" }` (anchors as produced by `slugifyHeading`).

## The page

**Scoring (partial credit).** Every attempt is scored 0–1 and the latest score is what the answer sheet, the stats and the hub card show:

- single: 1 or 0;
- multi: (right choices picked ÷ all right choices) − (wrong choices picked ÷ all wrong choices), floored at 0 (Canvas-style: missing one of three right choices gives 67%; picking everything gives 0);
- match: share of rows matched right;
- short: the points the reader records ÷ `points`: tick the `rubricItems` earned (they add up), type the points, or **Full marks** / **0 points**; the AI grader's `score` × `points` (rounded to ½) is filled in as the suggestion;
- multi-part questions: each part scored on its own, in points; the card shows the question's total.

Records are `{ n, c, ok, s, at }` (`s` = latest score, `c` = sum of scores, `ok` = `s === 1`); older records without `s` count as 1 / 0 from `ok`. Answer sheet: green = 100%, amber = partly, red = 0. The "Not fully right last time" filter includes partial scores. Stats show the **score rate** (average latest score of the answered questions).

- Filters: kind (when the bank has both), topic, source (when the bank defines `sources`), status (all / not answered / not fully right last time (wrong or partly right) / starred), order (in order / shuffled, a fixed shuffle until changed), search (question text, choices, code, `src`). All remembered.
- Modes: **Practice** (one question at a time) and **Review** (`?mode=review`: every question in the current filters, one after another, with the answer, model answer, explanation and note link shown; stars can be toggled, nothing is recorded; the answer sheet jumps to a question, ← → / j k move).
- Address bar: `?id=<question>&mode=&kind=&topic=&source=&status=&order=&q=<search>` (only values that differ from the defaults; `?lang=` is left alone), updated with `replaceState` as the reader moves. On load the URL wins over the saved settings; when the linked question is filtered out, the filters are widened until it shows.
- **Answer before seeing the choices**: choice questions first show a free-text box and a Show the choices button (practice for written exams); what the reader wrote stays above the choices.
- After submitting: right/wrong with the correct choices marked, `why`, and the notes link. Answer sheet (green = right last time, red = wrong, gold = starred), progress by topic (click to filter).
- Keys: 1–9 choose, Enter submit / next, ← → move, S star (also the star icon at the card's top right). Submit / Next sit directly under the answer, above the feedback, so they stay in one place.
- UI in both languages, following the site's language switch; question content is shown in the language it is written in (per field).

## AI grading

When `grader.ai.endpoint` is set, a short answer is sent to the AI grader as soon as it is submitted (a seconds counter shows while it waits; **Check again** re-sends it), and the model answer and keywords stay folded behind **Show the answer** until the reader opens them or marks the attempt. It POSTs JSON, without credentials (the endpoint must allow CORS from `https://ics.uci.edu` and `https://uci.kazuha.me`):

```ts
interface GradeRequest { bank: string; id: string; lang: "en-US" | "zh-CN"; question: string; model: string; keywords: string[][]; answer: string; answerCode?: string /* the short answer's "code" language */; instructions?: string /* grader.ai.instructions */; rubric?: string /* the question's rubric */; aiModel?: string | { signedOut?: string; signedIn?: string } /* per state, answer.aiModel else grader.ai.model: a site model id or an allowed Workers AI id; anything else is refused with an error */; token?: string /* Ask AI sign-in (SSO or access code), sent only to the Ask AI worker's origin */ }
interface GradeResponse { verdict: "correct" | "partial" | "incorrect"; score?: number /* 0–1 */; feedback?: string /* plain text */ }
```

`question` is the question's Markdown source with its code block, match rows and choices (both languages), `model` the model answer's (English when a field has two languages). The page shows the verdict, score and feedback; the reader still marks the attempt. On an error the page shows the endpoint's `{ "error": "…" }` message when there is one (rate limit, daily quota), otherwise "unavailable". The types live in `src/scripts/bank.ts`.

The endpoint is `POST /grade` on the Ask AI worker (`public/tools/ask-ai/worker.js`): `"grader": { "ai": { "endpoint": "https://ask-ai.uci.kazuha.me/grade" } }`. No login (like the page widget). Browsers on other sites are refused (the `Origin` check is not access control: scripts can send any origin); when the worker has `TURNSTILE_SECRET` set, a request also needs `pass`, the invisible Turnstile pass the page's chat widget gets (`window.kzhAskAiPass`; a 401 with `needPass: true` means get a fresh one and retry; the page always sends one, though the owner's sign-in needs none); the real limits are 40 grades per IP per 10 minutes (Cache API, so per data center and not atomic), field caps (question, model and answer 3000 chars each, 10 keyword groups of up to 8 keywords of 60 chars; the answer box has `maxlength="3000"`), and it only runs on the Custom Domains (`ask-ai.uci.kazuha.me`, and the old `ics-uci-edu-ask-ai.cf-worker.kazuha.org`), not `*.workers.dev`. It uses the model the question or bank names for the reader's state, else the worker's default for it: signed out, Gemma 4 26B A4B on Workers AI (always free); signed in (an Ask AI sign-in by SSO or access code, `localStorage.kazuha_chat_token`), DeepSeek V4.1 Flash on the site owner's OpenCode Go plan (or DeepSeek's own API when the worker has no Go key but `DEEPSEEK_API_KEY`), otherwise Gemma (thinking only for `code` answers, so prose grades take a few seconds and code ones 15–20 s; about 10 neurons a prose grade, 30–60 a code grade, out of the free 10k/day shared with Ask AI). It grades against the model answer and keyword groups (plus the bank's `instructions` and the question's `rubric`, which refine the built-in rules but can't change the reply format), treats the answer as data, and writes feedback in the request's `lang`. An empty answer is marked incorrect without calling the model. The page's toolbar has a **Sign in** button when `grader.ai.endpoint` is set (the Ask AI page, which comes back to the same question afterwards); once signed in it shows **Signed in · Sign out** (sign-out applies to the whole site). A member's Go / DeepSeek grades count against a daily cap per sign-in (shared with chat), after which grades run on Workers AI. When the page has a valid Ask AI SSO sign-in (`localStorage.kazuha_chat_token`, from `/tools/ask-ai/`) whose `sub` is in the worker's `OPENCODE_GO_OWNER_IDS`, site models run on the site owner's OpenCode Go plan instead (so `glm-5.3-flash` works), without the per-IP limit; a Workers AI id still runs on Workers AI. Any DeepSeek or Go failure (or over 90 s) falls back to Workers AI.

**Grading with your own API key.** With the Ask AI worker as the endpoint, the toolbar also has a grader select: **Site AI** (all of the above), each API key the reader saved on the Ask AI page (`public/assets/js/byok.js`: OpenAI, Claude, DeepSeek, OpenRouter or a custom OpenAI-compatible server), and **Add API key…** (opens the Ask AI page's key form with `?addkey=1&return=…`; saving a key comes back here with it selected). The choice is kept in `localStorage["kzh-bank-grader"]`. With an own key the page sends the grade request (without `token` or `pass`) to `POST /grade/prompt`, which returns the same prompt `/grade` would use as `{ system, user }` without calling any model, then sends that from the browser straight to the reader's provider and reads the reply with the same parser (last valid `{verdict, score, feedback}` object). The key never reaches the worker; the provider's error is shown as the note. Bank and question `aiModel` choices don't apply to own keys. An empty answer still goes to `/grade` (no model call).
