import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const script = join(import.meta.dirname, "../../skills/growth/thulolab-seo/scripts/view-page.mjs");
const chrome = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const options = { skip: existsSync(chrome) ? false : "no browser here" };
const good = '<!doctype html><meta name="viewport" content="width=device-width"><title>Basil</title><main><h1>Basil</h1><p><a href="#water">Water</a> <a href="/pots/">Pots</a></p><div style="height:2000px"></div><h2 id="water">Water</h2><p>When dry.</p></main>';

const see = (html, ...args) => {
  const folder = mkdtempSync(join(tmpdir(), "site-"));
  for (const [path, text] of [["basil", html], ["pots", good]]) {
    mkdirSync(join(folder, path));
    writeFileSync(join(folder, path, "index.html"), text);
  }
  const result = spawnSync("node", [script, folder, "/basil/", "--out", join(folder, "proof"), ...args], { encoding: "utf8" });
  const run = readdirSync(join(folder, "proof"))[0];
  return { code: result.status, out: result.stdout + result.stderr, pictures: readdirSync(join(folder, "proof", run)) };
};

test("a sound page is seen at both widths and leaves its pictures", options, () => {
  const { code, out, pictures } = see(good);
  assert.equal(code, 0, out);
  assert.deepEqual(pictures.sort(), ["basil-1280-section.png", "basil-1280-top.png", "basil-390-section.png", "basil-390-top.png"]);
});

test("every planted fault is named", options, () => {
  const { code, out } = see(good.replace("</h1>", '</h1><div style="width:900px">wide</div><img src="/gone.png"><a href="#nowhere">x</a><a href="/never/">y</a><p>{{raw}}</p><script>throw new Error("planted")</script><h1>Two</h1>'));
  assert.equal(code, 1, out);
  for (const fault of [/wider than the screen/, /do not load: \/gone\.png/, /missing section: #nowhere/, /\/never\/ answers 404/, /raw markup/, /script errors: Error: planted/, /2 visible h1/]) assert.match(out, fault);
});

const ids = ["water", "light", "soil", "pot"];
const sections = ids.map(id => `<section style="min-height:950px"><h2 id="${id}">${id}</h2></section>`).join("");
const nav = `<nav data-toc aria-label="On this page">${ids.map(id => `<a href="#${id}">${id}</a>`).join(" ")}</nav>`;
const page = contents => `<!doctype html><meta name="viewport" content="width=device-width"><main><h1>Basil</h1>${contents}${sections}</main>`;

test("an article needs contents and all destinations work", options, () => {
  const missing = see(page(""), "--article", "--widths", "390");
  assert.equal(missing.code, 1, missing.out);
  assert.match(missing.out, /add a nav/);
  const result = see(page(nav), "--article", "--widths", "390");
  assert.equal(result.code, 0, result.out);
  assert.equal(result.pictures.length, 5);
  assert.match(result.out, /checked 4 contents links/);
});

test("a broken later jump, unnamed contents and duplicate destinations fail", options, () => {
  const bad = page(nav.replace('aria-label="On this page"', "").replace("#light", "#water").replace('href="#pot"', 'href="#pot" onclick="return false"')) + '<i id="soil"></i>';
  const result = see(bad, "--article", "--widths", "390");
  assert.equal(result.code, 1, result.out);
  for (const issue of [/named nav/, /contents order/, /duplicate section id/, /tapping #pot/]) assert.match(result.out, issue);
});

test("a collection cannot pass with bare verses, a caption or repeated explanations", options, () => {
  const choices = ["cost", "time", "people"];
  const index = '<nav data-choices aria-label="Choose a passage">' + choices.map(id => `<a href="#${id}">${id}</a>`).join(" ") + "</nav>";
  const parts = choices.map((id, i) => `<h3 id="${id}">${id}</h3><blockquote data-scripture>Verse</blockquote><p>Same idea</p>${i ? "<p>Same action</p>" : ""}`).join("");
  const unlisted = '<h2 id="other">Elsewhere</h2>' + '<blockquote data-scripture>Text</blockquote>'.repeat(3);
  const result = see(page('<h2 id="pick">Choose</h2>' + index + parts + unlisted + '<h2>Three</h2><h2>Four</h2>').replace(sections, ""), "--article", "--widths", "390");
  assert.equal(result.code, 1, result.out);
  for (const fault of [/context and application: cost/, /reused explanation: people/, /collection a choice list: other/, /surface each situation/]) assert.match(result.out, fault);
});
