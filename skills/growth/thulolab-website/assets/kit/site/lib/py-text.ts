import meta from "./../data/py-text-meta.json" with { type: "json" };
import named1 from "./../data/py-text-named-1.json" with { type: "json" };
import named2 from "./../data/py-text-named-2.json" with { type: "json" };
import named3 from "./../data/py-text-named-3.json" with { type: "json" };

export const PY_SPACE = "\\t\\n\\v\\f\\r\\x1c-\\x1f \\x85\\xa0\\u{1680}\\u{2000}-\\u{200a}\\u{2028}\\u{2029}\\u{202f}\\u{205f}\\u{3000}";
const SPACE_RUN = new RegExp("[" + PY_SPACE + "]+", "gu");
const SPACE_EDGES = new RegExp("^[" + PY_SPACE + "]+|[" + PY_SPACE + "]+$", "gu");

export function pyWords(text: string): string[] {
  return text.split(SPACE_RUN).filter((word) => word !== "");
}

export function squash(text: string): string {
  return pyWords(text).join(" ");
}

export function pyStrip(text: string): string {
  return text.replace(SPACE_EDGES, "");
}

export function pySplitlines(text: string): string[] {
  if (text === "") return [];
  const lines = text.split(/\r\n|[\n\r\v\f\x1c-\x1e\x85\u{2028}\u{2029}]/u);
  if (lines[lines.length - 1] === "") lines.pop();
  return lines;
}

export function pmod(a: number, b: number): number {
  return ((a % b) + b) % b;
}

export function pyRound(x: number): number {
  const down = Math.floor(x);
  const diff = x - down;
  if (diff < 0.5) return down;
  if (diff > 0.5) return down + 1;
  return down % 2 === 0 ? down : down + 1;
}

export function fixed1(x: number): string {
  const quarters = x * 4;
  if (Number.isInteger(quarters) && quarters % 2 !== 0) {
    const tenths = Math.floor(x * 10);
    return ((tenths % 2 === 0 ? tenths : tenths + 1) / 10).toFixed(1);
  }
  return x.toFixed(1);
}

export function pyRepr(text: string): string {
  const quote = text.includes("'") && !text.includes('"') ? '"' : "'";
  let out = "";
  for (const ch of text) {
    if (ch === "\\") out += "\\\\";
    else if (ch === quote) out += "\\" + ch;
    else if (ch === "\n") out += "\\n";
    else if (ch === "\r") out += "\\r";
    else if (ch === "\t") out += "\\t";
    else out += ch;
  }
  return quote + out + quote;
}

export function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;");
}

const named: Record<string, string> = { ...named1, ...named2, ...named3 } as Record<string, string>;
const invalidCharrefs = meta.invalid_charrefs as Record<string, string>;
const invalidCodepoints = new Set<number>(meta.invalid_codepoints);

function replaceCharref(_match: string, body: string): string {
  if (body[0] === "#") {
    const hex = body[1] === "x" || body[1] === "X";
    const num = hex ? parseInt(body.slice(2).replace(/;+$/, ""), 16) : parseInt(body.slice(1).replace(/;+$/, ""), 10);
    if (Object.hasOwn(invalidCharrefs, String(num))) return invalidCharrefs[String(num)];
    if ((num >= 0xd800 && num <= 0xdfff) || num > 0x10ffff) return "\u{fffd}";
    if (invalidCodepoints.has(num)) return "";
    return String.fromCodePoint(num);
  }
  if (Object.hasOwn(named, body)) return named[body];

  for (let x = body.length - 1; x > 1; x--) {
    if (Object.hasOwn(named, body.slice(0, x))) return named[body.slice(0, x)] + body.slice(x);
  }
  return "&" + body;
}

export function unescapeHtml(text: string): string {
  if (!text.includes("&")) return text;
  return text.replace(/&(#[0-9]+;?|#[xX][0-9a-fA-F]+;?|[^\t\n\f <&#;]{1,32};?)/g, replaceCharref);
}

export function escapeRegExp(text: string): string {
  return text.replace(/[$.*+?^|(){}[\]\\]/g, "\\$&");
}
