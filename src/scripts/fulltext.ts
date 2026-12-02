// Full-text search of the notes (Pagefind bundles built by integrations/pagefind.ts), used by
// the course search page (pages/notes/[course]/search/index.astro).

export interface PfSub { url: string; title: string; excerpt: string; plain_excerpt: string; locations: number[] }
export interface PfData { url: string; excerpt: string; plain_excerpt: string; meta: Record<string, string>; sub_results: PfSub[] }
export interface PfResult { id: string; score: number; data(): Promise<PfData> }
interface Pf {
  options(o: object): Promise<void>;
  init(lang: string): Promise<void>;
  mergeIndex(path: string, o: object): Promise<void>;
  search(q: string | null, o: object): Promise<{ results: PfResult[]; unfilteredResultCount: number } | null>;
}

let loading: Promise<Pf> | null = null;
let merged: Promise<void> | null = null;

/** Pagefind with the en-US bundle as the primary (its query handling also finds Chinese, while
 * the zh-CN one as primary misses English); `withZh` merges the zh-CN bundle in (once). */
export async function pagefind(base: string, withZh: boolean): Promise<Pf> {
  loading ??= import(/* @vite-ignore */ `${base}en-US/pagefind.js`).then(async (pf: Pf) => {
    await pf.options({ bundlePath: `${base}en-US/` });
    // Pinned: otherwise pagefind takes it from <html lang>, which the language switch changes.
    await pf.init("en-us");
    return pf;
  });
  loading.catch(() => { loading = null; merged = null; });
  const pf = await loading;
  if (withZh) {
    merged ??= pf.mergeIndex(`${base}zh-CN/`, { language: "zh-cn" });
    merged.catch(() => { merged = null; });
    await merged;
  }
  return pf;
}

const norm = (x: string) => x.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
const unesc = (x: string) => x.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
const CJK = /[㐀-鿿]/;

/** Whether an excerpt really shows the query. Pagefind matches loosely: "BM25" finds "I.B.M.",
 * and Chinese is split into words, so "停用词" also finds a section with only "词". A term counts
 * when Chinese text has it as typed, or a highlighted word starts like it (so stemmed forms such
 * as "crawl" for "crawling" still count). With several terms, one is enough (an excerpt is a
 * short window and may show only some of them). */
export function excerptMatches(q: string, x: { excerpt: string; plain_excerpt: string }): boolean {
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  const plain = x.plain_excerpt.toLowerCase();
  const marked = [...x.excerpt.matchAll(/<mark>(.*?)<\/mark>/g)].map((m) => norm(unesc(m[1]!)));
  return terms[terms.length > 1 ? "some" : "every"]((t) => {
    if (CJK.test(t)) return plain.includes(t);
    const w = norm(t);
    if (!w) return true;
    const need = Math.min(w.length, 4);
    return marked.some((m) => { let k = 0; while (k < m.length && k < w.length && m[k] === w[k]) k++; return k >= need; });
  });
}

/** Every term appears in the excerpt as typed. */
export function excerptHasAll(q: string, x: { plain_excerpt: string }): boolean {
  const plain = x.plain_excerpt.toLowerCase();
  return q.toLowerCase().split(/\s+/).filter(Boolean).every((t) => plain.includes(t));
}

/** The heading id of a result URL (#fragment, decoded when possible). */
export function anchorId(u: string): string {
  const raw = u.split("#")[1] ?? "";
  try { return decodeURIComponent(raw); } catch { return raw; }
}
