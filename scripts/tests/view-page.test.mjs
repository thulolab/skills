import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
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
  return { code: result.status, out: result.stdout + result.stderr, pictures: readdirSync(join(folder, "proof", run)), widthOf: (name) => readFileSync(join(folder, "proof", run, name)).readUInt32BE(16) };
};

test("a sound page is seen at both widths and leaves its pictures", options, () => {
  const { code, out, pictures, widthOf } = see(good);
  assert.equal(code, 0, out);
  assert.deepEqual(pictures.sort(), ["basil-1280-section.png", "basil-1280-top.png", "basil-390-section.png", "basil-390-top.png"]);
  for (const name of pictures) assert.equal(widthOf(name), Number(name.split("-")[1]), name);
});

test("a home folder without a keychain does not stop the browser", options, () => {
  const folder = mkdtempSync(join(tmpdir(), "site-")), home = mkdtempSync(join(tmpdir(), "home-"));
  mkdirSync(join(folder, "basil"));
  writeFileSync(join(folder, "basil/index.html"), good.replace("/pots/", "/basil/"));
  const { status, stdout, stderr } = spawnSync("node", [script, folder, "/basil/", "--out", join(folder, "proof"), "--widths", "390"], { encoding: "utf8", env: { ...process.env, HOME: home } });
  assert.equal(status, 0, stdout + stderr);
});

test("--record binds the pictures to the built file", options, () => {
  const folder = mkdtempSync(join(tmpdir(), "site-")), record = join(folder, "look.json"), sha = (data) => createHash("sha256").update(data).digest("hex");
  const look = (html) => {
    for (const [path, text] of [["basil", html], ["pots", good]]) { mkdirSync(join(folder, path), { recursive: true }); writeFileSync(join(folder, path, "index.html"), text); }
    spawnSync("node", [script, folder, "/basil/", "--out", join(folder, "proof"), "--widths", "390", "--record", record], { encoding: "utf8" });
    return JSON.parse(readFileSync(record, "utf8"));
  };
  const seen = look(good);
  assert.deepEqual([seen.ok, seen.faults, seen.pages], [true, [], [{ path: "/basil/", built: sha(good) }]]);
  assert.deepEqual(seen.pictures, readdirSync(seen.folder).sort().map((name) => ({ name, sha256: sha(readFileSync(join(seen.folder, name))) })));
  const check = () => { const { status, stdout, stderr } = spawnSync("node", [script, folder, "--check", record], { encoding: "utf8", env: { ...process.env, CHROME: "/no/browser" } }); return [status, stdout + stderr]; };
  assert.match(check().join(), /^0,unchanged: 1 pages, 2 pictures/);
  writeFileSync(join(folder, "basil/index.html"), good + " ");
  assert.match(check().join(), /^1,\/basil\/ is not the page that was looked at/);
  writeFileSync(join(folder, "basil/index.html"), good);
  writeFileSync(join(seen.folder, seen.pictures[0].name), "another");
  assert.match(check().join(), /^1,.*basil-390-section\.png is gone or was changed/);
  assert.equal(look(good + "{{raw}}").ok, false);
  assert.match(check().join(), /^1,the look itself failed: /);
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

test("a folded contents list is opened with a tap, and one that stays shut fails", options, () => {
  const folded = nav.replace(/(<nav[^>]*>)(.*)(<\/nav>)/, "$1<details><summary>On this page</summary>$2</details>$3");
  const opens = see(page(folded), "--article", "--widths", "390");
  assert.equal(opens.code, 0, opens.out);
  assert.match(opens.out, /checked 4 contents links/);
  const stuck = see(page(folded.replace("<summary>", '<summary onclick="return false">')), "--article", "--widths", "390");
  assert.equal(stuck.code, 1, stuck.out);
  assert.match(stuck.out, /does not open with a tap/);
});

test("a second list of places is named, because readers had to choose twice", options, () => {
  const places = '<a href="#a">A</a><a href="#b">B</a><a href="#c">C</a>';
  const body = '<nav aria-label="First">' + places + '</nav><nav aria-label="Second">' + places + '</nav><p id="a">a</p><p id="b">b</p><p id="c">c</p>';
  const result = see(page(body).replace(sections, ""), "--article", "--widths", "390");
  assert.equal(result.code, 1, result.out);
  assert.match(result.out, /2 lists of places on this page/);
});

test("a page that is not in the folder is named as missing, not as faulty", options, () => {
  const folder = mkdtempSync(join(tmpdir(), "wrong-folder-"));
  const { status, stdout, stderr } = spawnSync("node", [script, folder, "/basil/", "--article", "--out", join(folder, "out"), "--widths", "390"], { encoding: "utf8" });
  assert.equal(status, 1, stdout + stderr);
  assert.match(stdout + stderr, /no such page in/);
  assert.doesNotMatch(stdout + stderr, /visible h1/);
});

test("a folded contents list opens before testing its destinations", options, () => {
  const result = see(page(nav.replace('label="On this page">','label="On this page"><details><summary>Sections</summary>').replace("</nav>","</details></nav>")), "--article", "--widths", "390");
  assert.equal(result.code, 0, result.out);
  assert.match(result.out, /checked 4 contents links/);
});

test("a table that hides its text on a wide screen is named, and one that wraps is not", options, () => {
  const table = (style) => `<style>.box{max-width:600px;overflow-x:auto}</style><div class="box"><table><tr><th>If you use</th><th>Then</th></tr><tr><td>Clay</td><td style="${style}">${"Water it when the top of the soil feels dry. ".repeat(6)}</td></tr></table></div>`;
  const { code, out } = see(good.replace("</h1>", "</h1>" + table("white-space:nowrap")));
  assert.equal(code, 1, out);
  assert.match(out, /at 1280.*the table "If you use Then" hides \d+px behind a sideways scroll/);
  assert.doesNotMatch(out, /at 390.*hides/);
  assert.equal(see(good.replace("</h1>", "</h1>" + table(""))).code, 0);
});

test("a profile that cannot be deleted is named and does not replace the answer", { skip: options.skip || (process.getuid?.() === 0 && "root can delete anything") }, () => {
  const folder = mkdtempSync(join(tmpdir(), "site-")), temporary = mkdtempSync(join(tmpdir(), "profiles-")), wrapper = join(folder, "chrome.sh");
  mkdirSync(join(folder, "basil"));
  writeFileSync(join(folder, "basil/index.html"), good.replace("/pots/", "/basil/"));
  writeFileSync(wrapper, '#!/bin/sh\nfor one in "$@"; do case "$one" in --user-data-dir=*) held="${one#*=}/held"; mkdir "$held" && touch "$held/file" && chmod 500 "$held";; esac; done\nexec "$REAL_CHROME" "$@"\n');
  chmodSync(wrapper, 0o755);
  const { status, stdout, stderr } = spawnSync("node", [script, folder, "/basil/", "--out", join(folder, "proof"), "--widths", "390"], { encoding: "utf8", env: { ...process.env, TMPDIR: temporary, CHROME: wrapper, REAL_CHROME: chrome } });
  const [profile] = readdirSync(temporary).filter((name) => name.startsWith("view-page-"));
  chmodSync(join(temporary, profile, "held"), 0o700);
  rmSync(temporary, { recursive: true, force: true });
  assert.equal(status, 0, stdout + stderr);
  assert.match(stderr, new RegExp(`${profile} could not be deleted \\(E[A-Z]+\\)`));
});
