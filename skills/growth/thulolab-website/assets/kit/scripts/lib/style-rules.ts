import { CONFIG } from "../../site/lib/site-config.ts";

const MARKERS = /^(?:group|peer)(?:\/[\w-]+)?$|^search-term$/;
const TOP_LEVEL = /^@(?:import|source|plugin|custom-variant)\b[^;{]*;/;
const IMPORT_OK = /^@import\s+(["'])tailwindcss\1(?:\s+source\([^)]*\))?\s*;$/;

const stripComments = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, "");

function blockEnd(css: string, open: number): number {
  let depth = 0;
  for (let i = open; i < css.length; i++) {
    if (css[i] === "{") depth++;
    else if (css[i] === "}" && --depth === 0) return i + 1;
  }
  return css.length;
}

export function stylesheetErrors(path: string, source: string): string[] {
  const errors: string[] = [];
  const css = stripComments(source);
  let themes = 0;
  let i = 0;
  while (i < css.length) {
    while (i < css.length && /\s/.test(css[i])) i++;
    if (i >= css.length) break;
    const rest = css.slice(i);
    const statement = TOP_LEVEL.exec(rest);
    if (statement) {
      if (statement[0].startsWith("@import") && !IMPORT_OK.test(statement[0])) errors.push(path + ': "' + statement[0].slice(0, 60) + '" imports something other than Tailwind. Fix: keep only @import "tailwindcss" (optionally with source(...)) and style with Tailwind utilities in the markup.');
      const named = /^@(plugin|custom-variant)\s+["']?([^\s"';(]+)/.exec(statement[0]);
      if (named && !(named[1] === "plugin" ? CONFIG.style.plugins : CONFIG.style.variants).includes(named[2])) errors.push(path + ': "' + statement[0].slice(0, 60) + '" is not in style.' + (named[1] === "plugin" ? "plugins" : "variants") + " of site.config.json.");
      i += statement[0].length;
      continue;
    }
    const open = css.indexOf("{", i);
    const head = (open < 0 ? rest : css.slice(i, open)).trim();
    const end = open < 0 ? css.length : blockEnd(css, open);
    const variant = /^@custom-variant\s+([\w-]+)$/.exec(head);
    if (head === "@font-face" || (variant && CONFIG.style.variants.includes(variant[1]))) { }
    else if (/^@theme(?:\s+(?:inline|static|reference))*$/.test(head)) {
      if (++themes === 2) errors.push(path + ": a second @theme block. Fix: keep every design token in the one @theme block.");
      errors.push(...themeErrors(path, css.slice(open + 1, end - 1)));
    }
    else errors.push(path + ': "' + head.slice(0, 60) + '" is custom CSS. Style with Tailwind utilities in the markup; global.css keeps only @import, @source, @font-face and the one @theme block.');
    i = end;
  }
  return errors;
}

function themeErrors(path: string, body: string): string[] {
  const errors: string[] = [];
  const animations = new Set([...body.matchAll(/--animate-[\w-]+\s*:\s*([\w-]+)/g)].map((m) => m[1]));
  let i = 0;
  while (i < body.length) {
    while (i < body.length && /\s/.test(body[i])) i++;
    if (i >= body.length) break;
    const rest = body.slice(i);
    const prop = /^--[\w-]+\s*:[^;{}]*;?/.exec(rest);
    if (prop) { i += prop[0].length; continue; }
    const open = body.indexOf("{", i);
    const head = (open < 0 ? rest : body.slice(i, open)).trim();
    const end = open < 0 ? body.length : blockEnd(body, open);
    const frames = /^@keyframes\s+([\w-]+)$/.exec(head);
    if (!frames) errors.push(path + ': "' + head.slice(0, 60) + '" inside @theme is not a design token.');
    else if (!animations.has(frames[1])) errors.push(path + ": @keyframes " + frames[1] + " has no --animate-* token using it.");
    i = end;
  }
  return errors;
}

export function sourceErrors(path: string, source: string): string[] {
  const errors: string[] = [];
  if (/\.css$/.test(path) && !path.endsWith("site/styles/global.css")) errors.push(path + ": a stylesheet other than site/styles/global.css. Use Tailwind utilities.");
  if (/<style[\s>]/i.test(source)) errors.push(path + ": a <style> block. Use Tailwind utilities.");
  const attr = /<[a-zA-Z][^<>]*?\sstyle\s*=/.exec(source);
  if (attr) errors.push(path + ": a style attribute (" + attr[0].slice(0, 40) + "...). Use Tailwind utilities.");
  return errors;
}

const unescape = (s: string) => s.replace(/\\([0-9a-fA-F]{1,6}) ?|\\([\s\S])/g, (_, hex, ch) => (hex ? String.fromCodePoint(parseInt(hex, 16)) : ch));
const decode = (s: string) => !s.includes("&") ? s : s.replace(/&gt;/g, ">").replace(/&lt;/g, "<").replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&");

export function definedClasses(css: string): Set<string> {
  const defined = new Set<string>();
  const patterns = new Map<string, RegExp>();
  for (const [, selector] of css.matchAll(/([^{}]+)\{/g)) {
    if (!selector.includes(".")) continue;
    const names = [...selector.matchAll(/\.((?:\\[0-9a-fA-F]{1,6} ?|\\[\s\S]|[\w-]|[^\x00-\x7f])+)/g)].map((m) => unescape(m[1]));
    if (names.length === 1) { defined.add(names[0]); continue; }
    for (const name of names) {
      let pattern = patterns.get(name);
      if (!pattern) patterns.set(name, pattern = new RegExp("\\." + name.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&") + "(?![a-zA-Z0-9-])"));
      if (!names.some((other) => other !== name && pattern.test(other))) defined.add(name);
    }
  }
  return defined;
}

export function htmlClasses(html: string): string[] {
  const out = new Set<string>();
  for (const m of html.matchAll(/\sclass="([^"]*)"/g)) {
    const value = decode(m[1]);
    let start = -1;
    for (let i = 0; i <= value.length; i++) {
      const space = i === value.length || value.charCodeAt(i) <= 32;
      if (space) {
        if (start >= 0) { out.add(value.slice(start, i)); start = -1; }
      } else if (start < 0) start = i;
    }
  }
  return [...out];
}

export function scriptClasses(js: string): string[] {
  const out: string[] = [];
  for (const m of js.matchAll(/\.className\s*=\s*(["'\x60])((?:(?!\1)[^\\]|\\.)*)\1/g)) out.push(...m[2].split(/\s+/));
  for (const m of js.matchAll(/classList\.(?:add|remove|toggle|replace|contains)\(([^)]*)\)/g)) {
    for (const s of m[1].matchAll(/(["'])([^"']*)\1/g)) out.push(...s[2].split(/\s+/));
  }
  return out.filter((c) => c && !c.includes("$" + "{"));
}

export function unknownClasses(tokens: Iterable<string>, defined: Set<string>): string[] {
  const out = new Set<string>();
  for (const t of tokens) if (!defined.has(t) && !MARKERS.test(t) && !CONFIG.style.classes.includes(t)) out.add(t);
  return [...out].sort();
}

const SCRIPT_STYLE: [RegExp, string][] = [
  [/\.style\b/, "writes .style"],
  [/\bclassName\b/, "sets className"],
  [/\bclassList\b/, "calls classList"],
  [/\bsetAttribute\(\s*(["'\x60])(?:class|style)\1/, "sets the class or style attribute"],
  [/\bcssText\b/, "writes cssText"],
  [/\binsertRule\b/, "calls insertRule"],
  [/\bCSSStyleSheet\b/, "builds a CSSStyleSheet"],
];

const stripJsComments = (js: string) => js.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " ")).replace(/(^|[^:\\])\/\/.*$/gm, "$1");

export function scriptStyleErrors(path: string, js: string): string[] {
  const errors: string[] = [];
  stripJsComments(js).split("\n").forEach((line, n) => {
    for (const [pattern, what] of SCRIPT_STYLE) {
      if (pattern.test(line)) errors.push(path + ":" + (n + 1) + ": script " + what + " (JavaScript never styles). Fix: render the element with its Tailwind classes in the markup and have the script toggle a data- attribute, hidden, aria-* or text, styled by data-*/group-data-* variants.");
    }
  });
  return errors;
}

const variantCache = new Map<string, string[]>();

export function variantDataNames(token: string): string[] {
  let names = variantCache.get(token);
  if (names !== undefined) return names;
  let depth = 0;
  let cut = -1;
  for (let i = 0; i < token.length; i++) {
    if (token[i] === "[") depth++;
    else if (token[i] === "]") depth--;
    else if (token[i] === ":" && depth === 0) cut = i;
  }
  if (cut < 0) names = [];
  else names = [...token.slice(0, cut).matchAll(/data-(?:\[([a-z][\w-]*)|([a-z][a-z0-9-]*))/g)].map((m) => m[1] ?? m[2]);
  variantCache.set(token, names);
  return names;
}

export function htmlDataAttributes(html: string): Set<string> {
  const bare = html.replace(/\sclass="[^"]*"/g, " ");
  return new Set([...bare.matchAll(/\sdata-([a-z][a-z0-9-]*)(?=[\s=>\/])/g)].map((m) => m[1]));
}

export function scriptDataAttributes(js: string): Set<string> {
  const names = new Set([...js.matchAll(/["'\x60[]data-([a-z][a-z0-9-]*)/g)].map((m) => m[1]));
  for (const [, camel] of js.matchAll(/\.dataset\.([a-zA-Z]\w*)/g)) names.add(camel.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase()));
  return names;
}

export function unsetDataVariantErrors(pages: { path: string; html: string }[], scripts: string[], classes?: string[][]): string[] {
  const set = new Set<string>();
  for (const js of scripts) for (const name of scriptDataAttributes(js)) set.add(name);
  for (const { html } of pages) for (const name of htmlDataAttributes(html)) set.add(name);
  const seen = new Map<string, string>();
  for (let i = 0; i < pages.length; i++) {
    const { path, html } = pages[i];
    for (const token of classes ? classes[i] : htmlClasses(html)) {
      for (const name of variantDataNames(token)) if (!set.has(name) && !seen.has(name)) seen.set(name, path + ': the Tailwind variant in "' + token + '"');
    }
  }
  return [...seen].map(([name, where]) => where + " tests data-" + name + ", which no built page sets as an attribute and no script in public/ sets. Fix: set data-" + name + " in the markup or from the script (\"data-" + name + "\", [data-" + name + "] or dataset), or drop the variant.");
}
