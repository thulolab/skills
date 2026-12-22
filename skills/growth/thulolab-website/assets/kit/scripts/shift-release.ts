import { readFileSync, writeFileSync } from "node:fs";
import { listArticles } from "../site/lib/release.ts";

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const EN_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const ES_MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

export function addDays(day: string, days: number): string {
  if (!ISO.test(day)) throw new Error("not a date: " + day);
  const d = new Date(day + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function updatedText(day: string, lang: string): string {
  const year = day.slice(0, 4), month = Number(day.slice(5, 7)), number = Number(day.slice(8, 10));
  return lang === "es" ? number + " de " + ES_MONTHS[month - 1] + " de " + year : number + " " + EN_MONTHS[month - 1] + " " + year;
}

export function shiftSchedule(root: string, from: string, days: number, dry = false): [file: string, published: string][] {
  if (!ISO.test(from)) throw new Error("not a date: " + from);
  const moved: [string, string][] = [];
  for (const article of listArticles(root)) {
    if (!ISO.test(article.published) || article.published < from) continue;
    const text = readFileSync(article.file, "utf8");
    let updatedChanged = false;
    let next = text.replace(/^(published|updated): (\d{4}-\d{2}-\d{2})$/gm, (whole, key: string, day: string) => {
      if (day < from) return whole;
      if (key === "updated") updatedChanged = true;
      return key + ": " + addDays(day, days);
    });
    if (updatedChanged) {
      const updated = /^updated: (\d{4}-\d{2}-\d{2})$/m.exec(next)?.[1];
      if (updated) next = next.replace(/^updated_text: .*$/m, "updated_text: " + updatedText(updated, article.lang));
    }
    if (next !== text) {
      if (!dry) writeFileSync(article.file, next);
      moved.push([article.file, addDays(article.published, days)]);
    }
  }
  return moved;
}

if (import.meta.main) {
  const arg = (name: string) => { const i = process.argv.indexOf(name); return i >= 0 ? process.argv[i + 1] : undefined; };
  const from = arg("--from"), days = Number(arg("--days"));
  if (!from || !ISO.test(from) || !Number.isInteger(days) || days === 0) {
    console.error("Usage: node scripts/shift-release.ts --from YYYY-MM-DD --days N [--dry-run]");
    process.exit(2);
  }
  const moved = shiftSchedule(process.cwd(), from, days, process.argv.includes("--dry-run"));
  console.log((process.argv.includes("--dry-run") ? "Would move " : "Moved ") + moved.length + " articles by " + days + " days.");
}
