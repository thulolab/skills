import { lastWaiting, reviewNote, today } from "../site/lib/release.ts";

const asked = process.argv.slice(2), root = process.cwd();
if (asked.length && (asked.length > 1 || asked[0] !== "--certify")) {
  console.error("usage: node scripts/last-release.ts [--certify]");
  process.exit(2);
}
console.error(reviewNote());
const last = lastWaiting(root) ?? today();
const code = asked.length ? (await import("./lib/release-record.ts")).certifyRelease(root) : 0;
if (code) process.exit(code);
console.log(last);
