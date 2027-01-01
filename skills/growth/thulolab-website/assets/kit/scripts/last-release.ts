import { lastWaiting, today } from "../site/lib/release.ts";

console.log(lastWaiting(process.cwd()) ?? today());
