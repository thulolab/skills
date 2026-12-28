import { test } from "node:test";
import assert from "node:assert/strict";
import { execFile, execFileSync } from "node:child_process";
import { chmodSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const skill = (path) => join(root, "skills", path);

const run = (command, args, options = {}) =>
  new Promise((resolve) => {
    execFile(command, args, { encoding: "utf8", ...options }, (error, stdout, stderr) => resolve({ code: error ? error.code : 0, out: stdout + stderr }));
  });

const temp = (t) => {
  const dir = mkdtempSync(join(tmpdir(), "skill-scripts-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
};

const write = (path, content) => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, typeof content === "string" ? content : JSON.stringify(content));
};

const fullKeywords = "church,study,gospel,faith,quiet,lesson,family,memory,travel,brain,letter,kids,senior,relax,day,calm";

const listing = (dir, changes = {}) => {
  write(join(dir, "app-info/en-US.json"), { name: "Lamp Word Search", subtitle: "Verse Puzzles Offline", ...changes.info });
  write(join(dir, "version/1.10.0/en-US.json"), { keywords: fullKeywords, ...changes.version });
  write(join(dir, "version/1.9.0/en-US.json"), { keywords: "old" });
};

test("check-listing", async (t) => {
  const script = skill("growth/thulolab-aso/scripts/check-listing.py");
  const cases = [
    ["accepts a full listing and picks the newest version", {}, 0, /version 1\.10\.0/],
    ["catches a name over 30 characters", { info: { name: "Lamp Word Search With Far Too Many" } }, 1, /name is \d+ characters/],
    ["catches a plural repeated across fields", { info: { subtitle: "Verse Puzzles for Churches Kid" } }, 1, /"kids" in keywords repeats "Kid"/],
    ["catches an accent repeat", { info: { subtitle: "Verse Fáith" } }, 1, /"faith" in keywords repeats "Fáith"/],
    ["catches a space after a comma", { version: { keywords: fullKeywords.replace(",study", ", study") } }, 1, /space beside a comma/],
    ["catches an underfilled field", { version: { keywords: "church,study" } }, 1, /12 of 100 bytes/],
  ];
  for (const [name, changes, code, pattern] of cases) {
    await t.test(name, async (t) => {
      const dir = temp(t);
      listing(dir, changes);
      const result = await run("python3", [script, dir]);
      assert.equal(result.code, code, result.out);
      assert.match(result.out, pattern);
    });
  }
  await t.test("fails when there is nothing to check", async (t) => {
    const result = await run("python3", [script, temp(t)]);
    assert.equal(result.code, 1);
  });
  await t.test("asks for a fresh source per word", async (t) => {
    const dir = temp(t);
    listing(dir);
    const today = new Date().toISOString().slice(0, 10);
    const all = `Lamp,Word,Search,Verse,Puzzles,Offline,${fullKeywords}`.split(",");
    const rows = (date) => ["locale,word,source,date", ...all.map((word) => `en-US,${word},autocomplete,${date}`)].join("\n");
    write(join(dir, "good.csv"), rows(today));
    write(join(dir, "stale.csv"), rows("2020-01-01"));
    write(join(dir, "short.csv"), rows(today).split("\n").slice(0, -1).join("\n"));
    assert.equal((await run("python3", [script, dir, "--evidence", join(dir, "good.csv")])).code, 0);
    assert.match((await run("python3", [script, dir, "--evidence", join(dir, "stale.csv")])).out, /days ago/);
    assert.match((await run("python3", [script, dir, "--evidence", join(dir, "short.csv")])).out, /"calm" has no evidence row/);
  });
});

test("check-answers", async (t) => {
  const script = skill("growth/thulolab-seo/scripts/check-answers.mjs");
  const answer = (id) => `Answer ${id}. ${"A whole answer with its reasons and sources. ".repeat(8)} https://example.com/${id}`;
  const build = (dir) => {
    write(join(dir, "prompts.md"), "| id | prompt | type | words | lang |\n|---|---|---|---|---|\n| p01 | best lamp app | best | category | en |\n| b01 | what is Lamp |  |  | en |\n");
    for (const id of ["p01", "b01"]) write(join(dir, `answers/claude/${id}.md`), answer(id));
    write(join(dir, "results.json"), { claude: {} });
  };
  const cases = [
    ["accepts a whole run", () => {}, 0, /claude 2/],
    ["catches a missing answer", (dir) => rmSync(join(dir, "answers/claude/p01.md")), 1, /p01: no answer file/],
    ["accepts a missing answer with a reason", (dir) => { rmSync(join(dir, "answers/claude/p01.md")); write(join(dir, "answers/claude/not-run.md"), "- p01: signed out\n"); }, 0, /claude 1/],
    ["catches a stub", (dir) => write(join(dir, "answers/claude/p01.md"), "error"), 1, /not a whole answer/],
    ["catches one answer saved twice", (dir) => write(join(dir, "answers/claude/p01.md"), answer("b01")), 1, /same text as|is the same/],
    ["catches a saved session token", (dir) => write(join(dir, "answers/claude/p01.md"), `${answer("p01")} Bearer ${"a".repeat(30)}`), 1, /session token/],
    ["catches unscored answers", (dir) => rmSync(join(dir, "results.json")), 1, /score the answers first/],
  ];
  for (const [name, change, code, pattern] of cases) {
    await t.test(name, async (t) => {
      const dir = temp(t);
      build(dir);
      change(dir);
      const result = await run(process.execPath, [script, dir]);
      assert.equal(result.code, code, result.out);
      assert.match(result.out, pattern);
    });
  }
  await t.test("catches a prompt reworded since the last run", async (t) => {
    const dir = temp(t);
    build(dir);
    write(join(dir, "before.md"), "| p01 | best lamp apps | best | category | en |\n");
    assert.match((await run(process.execPath, [script, dir, "--since", join(dir, "before.md")])).out, /p01 was reworded/);
  });
});

test("verify-live", async (t) => {
  const script = skill("growth/thulolab-seo/scripts/verify-live.mjs");
  const cases = [
    ["accepts a sound site", {}, [], 0, /live ok: 0 changed and 2 sampled/],
    ["finds the new sentence", {}, ["--expect", "/a=Fresh words & more"], 0, /1 changed/],
    ["catches an old page still served", {}, ["--expect", "/a=Tomorrow"], 1, /does not say "Tomorrow"/],
    ["catches a changed page missing from the sitemap", {}, ["--path", "/hidden"], 1, /hidden: is not in the sitemap/],
    ["catches noindex in a header", { header: "noindex" }, [], 1, /X-Robots-Tag/],
    ["catches noindex in the page", { meta: '<meta content="noindex" name="robots">' }, [], 1, /meta tag/],
    ["catches a wrong canonical", { canonical: "/other" }, [], 1, /canonical names/],
    ["catches a translation that is not published yet", { meta: '<link rel="alternate" hreflang="es" href="/es-later">' }, [], 1, /names a es version/],
    ["accepts a published translation", { meta: '<link rel="alternate" hreflang="es" href="/b">' }, [], 0, /live ok/],
    ["catches a page empty without JavaScript", { text: "" }, [], 1, /characters of text/],
    ["catches broken JSON-LD", { meta: '<script type="application/ld+json">{bad</script>' }, [], 1, /does not parse/],
    ["catches a blocked bot", { robots: "User-agent: GPTBot\nDisallow: /\n\nUser-agent: *\nAllow: /\n" }, [], 1, /blocks GPTBot/],
    ["accepts a bot the owner blocks", { robots: "User-agent: GPTBot\nDisallow: /\n" }, ["--blocked", "GPTBot"], 0, /live ok/],
    ["catches a missing page that answers 200", { missing: 200 }, [], 1, /404: an invented path answered 200/],
    ["fails on an empty sitemap", { empty: true }, [], 1, /0 pages to check/],
  ];
  await Promise.all(cases.map(([name, site, args, code, pattern]) => t.test(name, async (t) => {
    const server = createServer((request, response) => {
      const origin = `http://${request.headers.host}`;
      if (request.url === "/robots.txt") return response.end(`${site.robots ?? "User-agent: *\nAllow: /\n"}\nSitemap: ${origin}/sitemap.xml\n`);
      if (request.url === "/sitemap.xml") return response.end(`<urlset>${site.empty ? "" : ["/a", "/b"].map((path) => `<url><loc>${origin}${path}</loc></url>`).join("")}</urlset>`);
      if (!["/a", "/b", "/hidden"].includes(request.url)) { response.statusCode = site.missing ?? 404; return response.end("none"); }
      response.setHeader("content-type", "text/html");
      if (site.header) response.setHeader("x-robots-tag", site.header);
      response.end(`<title>Page</title>${site.meta ?? ""}<link rel="canonical" href="${origin}${site.canonical ?? request.url}"><h1>Page</h1><p>${site.text ?? `Fresh words &amp; more. ${"Plain text. ".repeat(40)}`}</p>`);
    });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    t.after(() => server.close());
    const result = await run(process.execPath, [script, `http://127.0.0.1:${server.address().port}`, "--every", "1", ...args]);
    assert.equal(result.code, code, result.out);
    assert.match(result.out, pattern);
  })));
});

test("check-handback", async (t) => {
  const script = skill("engineering/thulolab-verify/scripts/check-handback.sh");
  const git = (dir, ...args) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", ...args], { cwd: dir, encoding: "utf8", env: { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_SYSTEM: "/dev/null" } }).trim();
  const body = "Adds the lamp screen and its test. Checked on one simulator, with two green passes of the smoke suite.";
  const cases = [
    ["accepts a finished PR", {}, () => {}, 0, /ready: PR 7/],
    ["catches an uncommitted file", {}, (dir) => write(join(dir, "stray.txt"), "x"), 1, /uncommitted files/],
    ["catches unpushed work", { headRefOid: "0".repeat(40) }, () => {}, 1, /push first/],
    ["catches a tool hint in the body", { body: `hint: run this instead\n${body}` }, () => {}, 1, /hint line/],
    ["catches a dash in the body", { body: `${body} One \u2014 two.` }, () => {}, 1, /em or en dash/],
    ["catches a failing check", { statusCheckRollup: [{ name: "pack", status: "COMPLETED", conclusion: "FAILURE" }] }, () => {}, 1, /failing checks: pack/],
    ["catches a running check", { statusCheckRollup: [{ name: "pack", status: "IN_PROGRESS", conclusion: "" }] }, () => {}, 1, /still running: pack/],
    ["asks for smoke passes when Swift changed", {}, (dir) => rmSync(join(dir, ".logs/e2e-smoke-2.json")), 1, /no \.logs\/e2e-smoke-2\.json/],
    ["catches a smoke pass older than the commit", {}, (dir) => utimesSync(join(dir, ".logs/e2e-smoke-1.json"), 1000, 1000), 1, /older than the last commit/],
  ];
  await Promise.all(cases.map(([name, changes, change, code, pattern]) => t.test(name, async (t) => {
    const dir = temp(t);
    const bin = temp(t);
    git(dir, "init", "-q", "-b", "main");
    write(join(dir, ".gitignore"), ".logs/\n");
    write(join(dir, ".argent/e2e/smoke/smoke-a.yaml"), "name: a\n");
    git(dir, "add", ".gitignore", ".argent/e2e/smoke/smoke-a.yaml");
    git(dir, "commit", "-q", "-m", "one");
    git(dir, "update-ref", "refs/remotes/origin/main", "HEAD");
    git(dir, "switch", "-q", "-c", "feat/lamp");
    write(join(dir, "Lamp.swift"), "let lamp = 1\n");
    git(dir, "add", "Lamp.swift");
    git(dir, "commit", "-q", "-m", "two");
    for (const pass of [1, 2]) write(join(dir, `.logs/e2e-smoke-${pass}.json`), "{}");
    const pr = { state: "OPEN", headRefOid: git(dir, "rev-parse", "HEAD"), headRefName: "feat/lamp", baseRefName: "main", mergeable: "MERGEABLE", body, statusCheckRollup: [{ name: "pack", status: "COMPLETED", conclusion: "SUCCESS" }], ...changes };
    write(join(bin, "pr.json"), pr);
    write(join(bin, "gh"), `#!/bin/sh\ncat "${join(bin, "pr.json")}"\n`);
    chmodSync(join(bin, "gh"), 0o755);
    change(dir);
    const result = await run("sh", [script, "7"], { cwd: dir, env: { ...process.env, PATH: `${bin}:${process.env.PATH}` } });
    assert.equal(result.code, code, result.out);
    assert.match(result.out, pattern);
  })));
});

test("check-skills", async (t) => {
  const router = "skills/engineering/thulolab/SKILL.md";
  const edit = (dir, path, from, to) => {
    const file = join(dir, path);
    const text = readFileSync(file, "utf8");
    assert.ok(text.includes(from), `${path} should contain ${from}`);
    writeFileSync(file, text.replaceAll(from, to));
  };
  const cases = [
    ["accepts the pack", () => {}, 0, /pack ok/],
    ["checks only the current worktree", (dir) => {
      write(join(dir, ".claude/worktrees/other/.git"), "gitdir: elsewhere");
      write(join(dir, ".claude/worktrees/other/skills/growth/other/SKILL.md"), "another checkout");
    }, 0, /pack ok/],
    ["catches a skill the router dropped", (dir) => edit(dir, router, "thulolab-sound", "sounds"), 1, /router does not mention thulolab-sound/],
    ["catches a user-invoked skill without its slash", (dir) => edit(dir, router, "/thulolab-teardown", "thulolab-teardown"), 1, /write \/thulolab-teardown/],
    ["catches a page the router names that is gone", (dir) => edit(dir, router, "FLOWS.md", "NOFLOWS.md"), 1, /names NOFLOWS\.md/],
    ["catches a script no page tells the agent to run", (dir) => write(join(dir, "skills/growth/thulolab-seo/scripts/lonely.mjs"), "export {};\n"), 1, /lonely\.mjs: no page/],
    ["catches a call to a skill nobody ships", (dir) => edit(dir, "skills/engineering/thulolab-verify/SKILL.md", "Skill tool with `argent-create-e2e`", "Skill tool with `argent-create-flow`"), 1, /calls the skill argent-create-flow/],
    ["catches a skill missing from the README", (dir) => edit(dir, "README.md", "thulolab-sound", "sounds"), 1, /README does not list thulolab-sound/],
  ];
  await Promise.all(cases.map(([name, change, code, pattern]) => t.test(name, async (t) => {
    const dir = temp(t);
    for (const entry of ["skills", "scripts", "hooks", "README.md", "AGENTS.md", "PLAN.md", "CHANGELOG.md"]) cpSync(join(root, entry), join(dir, entry), { recursive: true });
    change(dir);
    const result = await run(process.execPath, [join(dir, "scripts/check-skills.mjs")], { cwd: dir });
    assert.equal(result.code, code, result.out);
    assert.match(result.out, pattern);
  })));
});

test("upstream-skills", async (t) => {
  const script = skill("engineering/thulolab-setup/scripts/upstream-skills.sh");
  const upstream = readFileSync(skill("engineering/thulolab-setup/UPSTREAM.md"), "utf8");
  const [matt, pstack] = [...upstream.matchAll(/^npx skills add \S+ --skill (.+) -y$/gm)].map(([, names]) => names.split(" "));
  const plugins = { "mattpocock-skills@market": matt, "pstack@market": pstack };
  const both = { "mattpocock-skills@market": true, "pstack@market": true };

  const build = (t, { supplied = plugins, enabled = both, project = {}, projectPath } = {}) => {
    const dir = temp(t);
    const repo = join(dir, "repo");
    const claude = join(dir, "claude");
    mkdirSync(repo);
    execFileSync("git", ["init", "-q", repo]);
    const entries = Object.entries(supplied).map(([plugin, names]) => {
      const installPath = join(dir, "cache", plugin);
      for (const name of names) write(join(installPath, "skills", name, "SKILL.md"), "skill");
      return [plugin, [projectPath ? { scope: "project", projectPath, installPath } : { scope: "user", installPath }]];
    });
    write(join(claude, "settings.json"), { enabledPlugins: enabled });
    write(join(claude, "plugins/installed_plugins.json"), { plugins: Object.fromEntries(entries) });
    write(join(repo, ".claude/settings.json"), { enabledPlugins: project });
    write(join(dir, "bin/npx"), `#!/bin/sh
echo "npx $*" >> "${join(dir, "calls")}"
shift 4
for name in "$@"; do [ "$name" = -y ] || { mkdir -p ".agents/skills/$name"; echo skill > ".agents/skills/$name/SKILL.md"; }; done
`);
    chmodSync(join(dir, "bin/npx"), 0o755);
    write(join(dir, "calls"), "");
    const env = { ...process.env, CLAUDE_CONFIG_DIR: claude, PATH: `${join(dir, "bin")}:${process.env.PATH}` };
    return { repo, go: (...flags) => run("sh", [script, ...flags], { cwd: repo, env }), calls: () => readFileSync(join(dir, "calls"), "utf8") };
  };
  const everything = `npx skills add mattpocock/skills --skill ${matt.join(" ")} -y\nnpx skills add cursor/plugins --skill ${pstack.join(" ")} -y\n`;

  const cases = [
    ["installs nothing when the plugins supply every skill", {}, [], ""],
    ["installs everything when no plugin is there", { supplied: {}, enabled: {} }, [], everything],
    ["installs everything when the plugins are installed but off", { enabled: {} }, [], everything],
    ["lets the project turn a plugin off", { project: { "pstack@market": false, "mattpocock-skills@market": false } }, [], everything],
    ["ignores a plugin installed for another project", { projectPath: "/somewhere/else" }, [], everything],
    ["installs only the skill the plugin lacks", { supplied: { ...plugins, "pstack@market": pstack.filter((name) => name !== "unslop") } }, [], "npx skills add cursor/plugins --skill unslop -y\n"],
    ["copies every skill when asked", {}, ["--copies"], everything],
    ["changes nothing on a dry run", { supplied: {}, enabled: {} }, ["--dry-run"], ""],
  ];
  await Promise.all(cases.map(([name, setup, flags, expected]) => t.test(name, async (t) => {
    const { go, calls } = build(t, setup);
    const result = await go(...flags);
    assert.equal(result.code, 0, result.out);
    assert.equal(calls(), expected);
  })));
  await t.test("installs nothing the second time", async (t) => {
    const { go, calls } = build(t, { supplied: {}, enabled: {} });
    await go();
    const again = await go();
    assert.equal(again.out.match(/nothing to install/g)?.length, 2, again.out);
    assert.equal(calls(), everything);
  });
  await t.test("names a copy the plugin has made spare and leaves it", async (t) => {
    const { repo, go } = build(t);
    write(join(repo, ".agents/skills/tdd/SKILL.md"), "skill");
    assert.match((await go()).out, /spare copies, the mattpocock-skills plugin supplies them: tdd\n/);
    assert.equal(readFileSync(join(repo, ".agents/skills/tdd/SKILL.md"), "utf8"), "skill");
  });
  await t.test("refuses an unknown flag", async (t) => assert.equal((await build(t).go("--copy")).code, 2));
});
