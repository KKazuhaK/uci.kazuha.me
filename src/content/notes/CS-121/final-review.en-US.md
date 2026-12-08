---
title: "Final Review"
summary: "Final review for CS 121: exam facts and format, every calculation type on the list (Jaccard, tf-idf and cosine, HITS, PageRank, precision, recall, F-measure, P@K, average precision, MAP, interpolation, MRR, DCG and NDCG, centroid text classification) with the slides' examples solved and extra practice, code reading on the crawler and indexer code, Quizzes 1–4 answered without the answer choices, last year's final and an earlier Quiz 4 from Quizlet with checked answers, key definitions, likely conceptual questions and a formula card for the cheat sheet."
kind: "review"
---

# CS 121: Information Retrieval — Final Review

## Table of Contents

- [1. Exam Facts and How to Use This Page](#1-exam-facts-and-how-to-use-this-page)
- [2. Calculation: Jaccard](#2-calculation-jaccard)
- [3. Calculation: tf, idf, tf-idf and Cosine](#3-calculation-tf-idf-tf-idf-and-cosine)
- [4. Calculation: HITS](#4-calculation-hits)
- [5. Calculation: PageRank](#5-calculation-pagerank)
- [6. Calculation: Precision, Recall and F-measure](#6-calculation-precision-recall-and-f-measure)
- [7. Calculation: Ranked Evaluation (P@K, AP, MAP, MRR, NDCG)](#7-calculation-ranked-evaluation-pk-ap-map-mrr-ndcg)
- [8. Text Classification](#8-text-classification)
- [9. Code Reading](#9-code-reading)
- [10. The Quizzes Without Answer Choices](#10-the-quizzes-without-answer-choices)
- [11. Past Finals and Quiz 4 (from Quizlet)](#11-past-finals-and-quiz-4-from-quizlet)
- [12. Important Definitions](#12-important-definitions)
- [13. Conceptual Questions](#13-conceptual-questions)
- [14. Formula Card and Top 5 Things to Remember](#14-formula-card-and-top-5-things-to-remember)

> UCI CS 121 / IN4MATX 141: Information Retrieval — Prof. Alberto Krone-Martins, Fall 2026.
> Built from the "On the Final Exam" slide (L27 p2), Quizzes 1–4, the Week 1–9 notes and the Week 10 decks (L26 Search Engine Evaluation, L27 Text Classification; there is no Week 10 note yet, so [§7](#7-calculation-ranked-evaluation-pk-ap-map-mrr-ndcg) and [§8](#8-text-classification) teach them in full). Each topic links to its topic note for the full explanation; this page is the exam layer on top.
> Every number below was reproduced with a script; every Python block was run and shows its real output. Problems marked **Practice (mine)** are not from the slides; they use small made-up inputs to drill a calculation the slides only define.

---

## 1. Exam Facts and How to Use This Page

| | |
|---|---|
| **When** | **Wednesday, December 9, 10:30 am – 12:30 pm** (2 hours), as the scheduling email shown in class on Dec 2 says |
| **Where** | **HIB** (the room number is cut off on the photo of the email; check the announcement) |
| **Format** | In person, **on paper**; the Schedule still says "bring your laptop charged" |
| **Cheat sheet** | **ONE page, hand-written.** Your name, UCI ID and email at the **top left**; you **leave it with the TA** before leaving |

> ⚠️ **Pitfall**: Canvas still lists a "Final Exam" quiz on **Mon Dec 7, 7–9 pm**. The scheduling email shown in class is newer; go by Dec 9 unless the professor says otherwise.

**What is on it** (L27 p2, the same slide shown in class):

| Part | What to expect | Where on this page |
|---|---|---|
| A few quiz-type multiple choice questions | "Some might be from the previous quizzes, so please study them" | [§10](#10-the-quizzes-without-answer-choices) |
| Code reading questions | Crawler loop, `is_valid`, indexer pseudocode, merges | [§9](#9-code-reading) |
| Some important definitions | Short, precise one-liners | [§12](#12-important-definitions) |
| **Calculation questions** | **Jaccard, tf-idf, HITS, PageRank, Precision, Recall, F-measure, MAP, text classification** | [§2](#2-calculation-jaccard)–[§8](#8-text-classification) |
| Conceptual questions | "Why", "what goes wrong", "compare" | [§13](#13-conceptual-questions) |
| *(Last year's final and past Quiz 4)* | Same style, often the same questions | [§11](#11-past-finals-and-quiz-4-from-quizlet) |

🗣️ The professor's hint (relayed on the class Discord): to get an idea of the exam, **do the quizzes without the answer choices** — i.e. be ready to write the explanation, not just pick it. [§10](#10-the-quizzes-without-answer-choices) does exactly that for Quizzes 1–4.

**The whole course in one list** (L27 p27–28), with the topic notes:

| Course block | Topic note |
|---|---|
| Search engine history, search & advertising, the Web corpus and its users, SEO | [Search Engines & the Web](topic-search-engines.en-US.md) |
| Web crawling | [Web Crawling](topic-crawling.en-US.md) |
| Duplicates, encodings, storage | [Document Conversion, Storage & Duplicates](topic-documents.en-US.md) |
| Text processing | [Text Processing](topic-text-processing.en-US.md) |
| Index construction, MapReduce | [Indexing](topic-indexing.en-US.md) |
| Boolean retrieval, scored retrieval, tf-idf | [Retrieval Models](topic-retrieval-models.en-US.md), [Query Processing](topic-query-processing.en-US.md) |
| Link analysis (PageRank, HITS) | [Link Analysis](topic-link-analysis.en-US.md) |
| Evaluation: Precision, Recall, MAP and NDCG | [Evaluation](topic-evaluation.en-US.md) + [§6–7](#6-calculation-precision-recall-and-f-measure) here |
| Text classification | [§8](#8-text-classification) here |

> 📝 **Not covered**: this year's Quiz 0 (ungraded). **Quiz 4** (Dec 2) is in [§10.4](#104-quiz-4-ranked-retrieval); [§11](#11-past-finals-and-quiz-4-from-quizlet) has **last year's final** and the earlier **Quiz 4** (from Quizlet), with answers checked.

---

## 2. Calculation: Jaccard

The overlap of two sets $A$ and $B$ (L20 p27–30):

$$J(A, B) = \frac{|A \cap B|}{|A \cup B|}$$

$J(A, A) = 1$, $J(A, B) = 0$ when they share nothing, and the sets need not be the same size. To score a document, take $A$ = the query's terms and $B$ = the document's terms. The same formula compares two **n-gram fingerprints** for near-duplicate detection, against a threshold $\tau$ (L11 p35–38): see [Week 4 §12.3](week-04.en-US.md#123-the-tropical-fish-fingerprint-l11-p3134).

**Why Jaccard is not enough** (L20 p31–34), the standard conceptual follow-up:

1. It ignores **term frequency** (a term counts once however often it occurs).
2. It ignores that **rare terms are more informative** than frequent ones.
3. Its length normalization is crude; a gentler variant divides by $\sqrt{|A \cup B|}$ instead.

These three gaps are exactly what tf, idf and cosine fix ([§3](#3-calculation-tf-idf-tf-idf-and-cosine)).

> ⚠️ **Pitfall**: Work on **sets**: remove duplicate terms first. And the denominator is the **union**, not the sum of the sizes (shared terms count once).

### 2.1 Practice (mine)

Query $q$ = *ides of march*. $d_1$ = *caesar died in march*, $d_2$ = *the long march*. Compute $J(q, d_1)$, $J(q, d_2)$ and the $\sqrt{|A \cup B|}$ variant. Which document wins?

<details>
<summary>Solution</summary>

| | $\lvert q \cap d\rvert$ | $\lvert q \cup d\rvert$ | Jaccard | $\lvert q \cap d\rvert / \sqrt{\lvert q \cup d\rvert}$ |
|---|---|---|---|---|
| $d_1$ | 1 (*march*) | 6 | 1/6 = 0.167 | 0.408 |
| $d_2$ | 1 (*march*) | 5 | 1/5 = 0.200 | 0.447 |

$d_2$ wins only because it is **shorter**: both share the same single word. Jaccard can't tell that *march* matters more than *of*, and can't reward a document that says *march* five times — the motivation for tf-idf.

</details>

---

## 3. Calculation: tf, idf, tf-idf and Cosine

Full treatment: [Retrieval Models §3–5](topic-retrieval-models.en-US.md#3-term-weighting-jaccard-tf-idf-and-tf-idf).

**Log-frequency weight** (L20 p45–46): relevance does not grow linearly with the count.

$$w_{t,d} = \begin{cases} 1 + \log_{10} \mathrm{tf}_{t,d} & \text{if } \mathrm{tf}_{t,d} > 0 \\ 0 & \text{otherwise} \end{cases}$$

tf 0 → 0, 1 → 1, 2 → 1.3, 10 → 2, 1000 → 4.

**idf** (L20 p52–54), with $N$ = number of documents and $\mathrm{df}_t$ = number of documents containing $t$:

$$\mathrm{idf}_t = \log_{10}\left(N / \mathrm{df}_t\right)$$

$N = 10^6$: df 1 → 6, 100 → 4, 1,000 → 3, 10,000 → 2, 100,000 → 1, $10^6$ → 0.

**tf-idf and the overlap score** (L20 p58–61):

$$w_{t,d} = \left(1 + \log_{10} \mathrm{tf}_{t,d}\right) \times \log_{10}\left(N / \mathrm{df}_t\right) \qquad \mathrm{Score}(q, d) = \sum_{t \in q \cap d} w_{t,d}$$

**Cosine** (L21–L22): turn query and document into weight vectors, divide each by its length $\sqrt{\sum_i w_i^2}$, then take the dot product:

$$\cos(\vec q, \vec d) = \frac{\vec q \cdot \vec d}{|\vec q|\,|\vec d|} = \sum_i \hat q_i\, \hat d_i$$

SMART notation `ddd.qqq` (L21 p44–47): letters for tf (n natural, l log), df (n none, t idf), normalization (n none, c cosine); **lnc.ltc** = documents log tf, no idf, cosine; queries log tf, idf, cosine.

The slides' worked examples, all solved in the week notes:

| Example | Slides | Answer | Solved in |
|---|---|---|---|
| Fill in the idf table, $N = 10^6$ | L20 p54 | 6, 4, 3, 2, 1, 0 | [Week 7 §20.7](week-07.en-US.md#207-fill-in-the-idf-table-l20-p54) |
| *insurance* or *try*? (cf ≈ equal, df 3997 vs 8760) | L20 p57 | *insurance*: lower df → higher idf | [Week 7 §20.8](week-07.en-US.md#208-insurance-or-try-l20-p57) |
| Three novels, pairwise cosine (lnc) | L21 p34–41 | SaS–PaP 0.94, SaS–WH 0.79, PaP–WH 0.69 | [Week 8 §14.2](week-08.en-US.md#142-how-similar-are-the-three-novels-l21-p3441) |
| *best car insurance* with lnc.ltc | L21 p47–53 | score **0.8** | [Week 8 §14.3](week-08.en-US.md#143-score-best-car-insurance-with-lncltc-l21-p4753) |

The lnc.ltc table, step by step (change the inputs and re-run to drill):

```viz tfidf-cosine
{"title": "tf-idf example: lnc.ltc (L21 p47–53)", "docs": "d: car insurance auto insurance", "query": "best car insurance", "scheme": "lnc.ltc", "df": "auto:5000 best:50000 car:10000 insurance:1000", "N": 1000000, "interactive": true}
```

> ⚠️ **Pitfall**: idf uses **df** (documents containing the term), never the collection frequency (total occurrences). A term **not in the query** still counts in the **document's length** (and vice versa); it just contributes 0 to the dot product. And idf has **no effect on a one-term query** (L20 p55–56).

### 3.1 Practice (mine)

$N = 1000$; df: *best* 500, *car* 100, *insurance* 10. Document $d$ has tf *car* 3, *insurance* 1, *best* 0. Query *best car insurance*. Compute each term's tf-idf weight in $d$ and $\mathrm{Score}(q, d) = \sum_{t \in q \cap d} w_{t,d}$.

<details>
<summary>Solution</summary>

| term | tf | $1 + \log_{10}\mathrm{tf}$ | idf $= \log_{10}(1000/\mathrm{df})$ | tf-idf |
|---|---|---|---|---|
| best | 0 | 0 | 0.301 | 0 |
| car | 3 | 1.477 | 1.0 | 1.477 |
| insurance | 1 | 1.0 | 2.0 | 2.0 |

Score = 0 + 1.477 + 2.0 = **3.477**. *best* is in the query but not in $d$, so it is not in $q \cap d$. The single *insurance* outweighs the three *car*s: it is ten times rarer.

</details>

---

## 4. Calculation: HITS

Full treatment: [Link Analysis §2](topic-link-analysis.en-US.md#2-hits-hubs-and-authorities).

Built per query on a **base set** (root set = pages matching the query, plus pages linking to or linked from it). Every page gets a hub score $h$ and an authority score $a$ (L24 p20–27):

$$h(x) \leftarrow \sum_{x \mapsto y} a(y) \qquad\qquad a(x) \leftarrow \sum_{y \mapsto x} h(y)$$

1. Start with $h(x) = a(x) = 1$ for every page.
2. **Hub** = sum of the authority scores of the pages it **points to**; **authority** = sum of the hub scores of the pages that **point to it**. Compute both from the previous round's values.
3. **Scale down** after each iteration (divide by the max or the sum — any consistent factor; only the **relative** values matter).
4. About **5 iterations** get close to the steady state. Report the top hubs and top authorities.

The slides give no numeric HITS run, so expect to do one by hand on a small graph like the one below. Write a table: one row per iteration, raw values, then scaled values.

> ⚠️ **Pitfall**: The arrows are the whole trick: hub ← **out**-links' authorities, authority ← **in**-links' hubs. A page with no out-links has hub score 0; a page nobody links to has authority 0.

### 4.1 Practice (mine): the slide's "mobile telecom" picture

The slide's hope (L24 p11): hubs Alice and Bob link to the carriers. Take **Alice → AT&T, Sprint** and **Bob → AT&T, Sprint, Tmob**. Run 3 iterations, scaling each score vector so its **maximum is 1**.

<details>
<summary>Solution</summary>

Only Alice and Bob have out-links (non-zero hub scores); only the carriers have in-links (non-zero authorities).

| Iteration | h(Alice) | h(Bob) | a(AT&T) | a(Sprint) | a(Tmob) |
|---|---|---|---|---|---|
| 0 | 1 | 1 | 1 | 1 | 1 |
| 1 raw | 1 + 1 = 2 | 1 + 1 + 1 = 3 | 1 + 1 = 2 | 2 | 1 |
| 1 scaled | 0.667 | 1 | 1 | 1 | 0.5 |
| 2 raw | 1 + 1 = 2 | 1 + 1 + 0.5 = 2.5 | 0.667 + 1 = 1.667 | 1.667 | 1 |
| 2 scaled | 0.8 | 1 | 1 | 1 | 0.6 |
| 3 raw | 2 | 2.6 | 1.8 | 1.8 | 1 |
| 3 scaled | 0.769 | 1 | 1 | 1 | 0.556 |

(Iteration 1 uses the iteration-0 values on both sides; iteration 2 uses the scaled iteration-1 values, and so on.) After 5 iterations the scores settle near h(Alice) ≈ 0.78, a(Tmob) ≈ 0.56. **Top hub: Bob** (he points to every authority); **top authorities: AT&T and Sprint** (pointed to by both hubs).

</details>

---

## 5. Calculation: PageRank

Full treatment: [Link Analysis §3–4](topic-link-analysis.en-US.md#3-pagerank-the-random-surfer).

**Random surfer with teleporting** (L24 p36–41): follow a random out-link; at a dead end jump to a random page; otherwise teleport with a small probability (10% on the slide). The long-term visit rate is the page's score. **Query-independent**, computed once for the whole web.

**The formula** (L24 p52, the Google paper's form):

$$PR(A) = (1 - d) + d \left( \frac{PR(T_1)}{C(T_1)} + \dots + \frac{PR(T_n)}{C(T_n)} \right)$$

$T_1 \dots T_n$ link **to** $A$; $C(T_i)$ is the number of **out-links of $T_i$**; $d$ is the damping factor, usually **0.85**. Start with every $PR = 1$ and iterate; with this form the PageRanks **average to 1** (they sum to $N$).

**The slides' example** (L24 p53–56): A → B, B → C, C → A and C → B, $d = 0.85$.

| Iteration | PR(A) | PR(B) | PR(C) |
|---|---|---|---|
| 0 | 1 | 1 | 1 |
| 1 | 0.575 | 1.425 | 1 |
| 2 | 0.575 | 1.06375 | 1.36125 |
| limit | 0.6444 | 1.1922 | 1.1634 |

Each row is computed **only from the previous row** (that's what the slide does): e.g. iteration 1, $PR(B) = 0.15 + 0.85 \cdot (1/1 + 1/2) = 1.425$. B wins: both A and C vote for it. Full iteration table: [Week 9 §21.3](week-09.en-US.md#213-pagerank-iterations-on-the-a-b-c-graph-l24-p5356).

```viz pagerank
{"title": "PageRank on the slides' A, B, C graph (L24 p53–56)", "graph": "A -> B; B -> C; C -> A, B", "interactive": true}
```

> ⚠️ **Pitfall**: Divide by the **voter's out-degree** $C(T_i)$, not by $A$'s in-degree. And the "10% teleport" of the random walk is $d = 0.9$; the formula's $d = 0.85$ is a 15% teleport.

### 5.1 Practice (mine)

Same graph, but compute iteration 1 with $d = 0.5$, starting from all 1s.

<details>
<summary>Solution</summary>

$1 - d = 0.5$.

- $PR(A) = 0.5 + 0.5 \cdot PR(C)/2 = 0.5 + 0.25 = 0.75$
- $PR(B) = 0.5 + 0.5 \cdot (PR(A)/1 + PR(C)/2) = 0.5 + 0.5 \cdot 1.5 = 1.25$
- $PR(C) = 0.5 + 0.5 \cdot PR(B)/1 = 1.0$

Sum = 3 = $N$, as it must be. A smaller $d$ pulls every page toward 1 (more teleporting, less weight on links).

</details>

---

## 6. Calculation: Precision, Recall and F-measure

Full treatment: [Evaluation §6](topic-evaluation.en-US.md#6-precision-recall-and-classification-errors).

$A$ = the **relevant** documents, $B$ = the **retrieved** ones (L25 p28–29 · L26 p4):

| | Relevant | Non-Relevant |
|---|---|---|
| **Retrieved** | $A \cap B$ | $\overline{A} \cap B$ (false positive, Type I) |
| **Not Retrieved** | $A \cap \overline{B}$ (false negative, Type II) | $\overline{A} \cap \overline{B}$ |

$$\text{Recall} = \frac{|A \cap B|}{|A|} \qquad \text{Precision} = \frac{|A \cap B|}{|B|} \qquad \text{Fallout} = \frac{|\overline{A} \cap B|}{|\overline{A}|}$$

- **Recall**: how well the engine finds **all the relevant** documents. **Precision**: how well it **rejects non-relevant** ones.
- **False negatives** as a fraction of the relevant = $1 - \text{Recall}$ (L26 p5).

**F-measure** (L26 p6–8): one number from both, the **harmonic mean**:

$$F = \frac{1}{\frac{1}{2}\left(\frac{1}{R} + \frac{1}{P}\right)} = \frac{2RP}{R + P} \qquad\qquad F_\beta = \frac{(\beta^2 + 1)RP}{R + \beta^2 P}$$

**Why harmonic?** It emphasizes the **small** value: a system can't score well by maxing one measure and ignoring the other (the arithmetic mean is pulled up by one unusually large value). $\beta$ sets the relative importance: $\beta > 1$ weights **recall** more, $\beta < 1$ weights precision more, $\beta = 1$ is plain $F$.

> ⚠️ **Pitfall**: Each measure has its own denominator: recall ÷ **all relevant**, precision ÷ **all retrieved**, fallout ÷ **all non-relevant**. Fallout is not $1 - \text{precision}$.

### 6.1 Practice (mine)

A collection of 100 documents has 20 relevant to the query. The engine retrieves 10, of which 6 are relevant. Compute precision, recall, $F_1$ and fallout.

<details>
<summary>Solution</summary>

$|A| = 20$, $|B| = 10$, $|A \cap B| = 6$, $|\overline{A}| = 80$, $|\overline{A} \cap B| = 10 - 6 = 4$.

- Precision = 6/10 = **0.6**
- Recall = 6/20 = **0.3**
- $F_1 = 2 \cdot 0.3 \cdot 0.6 / (0.3 + 0.6) = 0.36 / 0.9 =$ **0.4** (the arithmetic mean would be 0.45: the harmonic mean sits nearer the weak recall)
- Fallout = 4/80 = **0.05**

</details>

### 6.2 Practice (mine): $F_\beta$

At rank 5 of the slides' Ranking #1 (L26 p10), $R = 4/6 = 0.667$ and $P = 4/5 = 0.8$. Compute $F_1$, $F_2$ and $F_{0.5}$.

<details>
<summary>Solution</summary>

- $F_1 = 2 \cdot 0.667 \cdot 0.8 / (0.667 + 0.8) =$ **0.727**
- $F_2 = 5 \cdot 0.667 \cdot 0.8 / (0.667 + 4 \cdot 0.8) =$ **0.690**
- $F_{0.5} = 1.25 \cdot 0.667 \cdot 0.8 / (0.667 + 0.25 \cdot 0.8) =$ **0.769**

Recall is the weaker value here, so the recall-heavy $F_2$ comes out lowest and the precision-heavy $F_{0.5}$ highest.

</details>

---

## 7. Calculation: Ranked Evaluation (P@K, AP, MAP, MRR, NDCG)

This is Week 10 (L26), not in any earlier note. Precision and recall judge a **set**; a search engine returns a **ranking**, so we measure precision and recall **at each rank position** (L26 p9–10).

### 7.1 Precision@K and Recall@K

Set a rank threshold $K$, compute the % relevant in the top $K$, ignore everything below $K$ (L26 p9). Recall@K is the same idea. Slide example, ranks 1–5 = relevant, not, relevant, not, relevant: **P@3 = 2/3, P@4 = 2/4, P@5 = 3/5**.

**Ranking effectiveness** (L26 p10): 6 relevant documents, two rankings of 10 (■ = relevant):

| Rank | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| Ranking #1 | ■ | □ | ■ | ■ | ■ | ■ | □ | □ | □ | ■ |
| Recall | 0.17 | 0.17 | 0.33 | 0.5 | 0.67 | 0.83 | 0.83 | 0.83 | 0.83 | 1.0 |
| Precision | 1.0 | 0.5 | 0.67 | 0.75 | 0.8 | 0.83 | 0.71 | 0.63 | 0.56 | 0.6 |
| Ranking #2 | □ | ■ | □ | □ | ■ | ■ | ■ | □ | ■ | ■ |
| Recall | 0.0 | 0.17 | 0.17 | 0.17 | 0.33 | 0.5 | 0.67 | 0.67 | 0.83 | 1.0 |
| Precision | 0.0 | 0.5 | 0.33 | 0.25 | 0.4 | 0.5 | 0.57 | 0.5 | 0.56 | 0.6 |

How to fill a row: keep a running count $h$ of relevant documents seen; at rank $k$, recall $= h / 6$ and precision $= h / k$. Recall only goes up (at a relevant document); precision goes up at a relevant document and down at a non-relevant one. (Ranking #1's precision at rank 8 is $5/8 = 0.625$; the slide rounds to 0.63, the script to 0.62.)

### 7.2 Summarizing a ranking

Three ways (L26 p11, p19):

1. Recall and precision at **fixed rank positions** (P@K).
2. Precision at **standard recall levels** 0.0, 0.1, …, 1.0 — needs **interpolation** (§7.5).
3. **Averaging the precision values at the ranks where a relevant document was retrieved** → average precision.

### 7.3 Average Precision

(L26 p12–13) Take the rank $K_1, K_2, \dots, K_R$ of each **relevant** document, compute P@K at each, and average:

$$\text{AP} = \frac{1}{R}\sum_{i=1}^{R} P@K_i$$

Slide example (relevant at ranks 1, 3, 5, $R = 3$): $\frac{1}{3}\left(\frac{1}{1} + \frac{2}{3} + \frac{3}{5}\right) \approx$ **0.76**.

The two rankings above:

- Ranking #1: $(1.0 + 0.67 + 0.75 + 0.8 + 0.83 + 0.6)/6 =$ **0.78**
- Ranking #2: $(0.5 + 0.4 + 0.5 + 0.57 + 0.56 + 0.6)/6 =$ **0.52**

> ⚠️ **Pitfall**: Only the precision values **at relevant documents** enter the average (the bold ones), and you divide by $R$, the number of relevant documents. If a relevant document is never retrieved, its precision counts as **0** (it still counts in $R$).

### 7.4 MAP: averaging across queries

(L26 p14–18) **Mean Average Precision** = the mean of the AP values over a set of queries. It is the **most commonly used measure in research papers**; it **assumes the user wants many relevant documents** per query, and it **needs many relevance judgments**.

Slide example: query 1 has 5 relevant documents, query 2 has 3.

| Rank | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| Query 1 | ■ | □ | ■ | □ | □ | ■ | □ | □ | ■ | ■ |
| Precision | **1.0** | 0.5 | **0.67** | 0.5 | 0.4 | **0.5** | 0.43 | 0.38 | **0.44** | **0.5** |
| Query 2 | □ | ■ | □ | □ | ■ | □ | ■ | □ | □ | □ |
| Precision | 0.0 | **0.5** | 0.33 | 0.25 | **0.4** | 0.33 | **0.43** | 0.38 | 0.33 | 0.3 |

- AP(query 1) $= (1.0 + 0.67 + 0.5 + 0.44 + 0.5)/5 =$ **0.62**
- AP(query 2) $= (0.5 + 0.4 + 0.43)/3 =$ **0.44**
- **MAP** $= (0.62 + 0.44)/2 =$ **0.53**

(Unrounded: 0.622, 0.443, MAP 0.533.)

> 💡 **Key Insight**: MAP is a **macro** average: each query counts equally, however many relevant documents it has. Average the APs, not all the precision values pooled together.

### 7.5 Recall-precision graphs and interpolation

(L26 p20–26) Plotting each ranking's (recall, precision) points gives a jagged saw-tooth. To average across queries, compute precision at the **standard recall levels** with **interpolation**:

$$P(R) = \max\{P' : R' \ge R \wedge (R', P') \in S\}$$

$S$ is the set of observed (recall, precision) points: the interpolated precision at recall level $R$ is the **maximum precision observed at any recall level $\ge R$**. This gives a **step function** (never increasing as recall grows) and defines precision at recall 0.0.

For the two queries of §7.4 (L26 p24):

| Recall | 0.0 | 0.1 | 0.2 | 0.3 | 0.4 | 0.5 | 0.6 | 0.7 | 0.8 | 0.9 | 1.0 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Query 1 | 1.0 | 1.0 | 1.0 | 0.67 | 0.67 | 0.5 | 0.5 | 0.5 | 0.5 | 0.5 | 0.5 |
| Query 2 | 0.5 | 0.5 | 0.5 | 0.5 | 0.43 | 0.43 | 0.43 | 0.43 | 0.43 | 0.43 | 0.43 |
| Average | 0.75 | 0.75 | 0.75 | 0.59 | **0.55** | 0.47 | 0.47 | 0.47 | 0.47 | 0.47 | 0.47 |

> ⚠️ **Slide error**: L26 p24 prints the average at recall 0.4 as 0.47; with the slide's own rows it is $(0.67 + 0.43)/2 = 0.55$.

The **average recall-precision graph** (L26 p25) joins these averaged points; the slide overlays it on the two step functions. A graph for 50 queries (L26 p26) is much smoother.

### 7.6 Focusing on top documents: P@R and MRR

(L26 p27–29) Users look only at the **top** of the list, and some tasks (navigational search, question answering) have only **one** relevant document, so recall is not always appropriate.

- **Precision at rank R** (R typically 5, 10, 20): easy to compute, average and understand, but **not sensitive to rank positions less than R** (where inside the top R the relevant documents sit doesn't matter).
- **Reciprocal rank**: 1 / the rank of the **first** relevant document. **MRR** (mean reciprocal rank) averages it over a set of queries. **Very sensitive to rank position.**

### 7.7 DCG and NDCG

(L26 p30–39) For **graded relevance** (e.g. 0–3) and two assumptions: highly relevant documents are **more useful** than marginally relevant ones, and the **lower** a relevant document is ranked, the **less useful** it is (less likely to be examined). Gain is accumulated from the top and **discounted** at lower ranks, typically by $1/\log_2(\text{rank})$ (rank 4 → 1/2, rank 8 → 1/3).

$$\mathrm{CG}_p = \sum_{i=1}^{p} rel_i \qquad \mathrm{DCG}_p = rel_1 + \sum_{i=2}^{p} \frac{rel_i}{\log_2 i}$$

Alternative used by some web search companies (more emphasis on **highly** relevant documents):

$$\mathrm{DCG}_p = \sum_{i=1}^{p} \frac{2^{rel_i} - 1}{\log(1 + i)}$$

**NDCG** = DCG ÷ the DCG of the **perfect ranking** (the same judgments sorted in decreasing order), so $\mathrm{NDCG} \le 1$ at every rank; that makes averaging easier across queries with different numbers of relevant documents.

**Slide example** (L26 p37–39), judgments 3, 2, 3, 0, 0, 1, 2, 2, 3, 0:

| Rank | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| $rel_i$ | 3 | 2 | 3 | 0 | 0 | 1 | 2 | 2 | 3 | 0 |
| discount $\log_2 i$ | — | 1 | 1.59 | 2 | 2.32 | 2.59 | 2.81 | 3 | 3.17 | 3.32 |
| discounted gain | 3 | 2 | 1.89 | 0 | 0 | 0.39 | 0.71 | 0.67 | 0.95 | 0 |
| DCG | 3 | 5 | 6.89 | 6.89 | 6.89 | 7.28 | 7.99 | 8.66 | 9.61 | 9.61 |
| ideal (3,3,3,2,2,2,1,0,0,0) DCG | 3 | 6 | 7.89 | 8.89 | 9.75 | 10.53 | 10.88 | 10.88 | 10.88 | 10.88 |
| NDCG | 1 | 0.83 | 0.87 | **0.78** | 0.71 | 0.69 | 0.73 | 0.8 | 0.88 | 0.88 |

So DCG@5 = 6.89 and DCG@10 = 9.61 (L26 p38).

> ⚠️ **Slide errors**: L26 p39 prints the ideal DCG at rank 10 as "10" (it stays 10.88: ranks 8–10 add 0), and NDCG at rank 4 as 0.76 ($6.89 / 8.89 = 0.78$). Its ideal DCG at rank 6 is 10.52 (10.528 rounds to 10.53).

### 7.8 Summary of the measures

(L26 p40–42) **No single measure is the correct one** for every application: choose measures appropriate for the task, use a **combination** (each shows a different aspect of effectiveness), analyze performance of **individual queries**, and optimize the engine using **user behavior** (click logs). Click logs are huge: search logs grow by 10+ TB per day; published studies used from 108k sessions up to 0.26 PB of data.

| Measure | Rewards | Blind to |
|---|---|---|
| P@K | relevant docs in the top K | order inside the top K; recall |
| Recall | finding all relevant docs | ranking order |
| F | balance of P and R (harmonic) | ranking order |
| AP / MAP | relevant docs ranked early, many relevant docs | graded relevance |
| MRR | the first relevant doc early | everything after it |
| NDCG | highly relevant docs early | — (needs graded judgments) |

### 7.9 Practice (mine)

**(a)** A ranking of 8 has relevant documents at ranks 2, 3 and 6; the query has **4** relevant documents in total. Compute P@5, R@5 and AP. **(b)** Three queries have their first relevant document at ranks 1, 3 and 2. Compute MRR. **(c)** Graded judgments 2, 0, 3 at ranks 1–3: compute DCG@3 and NDCG@3.

<details>
<summary>Solution</summary>

**(a)** Top 5 holds ranks 2 and 3 → P@5 = 2/5 = **0.4**, R@5 = 2/4 = **0.5**. Precision at the relevant ranks: P@2 = 1/2, P@3 = 2/3, P@6 = 3/6. The 4th relevant document is never retrieved → contributes 0. AP $= (0.5 + 0.667 + 0.5 + 0)/4 =$ **0.417**.

**(b)** MRR $= (1/1 + 1/3 + 1/2)/3 = 1.833/3 =$ **0.611**.

**(c)** DCG@3 $= 2 + 0/\log_2 2 + 3/\log_2 3 = 2 + 0 + 1.893 =$ **3.893**. Ideal order 3, 2, 0: $3 + 2/1 + 0 = 5$. NDCG@3 $= 3.893/5 =$ **0.779**.

</details>

---

## 8. Text Classification

This is Week 10 (L27 p3–20), not in any earlier note.

**The task** (L27 p4–6). Given a representation of a document $d$ (usually a high-dimensional **bag of words**) and a fixed set of classes $C = \{c_1, c_2, \dots, c_J\}$, determine $\gamma(d) \in C$, where $\gamma$ is a **classification function** ("classifier"). **Supervised learning**: from a **training set** $D$ of documents each labeled with a class in $C$, a learning method learns $\gamma$; a new test document $d_t$ is assigned $\gamma(d_t) \in C$.

**Methods used for text** (L27 p7): Naive Bayes (simple & common), k-Nearest Neighbors (simple & powerful), Support-vector machines (generally more powerful), decision trees → random forests → gradient-boosted trees (e.g. xgboost), neural networks… All **need hand-classified training data**; many systems mix methods (**ensembles**).

**Features** (L27 p8–10): classifiers can use any feature (URL, email address, punctuation, capitalization, dictionaries, network features). The simplest view is the **bag of words**: only word features, all of the words. The slide's movie review ("I love this movie! It's sweet, but with satirical humor…") becomes counts such as *great* 2, *love* 2, *recommend* 1, *laugh* 1, *happy* 1, and $\gamma(\text{counts}) = c$.

**Feature selection** (L27 p11–12). Why: text has 10,000–1,000,000+ unique words; most classifiers can't handle that many (**the curse of dimensionality**); fewer features **reduce training time** (quadratic or worse in the number of features for some methods), make runtime models **smaller and faster**, and can **improve generalization** (drop noisy features, avoid **overfitting**). Simplest method: keep the **most frequent terms** above a frequency threshold — no particular foundation, but they are the words that can be well estimated and are most often available as evidence; in practice ~90% as good as better methods.

**Classification in vector space** (L27 p13–17). Each document is a vector, one component per term, normally **unit length**; terms are the axes (10,000+ dimensions). The training set is a labeled set of points. **Premise 1**: documents in the same class form a **contiguous region**; **premise 2**: regions of different classes **don't overlap (much)**. Learning a classifier = building **surfaces that delineate the classes** (the slide: Government, Science, Arts regions and "What is the class of this document?").

**The simple centroid classifier** (L27 p18–20):

1. For each class $c$, compute its **centroid** from the training documents $D_c$ of that class:

$$\vec\mu(c) = \frac{1}{|D_c|} \sum_{d \in D_c} \vec v(d)$$

2. Compute the **distance** between the unknown document and each centroid.
3. Assign the class of the **nearest centroid** (the slide's unknown document → **Government**).

> ⚠️ **Pitfall**: The centroid is the **component-wise average** of the class's vectors (divide by the number of documents in the class, $|D_c|$, not by the number of classes). Normalize the vectors first if the question says so.

### 8.1 Practice (mine)

Vocabulary (*ball*, *vote*, *team*). Training: **Sports** = (4, 0, 1), (3, 1, 0); **Politics** = (0, 3, 1), (1, 4, 0). Classify $d$ = (2, 1, 1) with the centroid classifier and Euclidean distance. Does cosine agree?

<details>
<summary>Solution</summary>

Centroids: $\mu(\text{Sports}) = ((4+3)/2, (0+1)/2, (1+0)/2) = (3.5, 0.5, 0.5)$; $\mu(\text{Politics}) = (0.5, 3.5, 0.5)$.

Distances from $d$:

- to Sports: $\sqrt{(2-3.5)^2 + (1-0.5)^2 + (1-0.5)^2} = \sqrt{2.75} =$ **1.66**
- to Politics: $\sqrt{(2-0.5)^2 + (1-3.5)^2 + (1-0.5)^2} = \sqrt{8.75} =$ **2.96**

Nearest centroid → **Sports**. Cosine agrees: 0.91 with Sports, 0.57 with Politics.

</details>

---

## 9. Code Reading

The quizzes used the A2 crawler loop three times, so expect it again, plus slide pseudocode. For each, know **what every line does** and **what breaks if a line is removed**.

### 9.1 The A2 crawler loop (Quiz 2 Q3–Q7, Quiz 3 Q3)

```python
#1 def run(self):
#2     while True:
#3         tbd_url = self.frontier.get_tbd_url()
#4         if not tbd_url:
#5             self.logger.info("Frontier is empty. Stopping Crawler.")
#6             break
#7         resp = download(tbd_url, self.config, self.logger)
#8         self.logger.info(
#9             f"Downloaded {tbd_url}, status <{resp.status}>, "
#10            f"using cache {self.config.cache_server}.")
#11        scraped_urls = scraper(tbd_url, resp)
#12        for scraped_url in scraped_urls:
#13            self.frontier.add_url(scraped_url)
#14        self.frontier.mark_url_complete(tbd_url)
#15        time.sleep(self.config.time_delay)
```

| Line(s) | What happens | If removed |
|---|---|---|
| #3 | The **next URL to download is picked** from the frontier | — |
| #4–#6 | If there are **no more URLs**, log it and **stop** the crawler | The loop never ends normally |
| #7 | **The next URL is downloaded** (one at a time, through the cache server) | — |
| #11–#13 | Extract the page's links and **add** them to the frontier (the frontier skips already-seen URLs) | No new pages are discovered |
| #14 | Mark the URL **complete** | **The crawl would never end** (the URL stays "to be downloaded" and is handed out again) |
| #15 | Wait between requests (**politeness**) | The crawler is **impolite**, and **perhaps much faster**, depending on the remote servers |

### 9.2 The PDF-only `is_valid` (Quiz 2 Q16, Quiz 3 Q2)

```python
import re
from urllib.parse import urlparse

def is_valid(url):
    parsed = urlparse(url)
    if parsed.scheme not in set(["http", "https"]):
        return False
    return re.match(r".*\.(pdf)$", parsed.path.lower())

for u in ["https://ics.uci.edu/~lopes/paper.PDF",
          "https://ics.uci.edu/~lopes/",
          "https://example.com/download?id=42"]:
    print(u, bool(is_valid(u)))
```

```text
https://ics.uci.edu/~lopes/paper.PDF True
https://ics.uci.edu/~lopes/ False
https://example.com/download?id=42 False
```

**Is it sufficient for a crawler that wants PDFs only? No.** (1) It looks only at the **URL's path**, never at the **data**: a URL ending in `.pdf` can return HTML or an error page, and a real PDF can live at a URL without the extension (third line), so the response's content type and bytes must be checked. (2) It rejects every HTML page — but the crawler must still **fetch HTML pages to discover the links** to PDFs, or it never gets past the seeds.

### 9.3 Croft's `CrawlerThread` (L7 p13–15)

```text
procedure CrawlerThread(frontier)
    while not frontier.done() do
        website ← frontier.nextSite()
        url ← website.nextURL()
        if website.permitsCrawl(url) then
            text ← retrieveURL(url)
            storeDocument(url, text)
            for each url in parse(text) do
                frontier.addURL(url)
            end for
        end if
        frontier.releaseSite(website)
    end while
end procedure
```

Two jobs: **download pages if authorized** (`permitsCrawl` = robots.txt) and **discover new URLs**. Politeness lives in `nextSite()` / `releaseSite()`: the frontier hands out one **site** at a time, so a thread can't hammer one host. Details: [Web Crawling §3](topic-crawling.en-US.md#3-the-basic-crawl-algorithm).

### 9.4 The in-memory indexer (L16 p19–22, Quiz 3 Q11–Q12)

```text
procedure BuildIndex(D)                      ▷ D is a set of text documents
    I ← HashTable()                          ▷ Inverted list storage
    n ← 0                                    ▷ Document numbering
    for all documents d ∈ D do
        n ← n + 1
        T ← Parse(d)                         ▷ Parse document into tokens
        Remove duplicates from T
        for all tokens t ∈ T do
            if I_t ∉ I then
                I_t ← List<Posting>()
            end if
            I_t.append(Posting(n))
        end for
    end for
    return I
end procedure
```

True statements (Quiz 3 Q11): it **processes all documents it is given** (no batches), and it **will not work for sufficiently large data** (the whole index lives in one in-memory hash table). False: batches, index on disk, terms "placed in lists" (terms are hash-table **keys**; their *postings* are in lists).

**Fix for "out of memory"** (Quiz 3 Q12, L17 p7–11): read documents in **batches**; after each batch **sort and write the partial index to disk**, empty the hash table, and **merge** the partial files at the end (multi-way merge). `n` keeps counting across batches, so docIDs stay globally increasing. Details: [Indexing §7](topic-indexing.en-US.md#7-external-construction-partial-indexes-and-merging).

### 9.5 The URL → docID indexer (Quiz 3 Q15)

```text
procedure BuildIndex(D)
  I <- HashTable          # Maps terms to postings lists
  Docids <- HashTable     # Maps doc id numbers to URLs
  n <- 0
  for all documents d in D do
    if d.url not in Docids.Values() then
      Docids[n] = d.url;
    else
      continue            # We've seen this d already
    T <- RemoveDups(Parse (d))
    for all tokens t in T do
      if not t in I then
        I[t] <- List
      I[t].append(Posting(n))
    end for
    n <- n+1
  end for
  return I, Docids
end procedure
```

**Complexity in $N$ documents: $O(N^2)$.** `Docids` is keyed by **number**, so `d.url not in Docids.Values()` is a **linear scan** of all URLs seen so far: $1 + 2 + \dots + N$ comparisons. Fix: keep a second hash table (or set) keyed by URL, so the check is $O(1)$ and the loop $O(N)$ (ignoring document length).

### 9.6 INTERSECT (L15 p32)

```text
INTERSECT(p1, p2)
 1  answer ← ⟨ ⟩
 2  while p1 ≠ NIL and p2 ≠ NIL
 3  do if docID(p1) = docID(p2)
 4        then ADD(answer, docID(p1))
 5             p1 ← next(p1)
 6             p2 ← next(p2)
 7        else if docID(p1) < docID(p2)
 8                then p1 ← next(p1)
 9                else p2 ← next(p2)
10  return answer
```

Walk both docID-**sorted** lists at once, always advancing the pointer with the **smaller** docID: $O(x + y)$. Three sorted lists: **$O(n + m + q)$** (Quiz 3 Q16). Unsorted lists: **sorting first helps** ($O(n \log n)$ per list instead of comparing everything with everything, Quiz 3 Q17). For many terms, process in **increasing df** order: start with the rarest term so the intermediate result stays small (Quiz 3 Q18: *master AND software AND engineering AND of*). Details: [Query Processing §2](topic-query-processing.en-US.md#2-and-by-merging-postings-skip-pointers-and-query-order). Document-at-a-time vs term-at-a-time pseudocode: [Query Processing §3](topic-query-processing.en-US.md#3-document-at-a-time-vs-term-at-a-time).

### 9.7 The A1 tokenizer (Quiz 1 Q16, Quiz 2 Q19)

A1's token = **a sequence of alphanumeric characters, case-insensitive**; no `re`. Every other character ends the token:

```python
def tokenize(text):
    """A1 baseline: alphanumeric runs, case-insensitive."""
    tokens, cur = [], []
    for ch in text:
        if ch.isascii() and ch.isalnum():
            cur.append(ch.lower())
        elif cur:
            tokens.append("".join(cur))
            cur = []
    if cur:
        tokens.append("".join(cur))
    return tokens

print(tokenize("Hello darling! Did you get my 3rd e-mail?"))
print(tokenize("O’Connor has a Ph.D., and works for IBM, a top 500 company."))
```

```text
['hello', 'darling', 'did', 'you', 'get', 'my', '3rd', 'e', 'mail']
['o', 'connor', 'has', 'a', 'ph', 'd', 'and', 'works', 'for', 'ibm', 'a', 'top', '500', 'company']
```

---

## 10. The Quizzes Without Answer Choices

Each question as an open question, with the answer you'd write and the reason. Cover the right two columns and answer out loud.

### 10.1 Quiz 1 (Intro, the Web, SEO, ads, crawling basics)

| # | Question | Answer | Why |
|---|---|---|---|
| 1 | What is Information Retrieval? | A field concerned with the **structure, analysis, organization, storage, searching and retrieval of information** | Not just search engines, not databases |
| 2 | Examples of IR work? | Filtering documents, classifying books, web search engines, automatically answering support questions | Designing a relational database is **not** IR |
| 3 | Web / vertical / desktop / peer-to-peer / enterprise search are… | All "gathering and finding information" — in different scopes | Web = whole web; vertical = one topic/domain; desktop = your computer; P2P = across peers; enterprise = a company's documents |
| 4 | Database or search engine? | Database: "female students named Smith", "temperature in Crystal Cove between two dates". Search engine: "what's on at UCI today", "split words in Python", "weather in Bali" | Databases answer **well-defined queries on structured data**; search engines handle **vague** needs and **rank** by relevance |
| 5 | What contributes to relevance? | **All of them**: textual similarity, popularity, author, the user's location, the document's origin, the user's prior queries | Web relevance is $R(Q, D, \dots)$: query, document **and** context |
| 6 | "The right side of the architecture is done before any query" — true? | **False** | The **left** side (acquisition, transformation, index creation) is offline; the right side (UI, ranking, evaluation) runs at query time |
| 7 | How are ads integrated with search? | The query goes to both the search engine and the ad engine; search returns the most relevant results, the **ad engine runs an auction on the query words** | Not round-robin, and ads aren't ranked by relevance alone |
| 8 | CPM vs CPC? | CPM = cost per **1000 impressions** (showing the ad); CPC = cost per **click** | "Mil" = thousand |
| 9 | Name the parts of `A://B/C?D#E` | scheme, authority, path, query, fragment | The IP address is not a URL part |
| 10 | Which are URIs? | The ISBN, `http://www.ics.uci.edu/~lopes` and `rmi://filter.uci.edu` | A URI identifies a resource (a URN like an ISBN, or a URL); a bare title is not an identifier |
| 11 | Other ways to get web data besides crawling? | **Targeted downloads** of specific URLs, **data dumps** from companies/organizations, **web APIs** | The four flavors of acquiring web data |
| 12 | `User-agent: *` disallows `/foo`, `/bar`; `User-agent: Googlebot` disallows `/baz/a`. What may Googlebot crawl? | It **may** crawl `/foo` and `/bar`; it may **not** crawl `/baz/a` | A bot-specific group **replaces** the `*` group for that bot |
| 13 | Should crawlers send hundreds of requests per second to a site? | **False** | Politeness: one site at a time, with delays |
| 14 | What does Text Acquisition consist of? | **Web crawlers** | Desktop crawlers and scanning are other acquisition settings |
| 15 | How large is the Web in hosts? | **O(billion)** | ~1.1–1.8 billion websites |
| 16 | Tokenize "Hello darling! Did you get my 3rd e-mail?" (A1 rules) | `hello darling did you get my 3rd e mail` | Lower-case; `-` and `!` split ([§9.7](#97-the-a1-tokenizer-quiz-1-q16-quiz-2-q19)) |

### 10.2 Quiz 2 (Web crawling, duplicates, tokens)

| # | Question | Answer | Why |
|---|---|---|---|
| 1 | Parts of `https://www.google.com/search?q=java#top` | `https` scheme, `www.google.com` hostname/authority, `/search` path, `?q=java` query, `#top` fragment | — |
| 2 | Should crawlers hit one site as fast as possible to crawl faster? | **No** | Impolite, may overload or get you blocked; crawl many sites in parallel instead |
| 3–7 | The `run()` loop: lines #15, #14, #7, #4–#6, #3 | See the table in [§9.1](#91-the-a2-crawler-loop-quiz-2-q3q7-quiz-3-q3) | — |
| 8 | What is a crawler trap? | A **chain of URLs that may never end** (e.g. an infinite calendar) | Not "uninteresting pages" or non-HTML files |
| 9 | Are all crawler traps deliberate? | **False** | Most come from dynamic pages (calendars, session IDs) by accident |
| 10 | What is the frontier? | The set of URLs **seen but not yet crawled** | Starts as the seeds; not the crawled set |
| 11 | HTTP 3xx? | **Redirection** | 2xx success, 4xx client error, 5xx server error |
| 12 | HTTP 2xx? | **Page retrieved successfully** | — |
| 13 | Is the PDF-only `is_valid` sufficient? | **No** | Checks only the URL, not the data; and blocks the HTML pages that link to PDFs ([§9.2](#92-the-pdf-only-is_valid-quiz-2-q16-quiz-3-q2)) |
| 14 | Why did A2 crawl through a cache server? | So **100+ student crawlers** couldn't **overload the ICS network** if badly written | Not speed, not user agents |
| 15 | Which methods directly detect **near** duplicates? | **Fingerprints** (n-gram) and **Simhash** | CRC and BLAKE3 are exact-duplicate hashes |
| 16 | "The deep web is the encrypted part of the web" — true? | **False** | The deep web is what crawlers can't reach: behind logins, forms, scripts, or unlinked — not "encrypted" |
| 17 | Which are URIs? | ISBN, `rmi://filter.uci.edu`, `http://www.ics.uci.edu/~lopes` | Same as Quiz 1 Q10 |
| 18 | Name the parts of `A://B/C?D#E` | scheme, authority, path, query, fragment | Same as Quiz 1 Q9 |
| 19 | "O'Connor has a Ph.D., and works for IBM, a top 500 company." Which token rule gives which output? | `O Connor has a Ph D … top 500 company` → **A** (alphanumeric runs). `Connor has Ph … top company` → **C** (2+ letters). The two others → **Other** | The first output drops `500` but keeps one-letter tokens: no rule does both. The last keeps `500` but drops one-letter tokens: same. **B** would keep `O'Connor` and `Ph.D.` whole |
| 20 | Main problem of a term-document matrix for large collections? | **An inefficient use of memory** | It is extremely sparse: most cells are 0 |

### 10.3 Quiz 3 (Index construction and Boolean retrieval)

| # | Question | Answer | Why |
|---|---|---|---|
| 1 | What is IR? | Same as Quiz 1 Q1 | — |
| 2 | PDF-only `is_valid` sufficient? | **No** | [§9.2](#92-the-pdf-only-is_valid-quiz-2-q16-quiz-3-q2) |
| 3 | Remove `time.sleep` (#15)? | **Impolite**, and possibly much faster depending on the servers | [§9.1](#91-the-a2-crawler-loop-quiz-2-q3q7-quiz-3-q3) |
| 4 | Incidence matrix: *information* = 0011, *retrieval* = 1010 (pages 1–4). *information AND retrieval*? | **page 3** | 0011 AND 1010 = 0010 |
| 5 | Main problem of the matrix? | **Inefficient use of memory** (most cells are 0) | — |
| 6 | What is an inverted index? | A **map with terms as keys and postings lists as values** | Not the matrix, not doc → words |
| 7 | Minimum information in a posting? | **The document ID** | Counts and positions are optional extras |
| 8 | S1 "I tried searching for this error…", S2 "To be or not to be, this is the question.", S3 "This seems to do the trick." Postings for *this*? | **S1, S2, S3** | Case folding: *This* in S3 is the same term |
| 9 | How many terms in the inverted index for S1–S3? | **20** | Distinct lower-cased words across the three sentences (*this*, *to*, *the* are shared) |
| 10 | Which words of the HTML (`h1`, `strong`, `p`) are most important for A3? | **Important Announcement Do not bypass the cache** | Headings and bold text get extra weight; plain `<p>` text doesn't |
| 11 | True about the in-memory `BuildIndex`? | Processes **all** documents given; **won't work for sufficiently large data** | [§9.4](#94-the-in-memory-indexer-l16-p1922-quiz-3-q11q12) |
| 12 | Can we build indexes larger than memory? Best way? | **Yes**: offload the in-memory hash table to files every so often and **merge the files** at the end | Writing postings straight to disk means a seek per update — far too slow |
| 13 | Reading 1 MB sequentially from memory is faster than from disk? | **True** | — |
| 14 | A disk seek is 10× slower than a memory reference? | **False** | **Several orders of magnitude** slower (ms vs ns) |
| 15 | Complexity of the URL-checking `BuildIndex` in $N$? | **$O(N^2)$** | The `Docids.Values()` scan ([§9.5](#95-the-url--docid-indexer-quiz-3-q15)) |
| 16 | Best 3-way merge of **sorted** lists of sizes $n, m, q$? | **$O(n + m + q)$** | One pass with three pointers |
| 17 | **Unsorted** lists: does sorting first help? | **Yes, it benefits from sorting first** | Sorting is $O(n \log n)$; intersecting unsorted lists directly compares far more pairs |
| 18 | Best order for *master of software engineering* (AND)? | **master AND software AND engineering AND of** | Increasing list length (df): 2, 3, 7, 16 |
| 19 | Can one disk file directly replace RAM to avoid partial indexes for a multi-TB index? | **False** | Every random update becomes a disk seek |
| 20 | Best way to keep the index up to date? | **Small temporary indexes in memory** for new/modified pages, searched together with the main index, **merged into the main index before memory is full** | Rebuilding from scratch is too slow; large disk-based temporary indexes lose the speed advantage |

### 10.4 Quiz 4 (Ranked retrieval)

This year's Quiz 4 (Dec 2) reused earlier quizzes almost word for word: all 18 of its questions had appeared before (Q1 in Quiz 1, Q3–Q6 in Quizzes 2–3, Q7–Q18 in the earlier Quiz 4 in [§11.2](#112-past-quiz-4-ranking-the-calculation-questions), Q2 in an older quiz), so **expect the final to reuse quiz questions too**. Turkey documents: S1 *deep fry turkey is the bomb turkey*, S2 *I like slow slow roasted turkey*, S3 *turkey stuffing contains the turkey liver*.

| # | Question | Answer | Why |
|---|---|---|---|
| 1 | "Crawlers can and should send hundreds of requests per second to a site" | **False** | Politeness: one host at a time, with a delay |
| 2 | "If it's on the Web, a crawler has the right to get it" | **False** | robots.txt, terms of use, copyright |
| 3 | What is a crawler trap? | **A chain of URLs that may never end** | Calendars, session IDs, ever-deeper paths |
| 4 | Remove `time.sleep` (#15) from the A2 loop? | **Impolite**, and **could crawl much faster depending on the servers** | [§9.1](#91-the-a2-crawler-loop-quiz-2-q3q7-quiz-3-q3) |
| 5 | Postings for *this* in S1–S3 of Quiz 3 Q8 | **S1, S2, S3** | Case folding |
| 6 | Minimum information in a posting? | **The document ID** | — |
| 7 | Jaccard(*turkey breast*, S3) | **1/6** | {turkey} / {turkey, breast, stuffing, contains, the, liver} |
| 8 | df(*turkey*) | **3** | Documents, not occurrences (5) |
| 9 | idf(*turkey*) | **log(3/3) = 0** | In every document → no weight. Distractors: log(3/5) puts the 5 occurrences in place of df, log(5/3) flips it, log(13/3) uses the vocabulary size (13 distinct words) instead of N |
| 10 | tf-idf(*turkey*, S1) | **0** | (1 + log 2) × 0; the distractors use a wrong idf (log(3/2), log(5/3)), one also a wrong tf (1 + log 3) |
| 11 | With one-term queries, idf affects the ranking | **False** | Same constant for every document |
| 12 | tf-idf decreases as occurrences in the document increase | **False** | tf part increases |
| 13 | tf-idf increases with rarity in the corpus | **True** | idf = log(N/df) |
| 14 | In the VSM, the points are… | **The documents** | Terms are the axes |
| 15 | Q [1,1,1,1], D1 [0,2,1,0], D2 [1,0,1,1]: ranking by cosine | **D2, D1** | 0.866 vs 0.671 |
| 16 | Cosine captures proximity in terms of… | **The angle between the vectors** | — |
| 17 | Why tiered indexes? | **More efficient scoring: score the more important documents first** | Not "skip less important documents": lower tiers are used when the top tier gives fewer than K |
| 18 | Order for *web AND ranked AND retrieval* (df 154,383 / 623,146 / 483,259) | **(web AND retrieval) first, then ranked** | Increasing df |

---

## 11. Past Finals and Quiz 4 (from Quizlet)

The professor reuses questions, and students have posted earlier versions of this course's quizzes and finals on Quizlet. The answers there are student-written; every answer below was **checked against the slides and recomputed**, and the two places where the posted answer needs a note say so.

> 🔗 **Sets used**: [previous final](https://quizlet.com/1116870092/previous-final-flash-cards/) · [CS 121 Quiz 4](https://quizlet.com/975588142/cs-121-quiz-4-flash-cards/) · [CS 121 Final (Quizzes 1–4)](https://quizlet.com/981247514/cs-121-final-flash-cards/) · [CS 121/INF 141 Final study](https://quizlet.com/738709628/cs-121-inf-141-final-study-flash-cards/) · [quiz 1-4](https://quizlet.com/860483485/quiz-1-4-flash-cards/) Takeaway: **last year's final was almost all multiple choice with a scenario** (a robots.txt file, a tiny incidence matrix, positional postings, a small web graph), and the calculations were embedded in the options.

### 11.1 Last year's final ("previous final", 59 questions)

**Search engines, the Web, users, SEO**

| Question (gist) | Answer | Why |
|---|---|---|
| Primary type of information this class focused on | **Textual information** from text documents | Not media, databases or logs |
| What distinguishes search engines from database engines? | Databases handle **well-structured, well-defined** data, search engines **vague, varied needs**; search engines care about **textual similarity** | Databases use formal queries, not ad-hoc ones; neither ignores context |
| Why are search engines crucial for the Web's scalability? | Without them there would be **less incentive to create content**, since it couldn't be found | Not "the business model" |
| Design challenges specific to web search | **All**: performance (response time, throughput), indexing speed, freshness, spam | Beyond classic IR |
| Which architecture steps are "preprocessing"? | **Text Acquisition, Index Creation** | Ranking, UI and Evaluation are the querying side |
| User-interaction phase includes… | **Spell checking / query suggestion, summaries with highlighted words, logging queries** | Index inversion and PDF conversion are offline |
| Web characteristics | **Significant duplication, high linkage (8+ links/page)** | Content changes fast and much is user-generated |
| Two main text-processing steps before indexing | **Tokenization (lexical analysis) and linguistic pre-processing** | — |
| Web users' queries | **Short (80% under 3 words), spelling mistakes** | Rarely long, precise or with operators |
| Precision vs recall for web search | **Precision is generally more important** | Users look at the first page only |
| Legitimate SEO | **Good incoming links from reputable sources, fresh well-organized content, fast server** | Fake sites and bot comments are spam |
| Cloaking is… | **Serving crawlers different content than human browsers** | Hidden repeated keywords = keyword stuffing; the 302 trick = doorway pages |

**Crawling**

| Question (gist) | Answer | Why |
|---|---|---|
| Mandatory URL parts in `scheme://domain:port/path?query#fragment` | **scheme and domain** | Port, path, query, fragment are optional |
| Name of the queue of URLs to crawl | **Frontier** | Seeds only start it |
| True about robots.txt | It tells crawlers **what not to crawl and where the sitemaps are** | Not security, not formally standardized, and a named bot's group **overrides** `*` |
| `CrawlerThread`: true without reservations | It **can get caught in traps**, and it **may miss content behind client-side scripting** | One page at a time is slow; it does no duplicate detection |
| First step after seeding the queue | **Get one URL from the queue** | Then check permission, fetch, store, extract |
| 1993 Guidelines for Bot Writers | **Test locally and expand gradually, make contact info available, ask whether you need a bot at all, "walk, don't run"** | Never "ignore robots.txt on academic sites" |
| Fair-use purposes | **Teaching, scholarship, criticism** | Not commercial resale or a competing product |
| Benefit of threads in a crawler | **Fetch hundreds of pages at once** (crawling is I/O-bound) | Politeness is a separate concern |
| Why distribute a crawler across machines | **Closer to the target sites (less latency), faster crawling** | Not to dodge robots.txt or save bandwidth |
| robots.txt with a `MyBot` group (`Disallow: /profiles/`, `Allow: /profiles/public/`, `Disallow: /logs/`) and `*` = `Disallow: /`: what can't MyBot fetch? | **`/profiles/userA/…` and `/logs/september.txt`** | MyBot follows **only** its own group: `/profiles/public/…` is re-allowed (longest match), and `/news/…` and `/index.html` are not blocked for it |

**Documents, duplicates, text processing**

| Question (gist) | Answer | Why |
|---|---|---|
| Encoding for Greek + hieroglyphs | **UTF-8** (variable length, covers virtually all scripts) | ASCII and ISO-8859-1 can't |
| A crawled PDF report: next step to keep headings for snippets | **A conversion tool that outputs tagged HTML/XML** | Plain ASCII loses the structure |
| "ça va" shows as "Ã§a va" | **Character-encoding mismatch** (UTF-8 bytes read as Latin-1) | — |
| Document store requirements | **Fast retrieval by URL, compression** | Not transactions, not one file per page |
| Fast exact-duplicate detection | **MD5 / SHA1 hash per document** | Fingerprints and Simhash are for near duplicates |
| What's in `<DOCHDR>` (TREC Web) | **Metadata**: URL, server, content type, dates | The page itself is after it |
| Two 64-bit simhashes differ in 6 bits, τ = 0.90 | **Yes**: 58/64 = 0.906 ≥ 0.90 | Similarity = fraction of equal bits |
| Main content block by the plateau method | **The area with the fewest tags relative to text** | — |
| Zipf: "computer" rank 50, "science" rank 100 | **"computer" ≈ 2× as frequent** | $r \cdot P_r \approx c$ |
| Tokenize "Dr. O'Malley's … 80's rock-n-roll … Q4" (alphanumeric runs, lower-case) | `dr o malley s … 80 s rock n roll … q4` | Every non-alphanumeric character splits ([§9.7](#97-the-a1-tokenizer-quiz-1-q16-quiz-2-q19)) |
| Why keep stopwords? | **Phrase queries** like *to be or not to be* | — |
| Porter on *running, runs, ran* | ***running*, *runs* → *run*; *ran* stays** | A stemmer strips suffixes; it doesn't know irregular forms |
| Finding *machine learning* as a concept | **Word n-grams, positional index** | Character n-grams don't |

**Indexing and query processing**

| Question (gist) | Answer | Why |
|---|---|---|
| Matrix T1 = 101, T2 = 011, T3 = 110, T4 = 001 (D1 D2 D3). (T1 AND T3) OR (T2 AND NOT T4)? | **D1, D2** | 101 AND 110 = 100; 011 AND NOT 001 = 011 AND 110 = 010; OR = 110 |
| Why not keep the incidence matrix in RAM? | **It is far too sparse: wasted memory** | — |
| Cost of precomputed scores in postings | **Less flexibility to change weighting, larger index** | — |
| Phrase *web search*: web Doc1 {3, 15, 25}, Doc2 {7, 45}, Doc3 {12}; search Doc1 {4, 26, 30}, Doc2 {10, 48}, Doc3 {13, 20} | **Doc1 and Doc3** | Need a *search* at position (web + 1): 3 → 4, 25 → 26, 12 → 13 |
| Multi-way merge of *galaxy* from P1–P3 | **Doc4, Doc7 (pos 3, 18), Doc22 (pos 9, 15), Doc30** | Sorted by docID, one entry per doc, positions merged |
| Biword vs positional | **Biwords can give false positives for longer phrases; positional indexes verify phrases of any length** | Positional indexes are larger, and they are the ones that handle proximity |
| "Index of the index" | **Jump (or narrow the search) to the term's offset on disk, then scan locally** | Fewer seeks |
| Each server searches its own fraction of the documents | **Document distribution** | Term distribution splits the lists instead |
| Conjunctive *ancient roman architecture*, df 500k / 150k / 50k: first list? | ***architecture*** (rarest) | — |
| *cloud* 100 vs 5 times | **Raw tf exaggerates; log tf compresses the gap; idf has no effect on a one-term query** | Not "exactly 20×" |
| df 10 vs 100,000 with $N = 10^6$: higher idf? | **x** (df 10): idf 5 vs 1 | — |
| Key limitation of Jaccard for *healthy dinner recipes* | **Ignores how often query terms occur** | — |
| Why log tf? | **Relevance doesn't grow proportionally with raw tf** | — |
| Euclidean distance, long vs short document with the same proportions | **It may show the long document as less similar** to the query | Length, not direction, dominates; use the angle |
| Net score $g(d) + \alpha \cdot \text{cosine}$: about $g(d)$ | **Query-independent; postings can be ordered by it; higher $g(d)$ pushes documents up** (among those the query retrieves) | Not computed at query time |
| Precomputed list of each term's top 50 docs by tf-idf | **Champion lists** | — |
| Why order postings by $g(d)$ under a time limit | **High-authority docs come first, so you can stop early** | — |
| Phrase, then AND, then vector space when too few results | **The query parser turns one query into a sequence of queries** | — |

**Link analysis and the vector space**

| Question (gist) | Answer | Why |
|---|---|---|
| HITS authority update | **Sum of the hub scores of pages pointing to it** | — |
| Random surfer on A with 3 out-links, $d = 0.85$: chance to go to B if not teleporting | **0.85 × 1/3** | (The question says "if not teleporting"; the options read it as the overall chance of following that link) |
| 2-D vectors, Q on $y = 2x$; D1 on $y = 0$, D2 on $x = 0$, D3 on $y = x$: rank by cosine | **D3, D2, D1** | Cosines with Q: 0.949, 0.894, 0.447 |
| $C(T_i)$ in PageRank | **Number of out-links of $T_i$** | — |
| A → B, C, D; B → A, C; C → none; D → B, C. PR(C) after 1 iteration ($d = 0.85$)? | **$0.15 + 0.85 \times (1/3 + 1/2 + 1/2) = 1.283$** | C's in-links: A (3 out-links), B (2), D (2), all starting at 1 |

### 11.2 Past Quiz 4 (ranking): the calculation questions

Quiz 4 in an earlier year asked these, and this year's Quiz 4 ([§10.4](#104-quiz-4-ranked-retrieval)) reused most of them.

**Turkey documents.** S1 *deep fry turkey is the bomb turkey*, S2 *I like slow slow roasted turkey*, S3 *turkey stuffing contains the turkey liver*; $N = 3$, $\log_{10}$.

| Question | Answer | Work |
|---|---|---|
| Jaccard(*turkey breast*, S2) | **1/6** | {turkey} / {turkey, breast, i, like, slow, roasted} |
| Jaccard(*turkey breast*, S3) | **1/6** | {turkey} / {turkey, breast, stuffing, contains, the, liver} |
| Jaccard(*turkey breast*, S1) (not asked) | **1/7** | union {turkey, breast, deep, fry, is, the, bomb} |
| df(*turkey*) / df(*slow*) | **3 / 1** | documents, not occurrences |
| idf(*turkey*) / idf(*slow*) | **log(3/3) = 0 / log(3/1) = 0.477** | — |
| tf-idf(*turkey*, S1) | **0** | $(1 + \log 2) \times 0$: a term in every document carries no weight |
| tf-idf(*the*, S3) | **log(3/2) = 0.176** | tf 1, df 2 |

**Cat documents.** S1 *fat cat loaf is the best loaf*, S2 *I like chonk chonk cute cat*, S3 *cat that is black is a burnt loaf*, query *kitty loaf*: Jaccard = **1/7, 0, 1/8**; df(*cat*) = 3, df(*loaf*) = 2; idf(*cat*) = 0, idf(*loaf*) = log(3/2) = 0.176; tf-idf(*loaf*, S1) = (1 + log 2) × log(3/2) = **0.229**; tf-idf(*that*, S3) = log 3 = **0.477**.

**Cosine.** Query [1, 1, 1, 1], D1 [0, 2, 1, 0], D2 [1, 0, 1, 1]: cos = 3 / (2 · √5) = **0.671** and 3 / (2 · √3) = **0.866** → ranking **D2, D1** (D1 has a bigger component, but in fewer directions).

**Other Quiz 4 items**

| Question | Answer |
|---|---|
| Proximity window $w$ for *Information Sciences* in "The School of Information and Computer Sciences is really competitive" | **w = 4** (positions 4 to 7: end − start + 1) |
| Order for *web AND ranked AND retrieval*, df web 154,383, ranked 623,146, retrieval 483,259 | **(web AND retrieval) first, then ranked** |
| Ranked retrieval = documents either match or not? | **False** (that's Boolean) |
| Which is true: TAAT or DAAT finishes $d_i$'s score before touching $d_{i+1}$? | **Only document-at-a-time** |
| Cosine measures proximity by… | **The angle between the vectors** |
| Points in the vector space are… | **The documents** (terms are the axes) |
| tf-idf decreases with occurrences / increases with rarity / idf matters for one-term queries | **False / True / False** |
| Why tiered indexes? | **More efficient scoring: score the important documents first** |

### 11.3 Variants of this year's quiz questions

Small changes the old quizzes made to questions you've seen in [§10](#10-the-quizzes-without-answer-choices):

| Variant | Answer | Why |
|---|---|---|
| Postings for ***to*** in S1–S3 (Quiz 3 Q8's sentences) | **S2, S3** | *To be or not to be* and *seems to do*; S1 has no *to* |
| Postings for ***Champions*** in "May the force be with you, Champions." / "Live long and prosper, Champion." / "Champions are not made in gyms…" | **S1, S3** | *Champion* ≠ *Champions* without stemming |
| *uci AND retrieval* with uci 0100, retrieval 0010 | **No documents match** | 0100 AND 0010 = 0000 |
| Three sorted vs **unsorted** lists: complexity | **O(n + m + q)** vs **O(n·m·q)** | Unsorted means comparing every combination |
| Reading 1 MB from memory is **2×** faster than from disk? | **False** (about 20–300×) | — |
| "If it's on the Web, a crawler has the right to get it" | **False** | Ethics and law ([Web Crawling §13](topic-crawling.en-US.md#13-ethics-and-the-law)) |
| A1 (tokenization) belongs to which architecture box? | **Text transformation** | — |
| Is `hello!!` a token? | **Maybe: it depends on your definition of a token** | — |
| What's bad about crawler traps? | **Hard to detect, keep the crawler busy for nothing, delay crawling other sites** | — |
| HTTP 4xx? / 404 vs 301 | **Client error** / 404: page gone, drop it; 301: moved permanently, update the URL | — |
| Ways to mark words in `<h1>` / `<strong>` / normal text | **Separate inverted lists per type, a field in the posting, extent lists, or separate indexes** | Putting HTML tags into the terms is not reasonable |
| Checksums guarantee different files get different sums? | **False** | Collisions exist (and a byte sum ignores order) |
| Near-duplicate discovery over a collection needs $O(N^2)$ comparisons? | **True** | Every pair; fingerprints/simhash make each comparison cheap |
| Count A1 tokens in "Can't i-corp APPle OvO Bear apple2 m33 bearS>.< m 33 apples bear ovo" | **15**; most frequent: ***bear*** and ***ovo*** (2 each; only *bear* was an option) | `can t i corp apple ovo bear apple2 m33 bears m 33 apples bear ovo` |
| Is "analysi … revea … featur … easili visibl" stemming or lemmatization? | **Stemming** | Non-words: suffixes chopped; lemmatization gives dictionary forms |
| "The **left** side of the architecture pertains to processes done well before any query" | **True** | Left = indexing (offline); Quiz 1 asked it about the **right** side: False |
| What characterizes most web queries? | **Short, special characters and tokens with a meaning (`5+3`, `"quiz 1"`), spelling mistakes** | Not precise terms, not logical operators |
| What's "inverted" in an inverted index? | **docs → terms becomes terms → docs** | Not the order of terms or documents |
| Desired characteristics of a large-scale crawler? | **Distributed, scalable, quality pages first, fully uses CPU and bandwidth** | Plus robust and polite; never "as fast as possible" |
| How many terms in the inverted index of the three *Champions* sentences? | **24** | *champion* ≠ *champions*; repeated words count once |
| Role of a positional index in Boolean retrieval? / True about positional indexes? | **Stores term positions so phrase queries are exact** / **much bigger postings, yet standardly used** | About 2–4× a docID-only index |
| A 2-gram (biword) index can decrease retrieval performance on a large corpus? | **True** | Every adjacent pair is a term: the index blows up |
| Tokenization is always done after removing HTML tags? | **False** | Tags carry weight, anchor text and links |
| True about Boolean retrieval? | **Effectiveness depends entirely on the user; complex queries are hard to write** | Unranked; simple queries don't work well |
| Distributed query processing? | **Director sends the query to index servers, each handles its part, director merges and answers** | Index servers never reply to the user |
| MapReduce components? / What does `seek()` do? | **Mapper → Shuffler → Reducer** / **moves the file position to an offset** | `seek()` is how an index of the index jumps to a term's postings |
| Vector space model: the axes are? | **The terms** (documents are the points) | Closer = smaller angle = larger cosine |

⚠️ A classmate's shared summary of this year's quizzes has three wrong answers: it marks *Document slope curve* as a near-duplicate method (Quiz 2 Q15: only **Fingerprint** and **Simhash**; the slope curve finds a page's main content), picks the two separate options in Quiz 3 Q10 (the answer is the combined **"Important Announcement Do not bypass the cache"**), and picks large temporary indexes on disk in Quiz 3 Q20 (the answer is **small temporary indexes in memory**, merged before memory is full). The graded quizzes confirm the answers in [§10.2](#102-quiz-2-web-crawling-duplicates-tokens) and [§10.3](#103-quiz-3-index-construction-and-boolean-retrieval).

### 11.4 Older sets: what still applies

Searching Quizlet by course code also turns up sets from earlier offerings taught from different slides. Use them with care:

- **Out of scope this year**: BSBI/SPIMI, dictionary and postings compression (front coding, variable-byte and gamma codes), Heaps' law. They are not in this year's decks.
- **Wrong answers exist**: one older "Quiz #2 CS 121" set marks Googlebot as *not* allowed to crawl `/foo` and `/bar` in the Quiz 1 Q12 file. That contradicts the slides and this year's graded answer ([§10.1](#101-quiz-1-intro-the-web-seo-ads-crawling-basics)): a named group **replaces** `*`.
- A set titled "CS 121 Final" (80 terms) is from another school's Java course; ignore it.

Still worth knowing from the older sets:

| Question | Answer | Why |
|---|---|---|
| 100 crawlers, 1 s per page, 100,000 valid pages: total time? | **1,000 s** | 100,000 / 100 pages per second |
| Same, but buggy crawlers sit idle 10 s per valid page | **≈ 10,000 s** (exactly 11,000) | (1 + 10) s × 1,000 pages per crawler |
| What is a user-agent? | **A string identifying the type of client** | Identify your bot honestly |
| Web admins ask you to honor robots.txt, but the bug is in your framework | **Fix the bug and restart** | It is your crawler either way |
| If your crawler discards every URL outside `ics.uci.edu`, will it never receive external URLs from the frontier? | **False** | Other crawlers share the frontier (distributed setting) |
| Privacy statement vs terms of use | **The privacy statement says which user data the site collects**; not every site has either | — |
| Server hardware: which is false? | **"Many small transfers are faster than one large one"** | Each small read pays a seek |

---

## 12. Important Definitions

One line each, as you'd write them. The topic notes' quick references have more.

| Term | Definition |
|---|---|
| Information retrieval | The field concerned with the structure, analysis, organization, storage, searching and retrieval of information |
| Relevance | How well a document satisfies the information need behind a query; on the web it also depends on the user and context |
| Retrieval model | A formal description of how queries and documents are matched and ranked (Boolean, vector space, …) |
| Corpus | The document collection |
| Crawler / spider | A program that downloads pages and follows their links to discover more pages |
| Frontier | The URLs seen but not yet crawled |
| Seed | The URLs the crawl starts from |
| robots.txt | A file at a site's root telling crawlers which paths they may not (or may) fetch; honor-based |
| Politeness | Limiting the request rate to any single host (delays, one request at a time per site) |
| Crawler trap | A chain of URLs that may never end |
| Freshness / Age | Fraction of the stored copies that are up to date / how long a copy has been out of date |
| Deep web | Content crawlers can't reach: behind logins, forms, scripts, or unlinked |
| URI / URL / URN | Identifies a resource / says where it is / names what it is |
| Near-duplicate | Documents whose similarity is above a threshold $\tau$ |
| Fingerprint | A set of hashes of selected n-grams of a document (e.g. hash mod p = 0) |
| Simhash | A fingerprint where similar documents get fingerprints that differ in few bits |
| Tokenization | Splitting text into tokens (words), usually with case folding |
| Stopwords | Very frequent function words (*the*, *of*) that carry little meaning |
| Stemming | Reducing word variants to a common stem (*fishing* → *fish*) |
| Zipf's law | A word's rank × probability ≈ constant ($\approx 0.1$ for English) |
| Term-document incidence matrix | Terms × documents, 1 if the term occurs in the document |
| Inverted index | A map from each term to its postings list (the documents containing it, sorted by docID) |
| Posting | One entry of a postings list; at least the docID |
| Document frequency (df) | The number of documents that contain a term |
| Collection frequency | The total number of occurrences of a term in the collection |
| Term frequency (tf) | The number of times a term occurs in a document |
| idf | $\log(N / \mathrm{df}_t)$: high for rare terms |
| tf-idf | tf weight × idf: grows with occurrences in the document and with rarity in the collection |
| Bag of words | A document as term counts, ignoring order |
| Cosine similarity | The cosine of the angle between two length-normalized vectors |
| Partial index | An inverted index of a batch of documents, written to disk to be merged later |
| MapReduce | Map → shuffle (group by key, `hash(key) mod R`) → reduce, across many machines |
| Document-at-a-time / term-at-a-time | Score one document across all lists / process one list at a time with accumulators |
| Champion list | For each term, the $r$ documents with the highest weight, precomputed |
| Hub / authority | A page that points to many good authorities / a page pointed to by many good hubs |
| PageRank | The long-term visit rate of a random surfer who sometimes teleports |
| Precision / recall | Fraction of retrieved that are relevant / fraction of relevant that are retrieved |
| F-measure | Harmonic mean of precision and recall |
| Average precision / MAP | Mean of P@K at each relevant document / mean of AP over queries |
| NDCG | Discounted cumulative gain divided by that of the ideal ranking |
| Pooling | Judging only the union of the top-k results of several systems |
| Classifier $\gamma$ | A function from a document representation to one of a fixed set of classes |
| Supervised learning | Learning $\gamma$ from a training set of labeled documents |
| Centroid | The average vector of a class's training documents |

---

## 13. Conceptual Questions

The "why" behind each calculation and system, with a model answer. Each is a slide point, not outside material.

| Question | Model answer |
|---|---|
| Why can't a search engine just be a database? | Search queries are vague and unstructured, documents are unstructured text, and results must be **ranked by relevance**, not matched exactly. |
| Why does the classic IR model break on the web? | The web is not centralized, not static, it is **adversarial** (spam), and the **user** matters (context, intent). |
| Why must crawlers be polite, and how? | One impolite crawler can overload a site; limit requests per host (delays, one site per thread), honor robots.txt, identify your bot. |
| Why is crawling slow, and the fix? | It is I/O-bound (network, DNS): use many threads or distributed crawlers, cache DNS, but stay polite per host. |
| How do you detect duplicates? | Exact: checksums/CRCs. Near: n-gram fingerprints (Jaccard ≥ τ) or simhash (fraction of equal bits ≥ τ). |
| Why an inverted index instead of a term-document matrix? | The matrix is huge and almost all zeros; the inverted index stores **only the 1s**, and its postings can be merged in $O(x + y)$. |
| Why integer docIDs instead of URLs? | Much smaller postings and fast comparisons; keep a separate docID → URL table. |
| What if the index doesn't fit in memory? | Build partial indexes per batch, write them sorted, and merge them; at query time read only the needed lists via an index of byte offsets (`seek`). |
| Why process AND terms from rarest to most frequent? | The intermediate result can never be larger than the shortest list, so work stays small. |
| Why log tf? | Relevance does not grow linearly: 10 occurrences are more relevant than 1 but not 10 times more. |
| Why idf, and why df rather than collection frequency? | Rare terms are more informative; df tells how many **documents** a term spreads over (*insurance* vs *try*). idf doesn't matter for one-term queries. |
| Why cosine instead of Euclidean distance? | Euclidean distance is large for documents of different lengths even with the same content proportions; the angle ignores length. |
| Why do engines use inexact top-K? | Cosine is itself only a proxy for user relevance, so a slightly different top K costs little and saves a lot of work (champion lists, tiers, index elimination). |
| HITS vs PageRank? | HITS: per query, on a base set, two scores (hub and authority), vulnerable to topic drift and mutually reinforcing affiliates. PageRank: once for the whole web, one query-independent score, combined with other signals at query time. |
| Why does PageRank need teleporting? | Dead ends (and closed loops) trap the random walk, so there is no long-term visit rate; teleporting guarantees one. |
| Why the harmonic mean in F? | It is dominated by the smaller value, so a system can't score well by maximizing only precision or only recall. |
| When is recall the wrong measure? | When the user wants just one answer (navigational search, question answering) or only looks at the top results: use P@K or MRR. |
| What does MAP assume? | That users want **many** relevant documents per query; it also needs many relevance judgments. |
| Why NDCG? | Relevance is graded and lower ranks are seen less; normalizing by the ideal DCG makes queries comparable. |
| Why pooling? | Judging every document for every query is impossible; judge the union of the top results of several systems. |
| Why are clicks noisy evidence? | Position bias (top results get clicked anyway); use preferences such as Skip Above / Skip Next and click deviation. |
| Why feature selection in text classification? | Too many features (curse of dimensionality), training time, model size and speed, and overfitting to noisy features. |
| What does vector-space classification assume? | Each class forms a contiguous region, and different classes' regions don't overlap much. |

---

## 14. Formula Card and Top 5 Things to Remember

The cheat-sheet core: every formula the calculation list needs, in one place.

| Measure | Formula | Remember |
|---|---|---|
| Jaccard | $\lvert A \cap B\rvert / \lvert A \cup B\rvert$ | sets; ignores tf and rarity |
| log tf | $1 + \log_{10}\mathrm{tf}$ (0 if tf = 0) | 1 → 1, 10 → 2, 1000 → 4 |
| idf | $\log_{10}(N/\mathrm{df})$ | df = number of documents |
| tf-idf score | $\sum_{t \in q \cap d}(1 + \log\mathrm{tf}_{t,d}) \cdot \log(N/\mathrm{df}_t)$ | only shared terms |
| cosine | $\sum_i \hat q_i \hat d_i$ after dividing each vector by $\sqrt{\sum w^2}$ | lnc.ltc: no idf on the doc |
| HITS | $h(x) = \sum_{x \to y} a(y)$, $a(x) = \sum_{y \to x} h(y)$, then scale | start at 1; ~5 iterations |
| PageRank | $PR(A) = (1-d) + d\sum PR(T_i)/C(T_i)$ | $d = 0.85$; $C$ = voter's out-links; sum = $N$ |
| Precision / Recall | $\lvert A \cap B\rvert / \lvert B\rvert$ / $\lvert A \cap B\rvert / \lvert A\rvert$ | $A$ relevant, $B$ retrieved |
| Fallout | $\lvert \overline{A} \cap B\rvert / \lvert \overline{A}\rvert$ | FN rate = 1 − recall |
| F | $2RP/(R+P)$; $F_\beta = (\beta^2+1)RP/(R+\beta^2 P)$ | $\beta > 1$ favors recall |
| P@K | relevant in top K / K | ignores order inside K |
| AP | mean of P@K at each relevant doc, ÷ total relevant $R$ | missing relevant → 0 |
| MAP | mean of AP over queries | each query counts equally |
| Interpolated P | $P(R) = \max\{P' : R' \ge R\}$ | step function |
| MRR | mean of 1 / rank of first relevant | |
| DCG | $rel_1 + \sum_{i \ge 2} rel_i / \log_2 i$ | NDCG = DCG / ideal DCG $\le 1$ |
| Centroid | $\vec\mu(c) = \frac{1}{\lvert D_c\rvert}\sum_{d \in D_c}\vec v(d)$ | nearest centroid wins |

**Top 5 things to remember**

1. The final is **Wed Dec 9, 10:30–12:30, on paper**, with **one hand-written page** (name, UCI ID, email at the top left; it stays with the TA).
2. Every calculation on the list has a **slide example**: P/R/AP/MAP (L26 p10–17), DCG/NDCG (L26 p37–39), PageRank A-B-C (L24 p53–56), lnc.ltc (L21 p47–53), idf table (L20 p54). Redo each by hand once; HITS and the centroid classifier have no slide numbers, so drill §4.1 and §8.1.
3. Denominators decide the evaluation questions: recall ÷ relevant, precision ÷ retrieved, AP ÷ **total** relevant, MAP ÷ number of queries; PageRank ÷ the **voter's** out-degree.
4. The crawler loop (`run()`) has come up three times: know what each line does and what breaks without #14 (never ends) and #15 (impolite).
5. Last year's final was **scenario multiple choice** ([§11](#11-past-finals-and-quiz-4-from-quizlet)): a robots.txt file, a tiny matrix, positional postings, a small graph. Go through it once timed, and for every quiz question practice **saying why** — the reason column of §10–11 is what a written answer needs.
