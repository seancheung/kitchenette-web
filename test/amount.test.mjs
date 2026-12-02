import assert from "node:assert/strict";
import test from "node:test";
import { parseAmount, scaleAmount } from "../src/lib/amount.ts";

test("scales decimal, mixed and fractional quantities from the saved amount", () => {
  for (const [input, multiplier, expected] of [
    ["200", 1.5, "300"],
    ["0.25", 2, "0.5"],
    ["1 1/2", 2, "3"],
    ["1½", 0.5, "0.75"],
    ["1/3", 3, "1"],
    ["0", 2, "0"],
  ]) {
    assert.equal(scaleAmount(input, multiplier), expected);
  }
});

test("keeps descriptive amounts and original notation intact", () => {
  for (const input of ["to taste", "a pinch", "", "1/0"]) {
    assert.equal(parseAmount(input), null);
    assert.equal(scaleAmount(input, 1.5), input);
  }
  assert.equal(scaleAmount("1/2", 1), "1/2");
});
