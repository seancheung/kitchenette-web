import type { AIRecipe } from "../lib/ai";
import type { Draft, StepRow } from "./draft";

function hasStepContent(step: StepRow) {
  return Boolean(step.title.trim() || step.body.trim() || step.media.length);
}

export function isBlankRecipeText(draft: Draft) {
  return !(
    draft.title.trim() ||
    draft.description.trim() ||
    draft.minutes.trim() ||
    draft.tags.length ||
    draft.ingredients.some((row) => row.name.trim() || row.amount.trim() || row.unit.trim()) ||
    draft.steps.some(hasStepContent)
  );
}

export function recipeTextForAI(draft: Draft): AIRecipe {
  return {
    title: draft.title,
    description: draft.description,
    tags: draft.tags,
    minutes: draft.minutes.trim() ? Number(draft.minutes) : null,
    ingredients: draft.ingredients
      .filter((row) => row.name.trim())
      .map(({ name, amount, unit }) => ({
        name,
        amount,
        unit,
      })),
    steps: draft.steps
      .filter(hasStepContent)
      .map(({ key, title, body }) => ({ sourceKeys: [key], title, body })),
  };
}

export function draftFromAI(original: Draft, result: AIRecipe, makeKey: () => string): Draft {
  const remaining = new Map(
    original.steps.filter(hasStepContent).map((step, index) => [step.key, { step, index }]),
  );
  const steps = result.steps.map(({ sourceKeys, title, body }) => {
    const sources = sourceKeys
      .map((key) => {
        const source = remaining.get(key);
        if (!source) throw new Error("Unexpected step reference");
        remaining.delete(key);
        return source;
      })
      .sort((a, b) => a.index - b.index);
    const media = sources.flatMap(({ step }) => step.media);
    if (media.length > 60) throw new Error("Too many merged attachments");
    return { key: sources[0]?.step.key ?? makeKey(), title, body, media };
  });
  if (remaining.size) throw new Error("Missing original step");
  return {
    ...original,
    title: result.title,
    description: result.description,
    minutes: result.minutes?.toString() ?? "",
    tags: result.tags,
    ingredients: result.ingredients.map((row) => ({ ...row, key: makeKey() })),
    steps,
  };
}
