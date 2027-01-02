import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const ROOT = join(import.meta.dirname, "../.."), OUTPUTS = join(ROOT, "verification/seo/outputs");
const KIT = "skills/growth/thulolab-website/assets/kit/";

const outputs = readdirSync(OUTPUTS).flatMap((name) => JSON.parse(readFileSync(join(OUTPUTS, name), "utf8")).outputs);
export const edit = (path, change) => { const value = JSON.parse(readFileSync(path, "utf8")); writeFileSync(path, JSON.stringify(change(value) ?? value)); };

export function accept(id, { site, env, ...names }) {
  const { command } = outputs.find((entry) => entry.id === id).acceptance, inSite = command.includes(KIT);
  const [program, ...args] = command.replace(inSite ? KIT : "", "").split(" ").map((word) => word.replace(/<([^>]+)>/g, (_, name) => names[name] ?? (name === "site" ? site : assert.fail(`${id} has no value for <${name}>`))));
  const clean = { ...process.env, ...(site ? { SITE_CACHE: join(site, "../cache") } : {}), ...env };
  for (const name of ["SITE_CONFIG_FILE", "NODE_TEST_CONTEXT", "CI", "WORKERS_CI"]) delete clean[name];
  const { status, stdout, stderr } = spawnSync(program, args, { cwd: inSite ? site : ROOT, encoding: "utf8", env: clean, maxBuffer: 1 << 28 });
  return { code: status, out: stdout + stderr };
}

export function plant(id, name, make) {
  test(`${id} is refused by its own command: ${name}`, async (t) => {
    const { spoil, says, ...where } = await make(t), sound = accept(id, where);
    assert.equal(sound.code, 0, sound.out);
    await spoil();
    const { code, out } = accept(id, where);
    assert.ok(code > 0, out);
    assert.match(out, says);
  });
}
