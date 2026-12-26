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

const see = (html) => {
  const folder = mkdtempSync(join(tmpdir(), "site-"));
  for (const [path, text] of [["basil", html], ["pots", good]]) {
    mkdirSync(join(folder, path));
    writeFileSync(join(folder, path, "index.html"), text);
  }
  const result = spawnSync("node", [script, folder, "/basil/", "--out", join(folder, "proof")], { encoding: "utf8" });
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
