import { type Doc, type El } from "./doc.ts";
import { FALLBACK, allowsInline, allowsUrl, policyOf, sourcesFor } from "./policy.ts";
import { show } from "./rules-page-helpers.ts";
import { type PageRule } from "./rules-page.ts";

const CODE = /^(|module|importmap|(text|application)\/(java|ecma)script)$/i;

const inlineBlocks = (d: Doc, tag: "script" | "style"): { attrs: string; text: string }[] =>
  [...d.html.replace(/<!--[\s\S]*?-->/g, "").matchAll(new RegExp(`<${tag}\\b([^>]*)>([\\s\\S]*?)</${tag}>`, "gi"))].map((m) => ({ attrs: m[1], text: m[2] })).filter((b) => b.text.trim());

function loads(e: El): [kind: string, address: string] | null {
  const src = e.attrs.get("src");
  if (e.name === "img" && src) return ["img", src];
  if (e.name === "iframe" && src) return ["frame", src];
  if (["video", "audio", "track"].includes(e.name) && src) return ["media", src];
  if (e.name === "source" && src && !e.path.includes("picture")) return ["media", src];
  if (e.name !== "link") return null;
  const rel = (e.attrs.get("rel") ?? "").split(/\s+/), href = e.attrs.get("href") ?? "";
  if (rel.includes("stylesheet")) return ["style", href];
  return rel.includes("preload") && e.attrs.get("as") === "font" ? ["font", href] : null;
}

export const POLICY_RULES: PageRule[] = [
  {
    id: "security.policy", severity: "error", summary: "the Content-Security-Policy lets the page's own code, styles, pictures and frames load",
    run(d, c) {
      const policy = policyOf(c.headersText);
      if (!policy.size) return [];
      const out: string[] = [];
      const script = sourcesFor(policy, "script"), style = sourcesFor(policy, "style");
      for (const b of inlineBlocks(d, "script")) {
        const type = /\btype=["']?([^"'\s>]*)/i.exec(b.attrs)?.[1] ?? "";
        if (/\bsrc=/i.test(b.attrs) || !CODE.test(type)) continue;
        if (!allowsInline(script, b.text, /\bnonce=/i.test(b.attrs))) out.push(`an inline script never runs: the policy blocks "${b.text.trim().slice(0, 40)}". Move it to a file, or allow its hash in public/_headers.`);
      }
      for (const b of inlineBlocks(d, "style")) if (!allowsInline(style, b.text, /\bnonce=/i.test(b.attrs))) out.push(`an inline style sheet is ignored: the policy blocks "${b.text.trim().slice(0, 40)}". Move it to a file.`);
      const handler = allowsInline(sourcesFor(policy, "handler"), null, false), attribute = allowsInline(sourcesFor(policy, "attribute"), null, false);
      for (const e of d.els) {
        if (!handler) for (const name of e.attrs.keys()) if (/^on[a-z]+$/.test(name)) out.push(`${name} on <${e.name}> never runs: the policy blocks inline handlers. Listen for the event in a script file.`);
        if (!attribute && e.attrs.has("style")) out.push(`style on <${e.name}> is ignored: the policy blocks inline styles. Use a class.`);
        const load = loads(e);
        if (load && !allowsUrl(sourcesFor(policy, load[0]), load[1])) out.push(`${show(e)} never loads: the policy in public/_headers does not allow its address for ${FALLBACK[load[0]].at(-2)}.`);
      }
      return [...new Set(out)];
    },
  },
];
