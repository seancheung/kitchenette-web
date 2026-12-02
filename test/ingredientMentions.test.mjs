import assert from "node:assert/strict";
import test from "node:test";
import { createIngredientMatcher } from "../src/lib/ingredientMentions.ts";

test("matches adjacent Han names, preferring the longest name at each position", () => {
  const oil = "\u6cb9";
  const scallionOil = "\u8471\u6cb9";
  const matcher = createIngredientMatcher([oil, scallionOil, scallionOil]);
  const text = `\u5012\u5165${scallionOil}${oil}`;
  assert.deepEqual(matcher(text), [
    { start: 2, end: 4 },
    { start: 4, end: 5 },
  ]);
});

test("matches whole English words case-insensitively and preserves source offsets", () => {
  const matcher = createIngredientMatcher([" oil ", "olive oil", "olive"]);
  const text = "🥣 Boil OLIVE OIL.\nOil olives; olive oils.";
  const matches = matcher(text);
  assert.equal(text.slice(matches[0].start, matches[0].end), "OLIVE OIL");
  assert.deepEqual(
    matches.map(({ start, end }) => text.slice(start, end)),
    ["OLIVE OIL", "Oil", "olive"],
  );
  assert.deepEqual(matcher("Oil"), [{ start: 0, end: 3 }]);
});

test("treats punctuation as literal text and skips empty ingredient names", () => {
  const matcher = createIngredientMatcher(["", "  ", "spice (2+)", "1.5% milk"]);
  const text = "Add spice (2+) and 1.5% milk. Skip spice 22 and 1x5% milk.";
  assert.deepEqual(
    matcher(text).map(({ start, end }) => text.slice(start, end)),
    ["spice (2+)", "1.5% milk"],
  );
  assert.deepEqual(createIngredientMatcher(["", "  "])(text), []);
  assert.deepEqual(matcher(""), []);
});
