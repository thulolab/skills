import { spawnSync } from "node:child_process";

const files = process.argv.slice(2);
if (!files.length) {
  console.error("usage: node scripts/test-without-skips.mjs <test file> [more]");
  process.exit(2);
}
const { status, stdout, stderr } = spawnSync(process.execPath, ["--test", "--test-reporter=tap", ...files], { encoding: "utf8", maxBuffer: 1 << 26 });
process.stdout.write(stdout);
process.stderr.write(stderr);
const count = (name) => Number(stdout.match(new RegExp(`^# ${name} (\\d+)$`, "m"))?.[1]);
if (status !== 0) process.exit(1);
if (!(count("pass") > 0) || count("skipped") !== 0 || count("todo") !== 0) {
  console.error(`${count("pass")} passed and ${count("skipped")} were skipped. A skipped journey proves nothing, so this run does not count. Set CHROME to an installed Chrome`);
  process.exit(1);
}
