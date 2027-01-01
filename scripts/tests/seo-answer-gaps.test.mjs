import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { edit } from "./answer-fixture.mjs";
import { NOW, audit, buyer, certify, first, ok, refused, silence } from "./seo-answer-audits.mjs";

const broken = {
  "buyer prompts that nobody asked": ["SEO-AEO-013", (h) => silence(h, buyer)],
};

for (const [name, [property, harm]] of Object.entries(broken)) {
  test(`${name} is refused by ${property}, before and after certification`, () => {
    const h = audit();
    ok(h.produce());
    harm(h);
    refused(h.check(), 1, new RegExp(`FAIL ${property}`));
    refused(h.issue(), 1, new RegExp(`FAIL ${property}`));
  });
}

test("a prompt without an answer is UNKNOWN by name, and no answer to any buyer prompt is refused", () => {
  const h = audit((h) => silence(h, ({ prompt }) => ["p01", "p12"].includes(prompt))), made = h.produce();
  ok(made);
  assert.match(made.stdout, /9 of 10 buyer prompts answered on chatgpt\nUNKNOWN without a first answer: chatgpt p01, p12/);
  assert.match(certify("explain", "--bundle", join(h.dir, NOW)).stdout, /9 of 10 buyer prompts answered on chatgpt[\s\S]*UNKNOWN without a first answer: chatgpt p01, p12/);
  assert.deepEqual(JSON.parse(readFileSync(h.at("answer-audit.json"), "utf8")).unanswered, [{ engine: "chatgpt", prompt: "p01" }, { engine: "chatgpt", prompt: "p12" }]);
  edit(h.at("answer-audit.json"), (r) => { r.unanswered.shift(); });
  refused(h.check(), 1, /FAIL SEO-AEO-013/);
  refused(audit((h) => silence(h, buyer)).produce(), 1, /no buyer prompt has a first answer/);
});
