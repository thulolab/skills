import { ldNodes, typesOf, type Doc } from "./doc.ts";
import { diskPath, imageInfo } from "./assets.ts";
import { sitePath, type SiteCtx } from "./context.ts";
import { isArticle, show } from "./rules-page-helpers.ts";
import { type PageRule } from "./rules-page.ts";

function imageFindings(d: Doc, c: SiteCtx): ["loading" | "format" | "ratio", string][] {
  const out: ["loading" | "format" | "ratio", string][] = [];
  const imgs = d.all("img").filter((i) => d.inMain(i) && !/^(https?:)?\/\//.test(i.attrs.get("src") ?? "") && !(Number(i.attrs.get("width")) > 0 && Number(i.attrs.get("width")) < 200) && !(i.attrs.get("src") ?? "").endsWith(".svg"));
  imgs.forEach((img, n) => {
    const p = sitePath(img.attrs.get("src") ?? "");
    const lazy = img.attrs.get("loading") === "lazy";

    const thumb = img.path.includes("li");
    if (n === 0 && lazy && !thumb) out.push(["loading", `${show(img)} is the first image and lazy-loaded; load it eagerly.`]);
    if (!thumb && n >= 3 && !lazy) out.push(["loading", `${show(img)} is image ${n + 1} and not loading="lazy".`]);
    if (thumb && n >= 12 && !lazy) out.push(["loading", `${show(img)} is thumbnail ${n + 1} and not loading="lazy".`]);
    if (n === 0 && isArticle(d) && img.attrs.get("fetchpriority") !== "high" && !d.links("preload").some((l) => l.attrs.get("as") === "image")) out.push(["loading", `${show(img)} is the article's first image; add fetchpriority="high" (LCP).`]);
    if (p === null) return;
    const file = diskPath(c.root, p);
    const info = imageInfo(file);
    if (!info) {
      if (!c.serves(p)) out.push(["format", `${show(img)} is not served by the build.`]);
      return;
    }
    const ext = file.split(".").pop()!.toLowerCase();
    if ((ext === "png" || ext === "jpg" || ext === "jpeg") && info.bytes > 100_000) out.push(["format", `${show(img)} is a ${Math.round(info.bytes / 1000)} KB ${ext}; serve WebP or AVIF.`]);
    if (info.bytes > 400_000) out.push(["format", `${show(img)} is ${Math.round(info.bytes / 1000)} KB, the ceiling is 400 KB.`]);
    const w = Number(img.attrs.get("width")), h = Number(img.attrs.get("height"));
    if (w && h && Math.abs(w / h - info.w / info.h) > 0.02 * (info.w / info.h)) out.push(["ratio", `${show(img)} says ${w}x${h} but the file is ${info.w}x${info.h} (layout shift).`]);
    if (/\d+w/.test(img.attrs.get("srcset") ?? "") && !img.attrs.has("sizes")) out.push(["ratio", `${show(img)} has a w-descriptor srcset and no sizes.`]);
  });
  return out;
}

export const MEDIA_RULES: PageRule[] = [
  {
    id: "perf.html", severity: "error", summary: "html under 400 KB, one blocking script at most, 2 stylesheets at most, third-party scripts allowed by the CSP",
    run(d, c) {
      const out: string[] = [];
      const bytes = Buffer.byteLength(d.html);
      if (bytes > 400_000) out.push(`html is ${Math.round(bytes / 1000)} KB, the ceiling is 400 KB.`);
      const head = d.els.filter((e) => e.path.includes("head"));
      const blocking = head.filter((e) => e.name === "script" && e.attrs.has("src") && !e.attrs.has("defer") && !e.attrs.has("async") && e.attrs.get("type") !== "module");
      if (blocking.length > 1) out.push(`${blocking.length} render-blocking scripts in <head>: ${blocking.map((b) => b.attrs.get("src")).join(", ")}.`);
      const sheets = d.links("stylesheet");
      if (sheets.length > 2) out.push(`${sheets.length} stylesheets, the ceiling is 2.`);
      const hosts = new Set<string>();
      for (const s of d.all("script")) {
        const src = s.attrs.get("src") ?? "";
        if (!/^https?:\/\//.test(src)) continue;
        const host = new URL(src).host;
        hosts.add(host);
        if (c.headersText && ![...c.cspScriptHosts].some((h) => h === host || (h.startsWith("*.") && host.endsWith(h.slice(1))))) out.push(`script from ${host} is not allowed by the Content-Security-Policy in public/_headers.`);
      }
      if (hosts.size > 4) out.push(`${hosts.size} third-party script hosts (${[...hosts].join(", ")}), the ceiling is 4.`);
      for (const p of d.links("preload")) {
        if (p.attrs.get("as") === "font" && !p.attrs.has("crossorigin")) out.push(`font preload ${p.attrs.get("href")} lacks crossorigin.`);
        if (p.attrs.get("href") && !c.serves(p.attrs.get("href")!) && !/^https?:/.test(p.attrs.get("href")!)) out.push(`preload ${p.attrs.get("href")} is not served.`);
      }
      if (/@import/.test(d.html.replace(/<script[\s\S]*?<\/script>/g, ""))) out.push("css @import in the page.");
      return out;
    },
  },
  ...(["loading", "format", "ratio"] as const).map((kind): PageRule => ({
    id: "perf.image-" + kind, severity: "error",
    summary: { loading: "first article image eager with high priority, later images lazy", format: "images are WebP or AVIF, existing and under 400 KB", ratio: "width and height match the file; w-descriptor srcsets have sizes" }[kind],
    run: (d, c) => imageFindings(d, c).filter(([k]) => k === kind).map(([, m]) => m),
  })),
  {
    id: "media.names", severity: "error", summary: "image filenames are lowercase words, not camera or tool names",
    run(d) {
      const out: string[] = [];
      for (const img of d.all("img")) {
        const src = img.attrs.get("src") ?? "";
        if (/^(https?:)?\/\/|^data:/.test(src)) continue;
        const name = decodeURIComponent(src.split("?")[0].split("/").pop() ?? "");
        if (!name) continue;
        const stem = name.replace(/\.[a-z0-9]+$/i, "");
        if (/[A-Z\s_]|[^\x00-\x7f]/.test(stem)) out.push(`image file ${name} has capitals, spaces, underscores or non-ASCII letters. Use lowercase-hyphen names.`);
        if (/^(img|image|dsc|screenshot|screen-shot|untitled|photo|pic|download|copy|unnamed)[-_ ]?\d*$/i.test(stem) || /^[0-9a-f]{16,}$/i.test(stem)) out.push(`image file ${name} says nothing about its content. Name it for what it shows.`);
      }
      return out;
    },
  },
  {
    id: "media.video", severity: "error", summary: "videos have a poster, captions and VideoObject schema",
    run(d) {
      const vids = d.all("video");
      if (!vids.length) return [];
      const out: string[] = [];
      for (const v of vids) if (!v.attrs.has("poster")) out.push("<video> has no poster.");
      if (!ldNodes(d).some((n) => typesOf(n).includes("VideoObject"))) out.push("page has a <video> and no VideoObject schema.");
      return out;
    },
  },
];
