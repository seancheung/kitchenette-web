import assert from "node:assert/strict";
import test from "node:test";
import { parseRecipeOrdering, sortFields } from "../src/lib/librarySort.ts";

test("restores every supported sort field and direction", () => {
  for (const sort of sortFields) {
    for (const order of ["asc", "desc"]) {
      assert.deepEqual(parseRecipeOrdering(`${sort}:${order}`), { sort, order });
    }
  }
});

test("starts with the most recently updated recipes when the preference is missing or invalid", () => {
  for (const value of [null, "", "name", "name:asc:extra", "name:unknown", "unknown:asc"]) {
    assert.deepEqual(parseRecipeOrdering(value), { sort: "updatedAt", order: "desc" });
  }
});
