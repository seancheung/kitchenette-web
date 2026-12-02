import assert from "node:assert/strict";
import test from "node:test";
import { reader } from "../src/i18n/reader.ts";
import { recipeMarkdown } from "../src/lib/recipeMarkdown.ts";

const recipe = {
  title: "Soup [quick]",
  description: "Keep warm.\nServe <hot>.",
  tags: ["One pot", "Winter"],
  minutes: 15,
  cover: { id: "cover", kind: "image", name: "soup.jpg" },
  ingredients: [
    { name: "Carrots", amount: "1/2", unit: "kg" },
    { name: "Salt", amount: "to taste", unit: "" },
    { name: "Water", amount: "", unit: "" },
  ],
  steps: [
    {
      title: "Boil",
      body: "1. Boil gently\n- Stir",
      media: [{ id: "photo", kind: "image", name: "Step [1].jpg" }],
    },
    { title: "", body: "Serve warm.", media: [{ id: "video", kind: "video", name: "Stir.mp4" }] },
  ],
};

test("copies recipe text and original quantities while omitting the cover, step photo and video", () => {
  const markup = recipeMarkdown(recipe, reader.en);
  assert.equal(
    markup,
    [
      "# Soup \\[quick\\]",
      "Keep warm.  \nServe \\<hot\\>.",
      "**Tags** One pot, Winter",
      "15 min",
      "## Ingredients",
      "- Carrots — 1/2 kg\n- Salt — to taste\n- Water",
      "## Method",
      "### Step 1 · Boil",
      "1\\. Boil gently  \n\\- Stir",
      "### Step 2",
      "Serve warm.",
    ].join("\n\n"),
  );
});

test("uses translated headings and omits missing optional sections", () => {
  const copy = reader["zh-CN"];
  const partial = {
    ...recipe,
    tags: [],
    minutes: null,
    cover: null,
    description: "",
    ingredients: [],
  };
  const markup = recipeMarkdown(partial, copy);
  assert.ok(markup.includes(`## ${copy.steps}\n\n### ${copy.step(1)}`));
  assert.ok(!markup.includes(copy.ingredients));
  assert.equal(recipeMarkdown({ ...partial, steps: [] }, copy), "# Soup \\[quick\\]");
});
