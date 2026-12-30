import { APPLIES, jumpLinks } from "./applies.ts";
import { isArticle, wordCount, show } from "./rules-page-helpers.ts";
import { type PageRule } from "./rules-page.ts";

const GENERIC_LINK = /^(click here|here|read more|more|learn more|link|this link|this page|aqui|clique aqui|aqu[ií]|ver m[aá]s|leer m[aá]s|saiba mais|leia mais|hier|mehr|mehr lesen|weiterlesen|ici|en savoir plus|lire la suite|qui|leggi di pi[uù]|tutaj|czytaj wi[eę]cej|h[aä]r|l[aä]s mer|mehr erfahren|hier klicken|m[aá]s informaci[oó]n|haz clic aqu[ií]|cliquez ici|clicca qui|scopri di pi[uù]|kliknij tutaj|dowiedz si[eę] wi[eę]cej|klik hier|lees meer|여기|더 ?보기)$/i;
const ALT_PREFIX = /^(image|picture|photo|graphic|screenshot)\s+(of|de|von|di)\b|^(imagen|imagem|bild|image|immagine|obraz|bild|foto)\s+(de|do|da|von|di|of|av)\b/i;

const ALT_EMPTY = /^(image|photo|picture|img|untitled|screenshot|banner|logo|icon|graphic|thumbnail|imagen|foto|fotograf[ií]a|imagem|captura de pantalla|bild|grafik|symbol|capture d'écran|ic[oô]ne|immagine|schermata|obraz|zdj[eę]cie|ikona|sk[aä]rmbild|afbeelding|이미지|사진)$/i;
const ALT_TOOL = /^(img|dsc|pxl|frame|group|rectangle|artboard|screenshot|screen shot|untitled)[\s_-]*\d[\w\s.:-]*$/i;

const TAB_STOPS = new Set(["a", "button", "input", "select", "textarea", "summary"]);

export const ACCESSIBILITY_RULES: PageRule[] = [
  {
    id: "a11y.landmarks", severity: "error", summary: "header, nav, one main that the skip link can focus, footer; labelled navs; article element on posts",
    run(d) {
      const out: string[] = [];
      for (const n of ["header", "nav", "footer"]) if (!d.all(n).length) out.push(`no <${n}> landmark.`);
      if (d.all("main").length !== 1) out.push(`${d.all("main").length} <main> elements, needs one.`);
      const main = d.all("main")[0];
      if (main && (main.attrs.get("id") !== "main" || main.attrs.get("tabindex") !== "-1")) out.push('the skip link needs <main id="main" tabindex="-1"> to move the focus to.');
      const navs = d.all("nav");
      if (navs.length > 1 && navs.some((n) => !n.attrs.has("aria-label") && !n.attrs.has("aria-labelledby"))) out.push("more than one <nav> and one has no aria-label.");
      if (isArticle(d) && !d.all("article").length) out.push("article page has no <article> element.");
      if (isArticle(d) && !d.all("aside").length) out.push("article page has no <aside> (related articles, summary or app card).");
      return out;
    },
  },
  {
    id: "a11y.headings", severity: "error", summary: "H1 first, no skipped levels, no empty headings",
    run(d) {
      const hs = d.els.filter((e) => /^h[1-6]$/.test(e.name));
      const out: string[] = [];
      if (hs.length && hs[0].name !== "h1") out.push(`first heading is <${hs[0].name}>, needs <h1>.`);
      let prev = 0;
      for (const h of hs) {
        const lvl = Number(h.name[1]);
        if (!h.text && !h.attrs.has("aria-hidden")) out.push(`empty <${h.name}>.`);
        if (prev && lvl > prev + 1) out.push(`heading jumps from h${prev} to h${lvl} at "${h.text.slice(0, 50)}".`);
        prev = lvl;
      }
      return out;
    },
  },
  {
    id: "a11y.images", severity: "error", summary: "every img has alt, a sane one, and width and height",
    run(d) {
      const out: string[] = [];
      for (const img of d.all("img")) {
        const src = img.attrs.get("src") ?? "";
        const alt = img.attrs.get("alt");
        if (alt === undefined) out.push(`${show(img)} has no alt attribute (use alt="" if decorative).`);
        else {
          if ([...alt].length > 125) out.push(`${show(img)} alt is ${[...alt].length} characters, the limit is 125.`);
          if (ALT_PREFIX.test(alt.trim())) out.push(`${show(img)} alt starts "${alt.split(" ").slice(0, 2).join(" ")}". Screen readers already say it is an image.`);
          if (alt && /\.(png|jpe?g|webp|svg|gif)$/i.test(alt.trim())) out.push(`${show(img)} alt is a file name.`);
          if (ALT_EMPTY.test(alt.trim()) || ALT_TOOL.test(alt.trim())) out.push(`${show(img)} alt "${alt.trim()}" does not say what the picture shows.`);
        }
        if (!img.attrs.has("width") || !img.attrs.has("height")) out.push(`${show(img)} has no width and height (layout shift).`);
        if (!src && !img.attrs.has("srcset")) out.push("<img> without src.");
      }
      return out;
    },
  },
  {
    id: "a11y.links", severity: "error", summary: "links have a name, descriptive text, a real target and safe rel",
    run(d) {
      const out: string[] = [];
      for (const a of d.all("a")) {
        const href = a.attrs.get("href");
        const name = a.text || a.attrs.get("aria-label") || a.attrs.get("title") || "";
        const inner = d.inside(a);
        const imgAlt = inner.some((e) => (e.name === "img" && (e.attrs.get("alt") ?? "").trim()) || (e.name === "svg" && e.attrs.has("aria-label")) || (e.name === "title" && e.text));
        if (href === undefined) { if (!a.attrs.has("name") && !a.attrs.has("id")) out.push("<a> without href."); continue; }
        if (href === "" || href === "#" || /^javascript:/i.test(href)) out.push(`link ${href === "" ? "with an empty href" : '"' + href + '"'} goes nowhere.`);
        if (!name && !imgAlt && !a.attrs.has("aria-labelledby")) out.push(`${show(a)} has no accessible name.`);
        if (GENERIC_LINK.test(name.trim())) out.push(`${show(a)} text "${name}" says nothing about the target. Describe where it goes.`);
        if (a.attrs.get("target") === "_blank" && !/\b(noopener|noreferrer)\b/.test(a.attrs.get("rel") ?? "")) out.push(`${show(a)} opens a new tab without rel="noopener".`);
      }
      return out;
    },
  },
  {
    id: "a11y.controls", severity: "error", summary: "the skip link comes first; buttons, fields, frames, media, regions and tables are labelled; ids unique; fragment links resolve",
    run(d) {
      const out: string[] = [];
      const first = d.els.find((e) => TAB_STOPS.has(e.name) && e.path.includes("body"));
      if (first?.attrs.get("href") !== "#main") out.push("the first thing Tab reaches must be the skip link to #main.");
      const regions = new Set<string>();
      for (const e of d.els.filter((x) => x.attrs.get("role") === "region")) {
        const name = e.attrs.get("aria-label") || e.attrs.get("aria-labelledby");
        if (!name) out.push("a scrolling region has no name.");
        else if (regions.has(name)) out.push(`two regions are both called “${name}”.`);
        else regions.add(name);
      }
      if (d.all("th").some((t) => !t.text && !d.inside(t).length)) out.push("an empty table heading, which a screen reader reads out as nothing. Use a plain cell.");
      for (const b of d.all("button")) if (!b.text && !b.attrs.has("aria-label") && !b.attrs.has("aria-labelledby")) out.push("<button> has no name.");
      const labels = new Set(d.all("label").map((l) => l.attrs.get("for")).filter(Boolean));
      for (const i of [...d.all("input"), ...d.all("select"), ...d.all("textarea")]) {
        const type = i.attrs.get("type") ?? "text";
        if (["hidden", "submit", "button", "image", "reset"].includes(type)) continue;
        const wrapped = i.path.includes("label");
        if (!wrapped && !(i.attrs.get("id") && labels.has(i.attrs.get("id")!)) && !i.attrs.has("aria-label") && !i.attrs.has("aria-labelledby")) out.push(`<${i.name} name="${i.attrs.get("name") ?? ""}"> has no label.`);
      }
      for (const f of d.all("iframe")) if (!f.attrs.has("title")) out.push("<iframe> has no title.");
      for (const v of d.all("video")) if (!d.inside(v).some((e) => e.name === "track" && e.attrs.get("kind") !== "metadata")) out.push("<video> has no captions <track>.");
      for (const t of d.all("table")) if (!d.inside(t).some((e) => e.name === "th")) out.push("<table> has no <th> header cells.");
      const ids = new Map<string, number>();
      for (const e of d.els) { const id = e.attrs.get("id"); if (id) ids.set(id, (ids.get(id) ?? 0) + 1); }
      for (const [id, n] of ids) if (n > 1) out.push(`id="${id}" is used ${n} times.`);
      for (const a of jumpLinks(d)) {
        const h = a.attrs.get("href") ?? "";
        if (!ids.has(decodeURIComponent(h.slice(1)))) out.push(`jump link ${h} has no element with that id.`);
      }
      for (const e of d.els) if (Number(e.attrs.get("tabindex")) > 0) out.push(`tabindex="${e.attrs.get("tabindex")}" on <${e.name}> breaks the keyboard order.`);
      for (const e of d.els) if (e.attrs.get("role") && e.name === "a" && !e.attrs.has("href")) out.push("role on <a> without href.");
      return out;
    },
  },
  {
    id: "a11y.article-meta", severity: "error", summary: "articles show a published date, an updated date when changed, and a byline",
    run(d, c) {
      if (!APPLIES.article.test(d, c)) return [];
      const out: string[] = [];
      const times = d.all("time").filter((t) => t.attrs.has("datetime"));
      const pub = d.metaContent("property", "article:published_time"), mod = d.metaContent("property", "article:modified_time");
      if (!times.some((t) => t.attrs.get("datetime")!.slice(0, 10) === (pub ?? "~").slice(0, 10))) out.push("no visible <time datetime> for the publication date.");
      if (mod && pub && mod !== pub && !times.some((t) => t.attrs.get("datetime")!.slice(0, 10) === mod.slice(0, 10))) out.push("no visible <time datetime> for the updated date.");
      if (!d.els.some((e) => (e.attrs.get("rel") ?? "").split(/\s+/).includes("author") || e.attrs.has("data-byline") || e.attrs.get("itemprop") === "author" || (e.attrs.get("class") ?? "").split(/\s+/).includes("byline") || (e.name === "p" && /^(by|por)\s+\S/i.test(e.text)))) out.push('no visible byline: show "By <author>" in a paragraph, or mark the author with rel="author" or data-byline.');
      return out;
    },
  },
  {
    id: "a11y.toc", severity: "error", summary: "articles over 1500 words have a table of contents with working jump links",
    run(d, c) {
      if (!APPLIES.longArticle.test(d, c)) return [];
      const jumps = d.all("a").filter((a) => (a.attrs.get("href") ?? "").startsWith("#") && a.attrs.get("href") !== "#main" && d.inMain(a));
      return jumps.length >= 3 ? [] : [`${wordCount(d)} words and ${jumps.length} in-page links. Add a table of contents (3 or more jump links to H2 ids).`];
    },
  },
];
