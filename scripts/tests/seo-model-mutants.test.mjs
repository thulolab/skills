import test from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { checkingOnly, openRegistry } from "../seo-registry.mjs";

const { areas, entryOf, mutantsOf, read } = openRegistry(join(import.meta.dirname, "../.."));
const planted = areas().flatMap((area) => {
  const entry = entryOf(area);
  return mutantsOf(entry).flatMap((mutant) => (entry.models ?? []).filter(({ spec }) => spec === mutant.file).slice(0, 1).map((model) => ({ area, mutant, model })));
});

test("the run of a broken model checks the one rule it guards, in the same world", () => {
  assert.ok(planted.length >= 30, `${planted.length} broken models`);
  for (const { area, mutant, model } of planted) {
    const whole = read(model.config), one = checkingOnly(whole, mutant.caughtBy), named = model.rules.filter((rule) => one.split(/\s+/).includes(rule));
    assert.deepEqual(named, [mutant.caughtBy], `${area} ${mutant.id}`);
    assert.equal(one.split(/^(?:INVARIANTS|PROPERTIES)$/m)[0], whole.split(/^(?:INVARIANTS|PROPERTIES)$/m)[0]);
  }
});

test("a promise about time stays a promise about time, and an unknown rule is refused", () => {
  const config = "SPECIFICATION Spec\nINVARIANTS\n  One\n  Two\nPROPERTIES\n  Later\n";
  assert.equal(checkingOnly(config, "Two"), "SPECIFICATION Spec\nINVARIANTS\n  Two\n");
  assert.equal(checkingOnly(config, "Later"), "SPECIFICATION Spec\nPROPERTIES\n  Later\n");
  assert.throws(() => checkingOnly(config, "Three"), /no model checks the rule Three/);
});
