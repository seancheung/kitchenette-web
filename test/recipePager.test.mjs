import assert from "node:assert/strict";
import test from "node:test";
import { createRecipePager } from "../src/lib/recipePager.ts";

function deferred() {
  let resolve;
  const promise = new Promise((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

test("coalesces overlapping loads and appends each recipe once in server order", async () => {
  const first = deferred();
  const cursors = [];
  let feed;
  const pager = createRecipePager(
    null,
    async (cursor) => {
      cursors.push(cursor);
      if (!cursor) return first.promise;
      return { items: [{ id: "c" }, { id: "b" }, { id: "d" }], nextCursor: null };
    },
    (value) => {
      feed = value;
    },
  );
  const loading = pager.load();
  await pager.load();
  assert.deepEqual(cursors, [null]);
  first.resolve({ items: [{ id: "a" }, { id: "b" }], nextCursor: "page-2" });
  await loading;
  await pager.load();
  await pager.load();
  assert.deepEqual(cursors, [null, "page-2"]);
  assert.deepEqual(feed, {
    status: "ready",
    page: { items: [{ id: "a" }, { id: "b" }, { id: "c" }, { id: "d" }], nextCursor: null },
  });
});

test("keeps restored cards on failure and retries using the same cursor", async () => {
  const initialPage = { items: [{ id: "a" }], nextCursor: "page-2" };
  const cursors = [];
  let feed;
  const pager = createRecipePager(
    initialPage,
    async (cursor) => {
      cursors.push(cursor);
      if (cursors.length === 1) throw new Error("Offline");
      return { items: [{ id: "b" }], nextCursor: null };
    },
    (value) => {
      feed = value;
    },
  );
  await pager.load();
  assert.deepEqual(feed, { status: "error", page: initialPage });
  await pager.load();
  assert.deepEqual(cursors, ["page-2", "page-2"]);
  assert.deepEqual(feed.page.items, [{ id: "a" }, { id: "b" }]);
});

test("cancels in-flight work and ignores late pages after a filter change", async () => {
  const response = deferred();
  const states = [];
  let signal;
  const pager = createRecipePager(
    null,
    (_cursor, requestSignal) => {
      signal = requestSignal;
      return response.promise;
    },
    (value) => states.push(value.status),
  );
  const loading = pager.load();
  pager.cancel();
  response.resolve({ items: [{ id: "old" }], nextCursor: null });
  await loading;
  await pager.load();
  assert.equal(signal.aborted, true);
  assert.deepEqual(states, ["loading"]);
});
