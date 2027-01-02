import { createHash } from "node:crypto";

export function textDigest(raw: string): string {
  const clean = raw.replace(/\r\n?/g, "\n"), [, front = "", body = clean] = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(clean) ?? [];
  const heads = ["title", "seo_title", "description"].map((name) => new RegExp("^" + name + ': *"?(.*?)"?$', "m").exec(front)?.[1] ?? "");
  return createHash("sha256").update(heads.join("\n") + "\n" + body.trim()).digest("hex").slice(0, 16);
}
