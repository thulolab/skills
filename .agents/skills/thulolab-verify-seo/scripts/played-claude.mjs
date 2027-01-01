#!/usr/bin/env node
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const asked = process.env.PLAYED_LOG;
writeFileSync(join(asked, String(readdirSync(asked).length + 1)), JSON.stringify({ args: process.argv.slice(2), input: readFileSync(0, "utf8") }));
const text = "This played answer compares several focus apps and says what each one does well, with prices and limits for each of them. ".repeat(3);
const events = [
  { type: "system", model: "played" },
  { type: "assistant", message: { content: [{ type: "tool_use", id: "t1", name: "WebSearch", input: { query: "q" } }] } },
  { type: "user", message: { content: [{ type: "tool_result", tool_use_id: "t1", content: "https://example.test/calm/" }] } },
  { type: "result", subtype: "success", is_error: false, result: text, total_cost_usd: 0.1 },
];
if (process.env.PLAYED_FAULT === "cut") process.exit(1);
for (const event of events) console.log(JSON.stringify(event));
