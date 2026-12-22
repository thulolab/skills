import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { definedClasses, htmlClasses, scriptClasses, scriptStyleErrors, sourceErrors, stylesheetErrors, unknownClasses, unsetDataVariantErrors, variantDataNames } from "../../scripts/lib/style-rules.ts";

const SITE = join(import.meta.dirname, "../..");
const OK = '@import "tailwindcss" source(none);\n@source "../";\n' +
  "@font-face { font-family: 'X'; src: url(/x.woff2) format('woff2'); }\n" +
  "@theme {\n  --font-sans: X, sans-serif;\n  --animate-glow: glow 6s linear infinite;\n  @keyframes glow { to { opacity: 1; } }\n}\n";

test("a minimal global.css passes", () => assert.deepEqual(stylesheetErrors("g.css", OK), []));

test("the real global.css passes", () => {
  assert.deepEqual(stylesheetErrors("site/styles/global.css", readFileSync(join(SITE, "site/styles/global.css"), "utf8")), []);
});

test("a custom selector, a top-level @keyframes, @media, @utility and @layer fail", () => {
  for (const bad of [".hero { overflow: hidden; }", "@keyframes spin2 { to { rotate: 1turn; } }",
    "@media (prefers-reduced-motion: reduce) { .a { b: c; } }", "@utility tab-4 { tab-size: 4; }", "@layer base { h1 { x: y; } }"]) {
    assert.equal(stylesheetErrors("g.css", OK + bad).length, 1, bad);
  }
});

test("a selector or an unused @keyframes inside @theme fails", () => {
  assert.match(stylesheetErrors("g.css", "@theme { .x { a: b; } }")[0], /not a design token/);
  assert.match(stylesheetErrors("g.css", "@theme { @keyframes lost { to { opacity: 0; } } }")[0], /no --animate-\* token/);
});

test("a <style> block, a style attribute and another stylesheet fail", () => {
  assert.match(sourceErrors("a.astro", "<style>p{color:red}</style>")[0], /<style> block/);
  assert.match(sourceErrors("a.astro", '<p style="color:red">x</p>')[0], /style attribute/);
  assert.match(sourceErrors("site/styles/extra.css", "")[0], /other than/);
  assert.deepEqual(sourceErrors("a.astro", '<p class="text-red-700" data-style="x">x</p>'), []);
});

test("classes come out of escaped CSS, page markup and scripts", () => {
  const css = ".hover\\:bg-x:hover{}.\\[\\&_span\\[data-on\\]\\]\\:font-bold span[data-on]{}.\\32 xl\\:p-2{}.mt-2{}";
  const defined = definedClasses(css);
  for (const c of ["hover:bg-x", "[&_span[data-on]]:font-bold", "2xl:p-2", "mt-2"]) assert.ok(defined.has(c), c);
  assert.deepEqual(htmlClasses('<p class="mt-2 [&amp;&gt;a]:x">'), ["mt-2", "[&>a]:x"]);
  const js = 'el.className = "mt-2 toast"; el.classList.add("on", "mt-2"); el.className = \x60x$' + '{y}\x60;';
  assert.deepEqual(scriptClasses(js), ["mt-2", "toast", "on", "mt-2"]);
});

test("a class seen only inside an arbitrary variant has no rule of its own", () => {
  const defined = definedClasses(".\\[\\&_\\.scripture\\]\\:mt-2 .scripture{margin-top:1px}");
  assert.ok(defined.has("[&_.scripture]:mt-2"));
  assert.ok(!defined.has("scripture"));
});

test("a custom class is unknown; utilities and group markers are not", () => {
  const defined = definedClasses(".mt-2{}.group-hover\\:x:is(:where(.group):hover *){}");
  assert.deepEqual(unknownClasses(["mt-2", "group", "group/more", "play-grid", "group-hover:x"], defined), ["play-grid"]);
});

test("an @import other than tailwindcss fails; tailwindcss with or without source(...) passes", () => {
  assert.deepEqual(stylesheetErrors("g.css", '@import "tailwindcss";\n'), []);
  assert.deepEqual(stylesheetErrors("g.css", "@import 'tailwindcss' source(\"../\");\n"), []);
  for (const bad of ['@import "./extra.css";', '@import url("https://fonts.example/a.css");', '@import "tailwindcss" layer(x);']) {
    const [error] = stylesheetErrors("site/styles/global.css", OK + bad);
    assert.match(error, /^site\/styles\/global\.css: .*imports something other than Tailwind\. Fix: /, bad);
  }
});

test("a second @theme block fails", () => {
  const [error, ...rest] = stylesheetErrors("site/styles/global.css", OK + "@theme { --color-x: red; }\n");
  assert.match(error, /^site\/styles\/global\.css: a second @theme block\. Fix: /);
  assert.deepEqual(rest, []);
});

test("a site script that styles fails, line by line, naming the file, the rule and the fix", () => {
  const cases = [
    ['el.style.width = "3px";', /writes \.style/],
    ['el.className = "mt-2";', /sets className/],
    ['el.classList.add("on");', /calls classList/],
    ['el.setAttribute("class", "x");', /sets the class or style attribute/],
    ["el.setAttribute('style', 'color:red');", /sets the class or style attribute/],
    ['el.style.cssText = "a:b";', /writes cssText/],
    ["sheet.insertRule('p{}');", /calls insertRule/],
    ["const s = new CSSStyleSheet();", /builds a CSSStyleSheet/],
  ];
  for (const [line, rule] of cases) {
    const errors = scriptStyleErrors("public/site.js", "const a = 1;\n" + line);
    assert.ok(errors.length >= 1, line);
    assert.match(errors[0], /^public\/site\.js:2: script /, line);
    assert.ok(errors.some((e) => rule.test(e)), line);
    assert.match(errors[0], /Fix: render the element with its Tailwind classes in the markup/, line);
  }
});

test("a script that only toggles data- attributes, hidden, aria-* and text passes, and comments do not count", () => {
  const js = 'cell.toggleAttribute("data-sel", true);\nbar.hidden = false;\nel.setAttribute("aria-pressed", "true");\n' +
    'el.textContent = "x"; // not el.style or className\n/* classList */\nconst url = "https://x.example/a";';
  assert.deepEqual(scriptStyleErrors("public/x.js", js), []);
});

test("the real site scripts pass", () => {
  for (const name of ["site.js", "ga.js"]) {
    assert.deepEqual(scriptStyleErrors("public/" + name, readFileSync(join(SITE, "public", name), "utf8")), [], name);
  }
});

test("data- variants name the attributes they test, never the utility part", () => {
  assert.deepEqual(variantDataNames("data-got:line-through"), ["got"]);
  assert.deepEqual(variantDataNames("dark:group-data-open:bg-x"), ["open"]);
  assert.deepEqual(variantDataNames("data-[state=on]:font-bold"), ["state"]);
  assert.deepEqual(variantDataNames("[&_span[data-got]:not([data-sel])]:bg-amber-500/25"), ["got", "sel"]);
  assert.deepEqual(variantDataNames("bg-amber-500"), []);
  assert.deepEqual(variantDataNames("[data-x]"), []);
});

test("a data- variant nobody sets fails; one set in markup or by a script passes", () => {
  const page = (body) => ({ path: "/a/index.html", html: body });
  const planted = [page('<p class="data-lost:opacity-0 data-got:line-through" data-got>x</p>')];
  const errors = unsetDataVariantErrors(planted, []);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /^\/a\/index\.html: the Tailwind variant in "data-lost:opacity-0" tests data-lost, which no built page sets .*Fix: set data-lost/);
  const viaScript = [page('<p class="data-gone:opacity-0 group-data-covered:x [&_[data-spoiler-text]]:y">x</p>')];
  assert.deepEqual(unsetDataVariantErrors(viaScript, ['el.toggleAttribute("data-gone"); box.querySelector("[data-covered]"); el.dataset.spoilerText = "";']), []);
  const onlyInClass = [page('<p class="data-hit:font-bold [&_[data-hit]]:x">x</p>')];
  assert.equal(unsetDataVariantErrors(onlyInClass, []).length, 1, "a name inside a class value is not an attribute");
});

test("site/lib sources and articles fail on a <style> block or style attribute", () => {
  assert.match(sourceErrors("site/lib/blog/render.ts", "const x = '<p style=\"color:red\">';")[0], /^site\/lib\/blog\/render\.ts: a style attribute/);
  assert.match(sourceErrors("content/blog/a.md", "<style>p{}</style>")[0], /^content\/blog\/a\.md: a <style> block/);
});

test("global.css defines no variant, plugin or utility: the site is dark only and styled by plain utilities", () => {
  assert.equal(stylesheetErrors("g.css", OK + "@custom-variant dark { &:where(.dark *) { @slot; } }").length, 1);
  assert.equal(stylesheetErrors("g.css", OK + "@custom-variant hocus (&:hover, &:focus);").length, 1);
  assert.equal(stylesheetErrors("g.css", OK + '@plugin "@tailwindcss/typography";').length, 1);
});

test("the search-term hook is the one class that needs no rule", () => {
  assert.deepEqual(unknownClasses(["search-term", "play-grid"], new Set()), ["play-grid"]);
});
