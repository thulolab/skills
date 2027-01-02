import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const source = join(import.meta.dirname, "../../skills/growth/thulolab-seo/scripts");
const SPLIT = "https://site.example/a#more,3,60,9\n";
const faults = {
  "no change": ["", "", 0],
  "50 impressions counted as low data": ["impressions < 50", "impressions <= 50", "SEO-OPP-001"],
  "one click allowed into a title test": ["clicks == 0 and position <= 20", "clicks <= 1 and position <= 20", "SEO-OPP-003"],
  "position 20 left out": ["clicks == 0 and position <= 20", "clicks == 0 and position < 20", "SEO-OPP-001"],
  "low-data pages left out": ["print(json.dumps(", 'pages = [page for page in pages if page["action"] != "low-data"]\nprint(json.dumps(', "SEO-OPP-004"],
  "fewest impressions first": ['-p["impressions"]', 'p["impressions"]', "SEO-OPP-006"],
  "no change, with a split page": ["", "", 0, SPLIT],
  "the rows of a split page kept apart": ['setdefault(row["page"], [])', 'setdefault(row["url"], [])', "SEO-OPP-005", SPLIT],
  "the second address of a page left out": ['setdefault(row["page"], []).append(row)', 'setdefault(row["page"], [row])', "SEO-OPP-005", SPLIT],
  "the position of the first address taken": ['weighed / impressions if impressions else group[0]["position"]', 'group[0]["position"]', "SEO-OPP-005", SPLIT],
  "positions counted alike": ['sum(row["impressions"] * row["position"] for row in group)', 'sum(row["position"] for row in group) * impressions / len(group)', "SEO-OPP-005", SPLIT],
  "a page judged before its rows are added up": ["[classify(page) for page in joined(found)]", '[{**classify(page), "action": classify(next(row for row in found if row["url"] == page["addresses"][0]))["action"]} for page in joined(found)]', "SEO-OPP-003", SPLIT],
  "www let through beside the bare host": ["if mixed:", "if False:", "SEO-OPP-010", "https://www.site.example/e,0,60,9\n"],
  "a period that starts a day late": ["start=str(dates[0])", "start=str(dates[1])", "SEO-OPP-009"],
};

for (const [name, [find, replace, property, more = ""]] of Object.entries(faults)) {
  test(`opportunities.py with ${name}: ${property || "certified"}`, () => {
    const dir = mkdtempSync(join(tmpdir(), "seo-producer-"));
    try {
      const scripts = join(dir, "scripts"), producer = join(scripts, "opportunities.py");
      cpSync(source, scripts, { recursive: true });
      const text = readFileSync(producer, "utf8");
      if (find) assert.equal(text.split(find).length, 2, "the planted fault must fit exactly one place");
      writeFileSync(producer, text.replace(find, () => replace));
      writeFileSync(join(dir, "Pages.csv"), "Top pages,Clicks,Impressions,Position\nhttps://site.example/a,0,50,20\nhttps://site.example/b,1,90,20\nhttps://site.example/c,0,70,9\nhttps://site.example/d,0,10,9\n" + more);
      writeFileSync(join(dir, "Dates.csv"), "Date\n" + Array.from({ length: 28 }, (_, index) => "2024-02-" + String(index + 1).padStart(2, "0")).join("\n") + "\n");
      const made = spawnSync("python3", ["-I", producer, join(dir, "Pages.csv"), join(dir, "Dates.csv")], { encoding: "utf8" });
      assert.equal(made.status, 0, made.stderr);
      writeFileSync(join(dir, "opportunities.json"), made.stdout);
      const answer = spawnSync(process.execPath, [join(scripts, "certify.mjs"), "issue", "--kind", "opportunities", "--bundle", dir, "--site", "site.example", "--run", "r1"], { encoding: "utf8" });
      assert.equal(answer.status, property ? 1 : 0, answer.stderr);
      if (property) assert.match(answer.stderr, new RegExp(`FAIL ${property}`));
    } finally {
      rmSync(dir, { recursive: true });
    }
  });
}
