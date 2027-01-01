import { lastWaiting, reviewNote, today } from "../site/lib/release.ts";

console.error(reviewNote());
console.log(lastWaiting(process.cwd()) ?? today());
