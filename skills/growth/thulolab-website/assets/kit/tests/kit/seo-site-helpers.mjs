import { repo } from "./seo-helpers.mjs";

export const ctx = { root: "/nonexistent", web: repo, serves: () => true, docs: new Map(), pages: new Map(), indexable: new Set(), headersText: "", cspScriptHosts: new Set(), pdfs: [] };

export const page = (title, extra = "", h1 = title) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title><meta name="description" content="About ${title}"><link rel="canonical" href="https://example.test/x/">${extra}</head><body><main><h1>${h1}</h1></main></body></html>`;
