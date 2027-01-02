import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { inside } from "../../skills/growth/thulolab-website/tests/gate-fixture.mjs";
import { textDigest } from "../../skills/growth/thulolab-website/assets/kit/site/lib/text-digest.ts";
import { add, commit, groups, ok, put, read, run, site } from "./page-groups-site.mjs";

const SEO = join(import.meta.dirname, "../../skills/growth/thulolab-seo/scripts");
const texts = [
  "---\ntitle: A\nseo_title: \"B: c\"\ndescription: d\npublished: 2026-01-01\n---\n\nWords.\n",
  "---\r\ntitle: A\r\n---\r\nWords.\r\nMore.\r\n",
  "No front matter.\n",
  "---\ntitle: \nh1: x\n---\n\n\n\u00e9t\u00e9 \u{1f9ed}\n\n---\n\ntitle: late\n",
  "",
];

test("the kit, the article check and the article record read one digest from a text", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "seo-review-text-"));
  t.after(() => rmSync(dir, { recursive: true }));
  const files = texts.map((text, i) => { const path = join(dir, i + ".md"); writeFileSync(path, text); return path; });
  const own = texts.map(textDigest);
  assert.equal(new Set(own).size, texts.length);
  const python = spawnSync("python3", ["-I", "-c", "import sys, pathlib; sys.dont_write_bytecode = True; sys.path.insert(0, sys.argv[1]); import article_text; [print(article_text.digest(pathlib.Path(p).read_text('utf-8'))) for p in sys.argv[2:]]", join(SEO, "assurance"), ...files], { encoding: "utf8" });
  assert.deepEqual(python.stdout.trim().split("\n"), own, python.stderr);
  for (const [i, path] of files.entries()) assert.equal(spawnSync(process.execPath, [join(SEO, "check-article.mjs"), "--hash", path], { encoding: "utf8" }).stdout.trim(), own[i]);
});

const certify = (made, ...args) => run(made, join(SEO, "certify.mjs"), args[0], "--site", made, "--domain", "example.test", ...args.slice(1));
const REVIEWS = "editorial/reviews.json";

test("reviews of an older kit come over only in the name of a person, and say which text they name", () => {
  const made = site({ published: "/\n" });
  ok(groups(made, "migrate"));
  for (const slug of ["one", "two", "gone"]) put(made, "content/" + slug + ".md", "---\ntitle: " + slug + "\npath: /" + slug + "/\npublished: 2099-01-01\n---\nWords.\n");
  rmSync(join(made, "content/gone.md"));
  put(made, "site.config.json", JSON.stringify({ ...JSON.parse(read(made, "site.config.json")), release: { reviews: REVIEWS, reviewedFrom: "2026-01-01" } }));
  put(made, REVIEWS, JSON.stringify({ "content/one.md": { by: "ana" }, "content/two.md": "read", "content/gone.md": {} }));
  add(made, ["/"]);
  commit(made);
  assert.match(run(made, "scripts/check-site.ts").text, /does not say which text was read/);
  const asked = certify(made, "migrate");
  assert.equal(asked.status, 3, asked.text);
  assert.match(asked.text, /2 reviews do not say which text was read: content\/one\.md, content\/two\.md/);
  assert.deepEqual(JSON.parse(read(made, REVIEWS))["content/two.md"], "read");
  const done = certify(made, "migrate", "--by", "the owner");
  assert.equal(done.status, 3, done.text);
  assert.match(done.text, /2 reviews now name the text as it is today, accepted by the owner[^]*1 OPEN[^]*page-groups\.json\n.*it has no certificate\..*check --certify/);
  const now = JSON.parse(read(made, REVIEWS));
  assert.deepEqual(now["content/one.md"], { by: "ana", text: textDigest(read(made, "content/one.md")), text_accepted_by: "the owner" });
  assert.equal(now["content/two.md"].review, "read");
  assert.deepEqual(inside(made, 'import { listArticles } from "./site/lib/release.ts"; console.log(JSON.stringify(listArticles().map((a) => a.reviewed)));'), [true, true]);
  ok(groups(made, "check", "--certify"), /CERTIFIED seo\.page-groups/);
  ok(certify(made, "migrate", "--by", "the owner"), /Nothing to change/);
});
