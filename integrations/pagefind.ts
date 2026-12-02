// Full-text search index of the note pages, written to pagefind/<lang>/ after every build
// (so CI regenerates it on each push). Only the element marked data-pagefind-body in
// NoteReader.astro is indexed; each language is a separate bundle (Chinese gets word
// segmentation, English stemming). Used by the course search page (notes/<course>/search/).
import type { AstroIntegration } from "astro";
import { readdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import * as pagefind from "pagefind";
import { LANGS } from "../src/lib/i18n";

export default function pagefindIndex(): AstroIntegration {
  return {
    name: "pagefind-index",
    hooks: {
      "astro:build:done": async ({ dir, logger }) => {
        const site = fileURLToPath(dir);
        const fail = (what: string, errors: string[]) => {
          throw new Error(`pagefind ${what} failed:\n${errors.join("\n")}`);
        };
        try {
          // One bundle per language (pagefind/en-US/, pagefind/zh-CN/): the search page loads en-US as the
          // primary and merges zh-CN in (pagefind won't merge a bundle into itself).
          for (const lang of LANGS) {
            const { errors: e0, index } = await pagefind.createIndex({
              // KaTeX renders each formula twice (MathML + HTML): index the MathML copy, without its TeX source.
              // viz demos and Mermaid diagrams are config/source text, not prose; buttons are UI.
              excludeSelectors: [".katex-html", ".katex-mathml annotation", "pre[data-viz]", 'pre[data-language="mermaid"]', "button"],
              forceLanguage: lang.toLowerCase(),
            });
            if (!index) fail("createIndex", e0);
            const added = await index!.addDirectory({ path: site, glob: `notes/*/*/${lang}/index.html` });
            if (added.errors.length) fail(`indexing ${lang}`, added.errors);
            if (!added.page_count) fail(`indexing ${lang}`, ["no note pages found"]);
            const out = fileURLToPath(new URL(`pagefind/${lang}/`, dir));
            const written = await index!.writeFiles({ outputPath: out });
            if (written.errors.length) fail(`writing ${lang}`, written.errors);
            // The prebuilt search UIs aren't used (the search page renders its own results).
            for (const f of await readdir(out)) if (/-ui\.|highlight/.test(f)) await rm(join(out, f));
            logger.info(`pagefind/${lang}/ (${added.page_count} note pages)`);
          }
        } finally {
          await pagefind.close();
        }
      },
    },
  };
}
