import test, { after } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = join(import.meta.dirname, "../.."), skill = join(root, ".agents/skills/thulolab-verify-seo"), features = join(skill, "features");
const entry = join(skill, "verify.py"), made = [];
after(() => made.forEach((folder) => rmSync(folder, { recursive: true, force: true })));

const ended = ({ status, stdout, stderr }) => {
  const proof = stdout.split("\n")[0];
  if (existsSync(proof)) made.push(proof);
  return { code: status, out: stdout + stderr, proof, log: (name) => readFileSync(join(proof, name, "run.log"), "utf8") };
};
const env = (more) => ({ ...process.env, PYTHONDONTWRITEBYTECODE: "1", ...more });
const verify = (...args) => ended(spawnSync("python3", [entry, ...args], { cwd: tmpdir(), encoding: "utf8", env: env() }));

const TEMPORARY = mkdtempSync(join(tmpdir(), "seo-harness-test-"));
made.push(TEMPORARY);
const played = (body, more = {}) => {
  const code = `import sys
sys.path.insert(0, ${JSON.stringify(skill)})
import verify
from bench import need
def one(b):
${body.split("\n").map((line) => "    " + line).join("\n")}
sys.argv = ["verify.py"]
sys.exit(verify.main({"one": one}))`;
  return ended(spawnSync("python3", ["-c", code], { cwd: root, encoding: "utf8", env: env({ TMPDIR: TEMPORARY, ...more }) }));
};
const GOOD = 'b.good("a sound one", "node", "-e", "console.log(1)")';
const REFUSED = 'b.refused("a planted one", "node", "-e", "console.log(\'no such page\'); process.exit(1)", says="no such page")';
const nothingLeft = () => assert.deepEqual(readdirSync(TEMPORARY), []);

test("the map, the pages and the journeys name the same things", () => {
  const journeys = spawnSync("python3", [entry, "--list"], { encoding: "utf8", env: env() }).stdout.trim().split("\n").sort();
  const pages = readdirSync(features).filter((name) => name !== "README.md").map((name) => name.replace(/\.md$/, "")).sort();
  const index = [...readFileSync(join(features, "README.md"), "utf8").matchAll(/^- \[[^\]]+\]\(([a-z-]+)\.md\)/gm)].map(([, name]) => name).sort();
  assert.ok(pages.length >= 20, `${pages.length} pages`);
  assert.deepEqual(pages, journeys);
  assert.deepEqual(index, journeys);
  for (const name of pages) {
    const text = readFileSync(join(features, `${name}.md`), "utf8");
    for (const part of ["## Sub-features", "## How to get to it (user POV)", "## Driving it with verify.py", "## Gotchas"]) assert.ok(text.includes(part), `${name} has no ${part}`);
    assert.ok(text.includes(`verify.py ${name}`), `${name} does not name its own command`);
  }
});

test("every file of the harness stays under the size limit", () => {
  const files = readdirSync(skill, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile()).map((entry) => join(entry.parentPath, entry.name));
  for (const file of files) assert.ok(statSync(file).size < 20000, file);
});

test("real journeys accept sound work, refuse planted faults and leave only evidence", () => {
  const { code, out, proof, log } = verify("certificates", "index-loss", "coverage");
  assert.equal(code, 0, out);
  assert.match(out, /3 journeys, \d+ good paths, \d+ planted faults refused/);
  for (const name of ["certificates", "index-loss", "coverage"]) assert.match(log(name), /GOOD PATH[^]*PLANTED FAULT[^]*planted faults refused/);
  assert.ok(existsSync(join(proof, "certificates/certificate.json")));
  const temporary = log("certificates").match(/\/\S*seo-verify-[^/\s]+/)[0];
  assert.equal(existsSync(temporary), false, temporary);
});

test("a journey needs a good path and a refused fault", () => {
  assert.equal(played(`${GOOD}\n${REFUSED}`).code, 0);
  for (const [body, pattern] of [[GOOD, /1 good paths and 0 refused/], [REFUSED, /0 good paths and 1 refused/]]) {
    const { code, out } = played(body);
    assert.equal(code, 1, out);
    assert.match(out, pattern);
  }
  nothingLeft();
});

test("a planted fault that passes, or is refused for another reason, fails and keeps its evidence", () => {
  for (const [body, pattern] of [
    ['b.refused("a planted one", "node", "-e", "", says="no such page")', /exit 0, wanted 1/],
    ['b.refused("a planted one", "node", "-e", "console.log(\'out of memory\'); process.exit(1)", says="no such page")', /never says/],
    ['b.refused("a planted one", "node", "-e", "process.exit(1)", says="")', /name the words of the refusal/],
    ['with b.planted(b.write(b.work / "a.txt", "one"), "two", "three"):\n    pass', /so no fault was planted/],
  ]) {
    const { code, out, log } = played(`${GOOD}\n${body}`);
    assert.equal(code, 1, out);
    assert.match(out, pattern);
    assert.match(log("one"), /GOOD PATH: a sound one[^]*FAILED/);
  }
  nothingLeft();
});

test("words that stand only in the help text are no refusal", () => {
  const ended = played(`${GOOD}\nb.refused("a wrong one", "node", "-e", "console.error('bad ask\\\\nusage: tool --note <where>'); process.exit(2)", code=2, says="--note")`);
  assert.equal(ended.code, 1, ended.out);
  assert.match(ended.out, /never says \['--note'\]/);
  nothingLeft();
});

test("a command that runs out of time is no failure and no pass", () => {
  const { code, out, log } = played(`${GOOD}\nb.run("node", "-e", "setInterval(() => {}, 1000)", limit=1)`);
  assert.equal(code, 4, out);
  assert.match(out, /TIMED OUT/);
  assert.match(log("one"), /did not end in 1 seconds\. That is no result/);
  nothingLeft();
});

test("packages that are not here are a named prerequisite, never a pass", () => {
  const { status, stdout } = spawnSync("python3", ["-c", `import sys
sys.path.insert(0, ${JSON.stringify(join(skill, "scripts"))})
import project
try: project.packages()
except project.Unreachable as error: print(error); sys.exit(3)`], { encoding: "utf8", env: env({ SITE_MODULES: "/nowhere" }) });
  assert.equal(status, 3);
  assert.match(stdout, /no installed Astro was found\. Set SITE_MODULES/);
  const { code, out } = played("from bench import Unreachable\nraise Unreachable('no such package')");
  assert.equal(code, 3, out);
  assert.match(out, /UNREACHABLE[^]*no such package/);
  nothingLeft();
});

const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };

test("a process that a command left behind is stopped", () => {
  const quiet = played(`${GOOD}\n${REFUSED}\nb.write(b.proof / "pid", b.run("sh", "-c", "sleep 300 >/dev/null 2>&1 & echo $!"))`);
  assert.equal(quiet.code, 0, quiet.out);
  assert.equal(alive(Number(readFileSync(join(quiet.proof, "one/pid"), "utf8"))), false);
  const away = played(`${GOOD}\n${REFUSED}\nimport subprocess\nheld = subprocess.Popen(["node", "-e", "setInterval(() => {}, 1000)", str(b.work)], start_new_session=True)\nb.write(b.proof / "pid", str(held.pid))`);
  assert.equal(away.code, 1, away.out);
  assert.match(away.out, /stopped a process that was still running/);
  assert.equal(alive(Number(readFileSync(join(away.proof, "one/pid"), "utf8"))), false);
  nothingLeft();
});

test("no request leaves this machine, by fetch, by https or by a plain socket", () => {
  const ways = [
    "fetch('https://outside.example/a').catch((e) => console.log(e.cause.code))",
    "import('node:https').then(({ request }) => request('https://outside.example/a').on('error', (e) => console.log(e.code)).end())",
    "import('node:net').then(({ connect }) => connect(443, 'outside.example').on('error', (e) => console.log(e.code)))",
    "import('node:net').then(({ connect }) => connect({ port: 443, host: '192.0.2.1' }).on('error', (e) => console.log(e.code)))",
  ];
  for (const way of ways) {
    const { code, out } = played(`${GOOD}\n${REFUSED}\nb.run("node", "-e", ${JSON.stringify(way)}, says="ENOTFOUND")`);
    assert.equal(code, 1, out);
    assert.match(out, /one asked for https:\/\/(outside\.example|192\.0\.2\.1)[^ ]*, and nothing may leave this machine/);
  }
  const { code, out } = played(`${GOOD}\nb.refused("git asks another machine", "git", "ls-remote", "https://outside.example/a.git", code=128, says="not allowed")`);
  assert.equal(code, 0, out);
  nothingLeft();
});

test("a played host answers in the name of the real one, and the real claude is out of reach", () => {
  const body = `from web import Web
import shutil
web = Web(b, "https://played.example")
web.page("https://played.example/a", "hello")
b.good("a played page", "node", "-e", "fetch('https://played.example/a').then(async (r) => console.log(r.url, await r.text()))", says="https://played.example/a hello")
${REFUSED}
need(shutil.which("claude", path=b.env()["PATH"]) is None, "claude is here")
need(web.seen == [("GET", "https://played.example/a", "")], str(web.seen))`;
  const { code, out } = played(body);
  assert.equal(code, 0, out);
  nothingLeft();
});

test("an unknown journey is refused", () => {
  const { status, stderr } = spawnSync("python3", [entry, "nothing"], { encoding: "utf8", env: env() });
  assert.equal(status, 2);
  assert.match(stderr, /no journey called nothing/);
});
