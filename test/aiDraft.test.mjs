import assert from "node:assert/strict";
import test from "node:test";
import { draftFromAI, isBlankRecipeText, recipeTextForAI } from "../src/editor/aiDraft.ts";

const blank = {
  title: "",
  description: "",
  minutes: "",
  ingredients: [],
  tags: [],
  steps: [],
  cover: null,
};
const generated = {
  title: "Noodles",
  description: "",
  ingredients: [],
  minutes: null,
  tags: [],
  steps: [],
};
const localFile = {
  id: "local",
  url: "blob:preview",
  kind: "image",
  name: "onion.jpg",
  file: new Blob(["photo"]),
};
const savedVideo = { id: "saved", url: "/api/media/saved", kind: "video", name: "sauce.mp4" };
const original = {
  ...blank,
  cover: localFile,
  steps: [
    { key: "chop", title: "Chop onion", body: "", media: [localFile] },
    { key: "simmer", title: "", body: "", media: [savedVideo] },
    { key: "serve", title: "Serve", body: "", media: [] },
  ],
};

test("AI receives recipe text and source keys without media, files, or URLs", () => {
  assert.equal(isBlankRecipeText({ ...blank, cover: localFile }), true);
  assert.equal(isBlankRecipeText(original), false);
  const input = recipeTextForAI(original);
  assert.deepEqual(input.steps[1], { sourceKeys: ["simmer"], title: "", body: "" });
  assert.equal("cover" in input, false);
  assert.equal(JSON.stringify(input).includes(localFile.url), false);
});

test("merged, reordered and split steps keep each original attachment exactly once", () => {
  const draft = draftFromAI(
    original,
    {
      ...generated,
      steps: [
        { sourceKeys: ["serve"], title: "Prepare bowls", body: "" },
        { sourceKeys: ["simmer", "chop"], title: "Make sauce", body: "" },
        { sourceKeys: [], title: "Pour and serve", body: "" },
      ],
    },
    () => "split",
  );
  assert.deepEqual(
    draft.steps.map((row) => row.key),
    ["serve", "chop", "split"],
  );
  assert.equal(draft.cover, localFile);
  assert.equal(draft.steps[1].media[0], localFile);
  assert.equal(draft.steps[1].media[1], savedVideo);
  assert.deepEqual(draft.steps[2].media, []);
});

test("rejects missing, duplicated, unknown, or oversized step mappings", () => {
  const makeDraft = (draft, keys) =>
    draftFromAI(
      draft,
      {
        ...generated,
        steps: [{ title: "Make sauce", body: "", sourceKeys: keys }],
      },
      () => "new",
    );
  assert.throws(() => makeDraft(original, ["chop", "serve"]));
  assert.throws(() => makeDraft(original, ["chop", "simmer", "serve", "chop"]));
  assert.throws(() => makeDraft(original, ["chop", "simmer", "serve", "other"]));
  const full = {
    ...original,
    steps: [{ ...original.steps[0], media: Array(60).fill(localFile) }, original.steps[1]],
  };
  assert.throws(() => makeDraft(full, ["chop", "simmer"]));
});
