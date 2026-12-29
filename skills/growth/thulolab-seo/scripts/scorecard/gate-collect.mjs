import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { envelope, missing, reason } from "./contract.mjs";
import { digest, InvalidData, plural, readJson, redactText, Unavailable } from "./util.mjs";

export const EVIDENCE_SCHEMA = 1;
const MINUTES = 45;
const BASELINES = ["seo/baseline.json", "seo/content-baseline.json", "seo/published-urls.txt"];

function step(site, args, say) {
  return new Promise((done, fail) => {
    const child = spawn(process.execPath, args, { cwd: site, stdio: ["ignore", "pipe", "pipe"] });
    const out = [];
    const errors = [];
    const finish = (code, signal) => { clearTimeout(timer); say(`${args[0]} ended with ${code ?? signal}`); done({ code, signal, out: Buffer.concat(out).toString("utf8"), errors: Buffer.concat(errors).toString("utf8") }); };
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      setTimeout(() => { finish(null, "SIGKILL"); child.stdout.destroy(); child.stderr.destroy(); }, 1000).unref();
    }, MINUTES * 60000);
    child.stdout.on("data", (c) => out.push(c));
    child.stderr.on("data", (c) => errors.push(c));
    child.on("error", (e) => { clearTimeout(timer); fail(new Unavailable("spawn", `${args[0]} did not start: ${e.code}`, "Check the Node installation.")); });
    child.on("close", finish);
  });
}
const lastLines = (r) => redactText((r.errors.trim() || r.out.trim()).split("\n").slice(-4).join(" / ")).slice(0, 400);

export function validateEvidence(e, { config, run, output, startedAt }) {
  const bad = (text) => { throw new InvalidData(`gate evidence: ${text}`); };
  if (!e || e.schema !== EVIDENCE_SCHEMA) bad(`has schema ${e?.schema}, this version reads ${EVIDENCE_SCHEMA}. Update the website kit and this skill together`);
  if (e.run !== run) bad(`belongs to run ${JSON.stringify(e.run)}, not ${run}`);
  if (Date.parse(e.startedAt) < Date.parse(startedAt) - 1000) bad("is older than this run");
  if (!config.origins.includes(e.build.origin)) bad(`was built for ${e.build.origin}, the config has ${config.origins.join(", ")}`);
  if (!e.build.output || e.build.output !== output) bad("describes another build than the one just made");
  if (!e.buildUnchanged) bad("the build changed while the gate ran");
  const m = e.mode;
  if (m.scoped) bad("covers only changed files");
  if (m.rules.length) bad(`ran only ${m.rules.join(", ")}`);
  if (m.skipManual) bad("skipped the manual groups");
  if (m.noBaseline) bad("ignored the baseline");
  if (!m.withExt || !e.external.length) bad("left out the external checks");
  if (!e.routes.length) bad("has no pages");
  const ids = new Set(e.findings.map((f) => f.id)), units = new Set(e.units.map((u) => u.id)), routes = new Set(e.routes.map((r) => r.route));
  if (ids.size !== e.findings.length) bad("two findings share an id");
  if (units.size !== e.units.length) bad("a check is listed twice");
  if (routes.size !== e.routes.length) bad("a page is listed twice");
  for (const u of e.units) {
    const eligible = new Set(u.eligible), skipped = Object.values(u.skipped).flat();
    for (const i of [...u.eligible, ...skipped]) if (!e.routes[i]) bad(`${u.id} names a page that is not listed`);
    if (u.evaluated.some((i) => !eligible.has(i))) bad(`${u.id} tested a page it does not apply to`);
    if (skipped.some((i) => eligible.has(i))) bad(`${u.id} skipped a page it applies to`);
  }
  return e;
}

export async function collectGate({ config, site, now, run, say }) {
  const basis = { source: "gate", site: config.site, provider: "website-kit", scope: "full", collectedAt: now };
  const need = ["scripts/build-identity.ts", "scripts/build.mjs", "scripts/check-seo.ts"].filter((f) => !existsSync(join(site, f)));
  if (need.length) return missing(basis, "unavailable", [reason("old-kit", `the site has no ${need.join(", ")}`, "Run node <thulolab-website>/scripts/install.mjs <site> to upgrade the kit.")]);
  const folder = mkdtempSync(join(tmpdir(), "scorecard-gate-"));
  const guard = () => digest(BASELINES.map((f) => (existsSync(join(site, f)) ? readFileSync(join(site, f), "utf8") : null)));
  const kept = guard(), startedAt = new Date().toISOString();
  try {
    const built = await step(site, ["scripts/build.mjs"], say);
    if (built.code !== 0) throw new Unavailable("build-failed", `the build ended with ${built.code ?? built.signal}: ${lastLines(built)}`, "Run node scripts/build.mjs in the site and fix what it names.");
    const seen = await step(site, ["scripts/build-identity.ts"], say);
    if (seen.code !== 0) throw new Unavailable("no-identity", `the build could not be identified: ${lastLines(seen)}`, "Run node scripts/build-identity.ts in the site.");
    const { output } = JSON.parse(seen.out);
    const path = join(folder, "gate.json");
    const gate = await step(site, ["scripts/check-seo.ts", "--with-ext", "--json", path, "--run-id", run], say);
    if (!existsSync(path) || ![0, 1].includes(gate.code)) throw new Unavailable("gate-crashed", `the gate ended with ${gate.code ?? gate.signal} and wrote no report: ${lastLines(gate)}`, "Run node scripts/check-seo.ts --with-ext in the site.");
    const { failing, debt, warns, evidence } = readJson(path, "the gate report");
    if (!evidence) throw new Unavailable("old-kit", "the gate report has no evidence", "Upgrade the website kit.");
    validateEvidence(evidence, { config, run, output, startedAt });
    if (guard() !== kept) throw new InvalidData("a baseline file changed during the run");
    const reasons = [];
    for (const x of evidence.external.filter((x) => !["pass", "violations"].includes(x.outcome))) reasons.push(reason("external-" + x.outcome, `${x.name} did not finish: ${x.outcome}`, `Run ${x.name} in the site and read its output.`));
    const crashed = evidence.units.filter((u) => u.crashes.length);
    if (crashed.length) reasons.push(reason("check-crashed", `${plural(crashed.length, "check")} could not test every page: ${crashed.slice(0, 3).map((u) => u.id).join(", ")}`, `Run ${crashed[0].verify} and fix the error it names.`));
    if (evidence.registry.problems.length) reasons.push(reason("registry", `the check list has faults: ${evidence.registry.problems[0]}`, "Fix scripts/lib/seo/units.ts in the kit."));
    const { run: _run, startedAt: _started, finishedAt: _finished, ...facts } = evidence;
    const rows = { ...facts, verdict: gate.code === 0 ? "PASS" : "FAIL", totals: { failing: failing.length, debt: debt.length, warns: warns.length } };
    return envelope({ ...basis, observedAt: evidence.finishedAt, method: "full gate with external checks", status: reasons.length ? "partial" : "complete", reasons, rows });
  } catch (error) {
    if (error instanceof Unavailable) return missing(basis, "unavailable", [reason(error.code, error.message, error.recovery)]);
    if (error instanceof InvalidData) return missing(basis, "invalid", [reason("rejected", error.message, "Run the scorecard again with no other build or gate in progress.")]);
    throw error;
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}
