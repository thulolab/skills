import { readFileSync, statSync } from "node:fs";
import { sitePath, type SiteCtx } from "./context.ts";
import { type Hit, type SiteRule } from "./rules-site.ts";

const pdfInfo = new Map<string, Promise<{ title: string; author: string; pages: number; lang: boolean }>>();
let pdfLib: Promise<typeof import("pdf-lib")> | null = null;
const readPdf = (f: string) => {
  if (!pdfInfo.has(f)) {
    pdfLib ??= import("pdf-lib");
    pdfInfo.set(f, pdfLib.then(({ PDFDocument, PDFName }) => PDFDocument.load(readFileSync(f), { updateMetadata: false }).then((d) => ({
      title: d.getTitle() ?? "", author: d.getAuthor() ?? "", pages: d.getPageCount(), lang: !!d.catalog.get(PDFName.of("Lang")),
    }))));
  }
  return pdfInfo.get(f)!;
};

const pdfEach = (c: SiteCtx, kind: "files" | "metadata" | "lang"): Promise<Hit[]> => (async () => {
  const out: Hit[] = [];
  const linked = new Set<string>();
  if (kind === "files") for (const d of c.docs.values()) for (const a of d.all("a")) { const p = sitePath(a.attrs.get("href") ?? ""); if (p?.endsWith(".pdf")) linked.add(p); }
  for (const f of c.pdfs) {
    const url = f.slice(c.root.length);
    if (kind === "files") {
      const name = url.split("/").pop()!;
      if (/[A-Z\s_]|[^\x00-\x7f]/.test(name)) out.push([url, "file name has capitals, spaces, underscores or non-ASCII letters."]);
      const size = statSync(f).size;
      if (size > 5_000_000) out.push([url, `${(size / 1e6).toFixed(1)} MB, the ceiling is 5 MB.`]);
      if (!linked.has(url)) out.push([url, "no page links to this PDF (it is only in the sitemap)."]);
      continue;
    }
    try {
      const doc = await readPdf(f);
      if (kind === "metadata") {
        if ([...doc.title].length < 10) out.push([url, `PDF title "${doc.title}" is under 10 characters; Google shows it as the result title.`]);
        if (!doc.author) out.push([url, "PDF has no author."]);
        if (doc.pages < 1) out.push([url, "PDF has no pages."]);
      } else if (!doc.lang) out.push([url, "PDF has no /Lang entry (the reading language for screen readers)."]);
    } catch (e) { out.push([url, "PDF does not open: " + (e as Error).message]); }
  }
  return out;
})();

export const PDF_RULES: SiteRule[] = [
  { id: "pdf.files", severity: "error", summary: "PDF names are lowercase words, under 5 MB, and linked from a page", run: (c) => pdfEach(c, "files") },
  { id: "pdf.metadata", severity: "error", summary: "every PDF has a title of 10+ characters, an author and pages", run: (c) => pdfEach(c, "metadata") },
  { id: "pdf.lang", severity: "error", summary: "every PDF declares its language", run: (c) => pdfEach(c, "lang") },
];
