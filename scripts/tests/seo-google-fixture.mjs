import { createServer } from "node:http";
import { readFileSync } from "node:fs";

const [path] = process.argv.slice(2);
const DAY = 86400000;
const daysOf = (start, end) => Array.from({ length: (Date.parse(end) - Date.parse(start)) / DAY + 1 }, (_, i) => new Date(Date.parse(start) + i * DAY).toISOString().slice(0, 10));
const row = (keys, clicks, impressions) => ({ keys, clicks, impressions });

createServer((request, response) => {
  let body = "";
  request.on("data", (part) => { body += part; });
  request.on("end", () => {
    const asked = JSON.parse(body), { pages, out, refuse } = JSON.parse(readFileSync(path, "utf8"));
    const reply = (status, value) => { response.writeHead(status, { "content-type": "application/json" }); response.end(JSON.stringify(value)); };
    if (asked.inspectionUrl) {
      if (refuse) return reply(429, {});
      const gone = out.includes(asked.inspectionUrl);
      return reply(200, { inspectionResult: { indexStatusResult: { verdict: gone ? "NEUTRAL" : "PASS", coverageState: gone ? "Crawled - currently not indexed" : "Submitted and indexed", robotsTxtState: "ALLOWED", indexingState: "INDEXING_ALLOWED", pageFetchState: "SUCCESSFUL" } } });
    }
    const days = daysOf(asked.startDate, asked.endDate), [by] = asked.dimensions ?? [];
    const rows = { date: days.map((day) => row([day], 21, 420)), page: pages.map((url) => row([url], (days.length * 21) / pages.length, (days.length * 420) / pages.length)), query: [row(["calm"], 1, 2)] };
    reply(200, { rows: asked.startRow ? [] : by ? rows[by] ?? [] : [row([], days.length * 21, days.length * 420)], responseAggregationType: "byProperty" });
  });
}).listen(0, "127.0.0.1", function ready() { console.log(this.address().port); });
