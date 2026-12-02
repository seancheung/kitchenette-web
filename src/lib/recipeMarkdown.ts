import type { ReaderCopy } from "../i18n/reader";
import type { Recipe } from "./api";

function inline(text: string) {
  return text
    .trim()
    .replace(/[\r\n]+/g, " ")
    .replace(/[\\`*_~[\]<>|#&]/g, "\\$&");
}

function paragraphs(text: string) {
  return text
    .trim()
    .split(/\r\n?|\n/)
    .map((line) =>
      inline(line)
        .replace(/^([-+=])/, "\\$1")
        .replace(/^(\d{1,9})([.)])(?=\s)/, "$1\\$2"),
    )
    .join("  \n");
}

export function recipeMarkdown(recipe: Recipe, copy: ReaderCopy) {
  const blocks = [`# ${inline(recipe.title)}`];
  if (recipe.description) blocks.push(paragraphs(recipe.description));
  if (recipe.tags.length) blocks.push(copy.markdownTags(recipe.tags.map(inline)));
  if (recipe.minutes !== null) blocks.push(copy.minutes(recipe.minutes));
  if (recipe.ingredients.length) {
    blocks.push(`## ${copy.ingredients}`);
    blocks.push(
      recipe.ingredients
        .map(({ name, amount, unit }) => {
          const quantity = [inline(amount), inline(unit)].filter(Boolean).join(" ");
          return quantity ? `- ${inline(name)} — ${quantity}` : `- ${inline(name)}`;
        })
        .join("\n"),
    );
  }
  if (recipe.steps.length) blocks.push(`## ${copy.steps}`);
  for (const [index, step] of recipe.steps.entries()) {
    const label = copy.step(index + 1);
    blocks.push(step.title ? `### ${label} · ${inline(step.title)}` : `### ${label}`);
    if (step.body) blocks.push(paragraphs(step.body));
  }
  return blocks.join("\n\n");
}

export async function copyMarkdown(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return;
  } catch {
    // Local HTTP servers and some browsers only support the selection-based clipboard API.
  }
  const previousFocus = document.activeElement;
  const field = document.createElement("textarea");
  field.value = text;
  field.readOnly = true;
  field.tabIndex = -1;
  field.className = "fixed start-0 top-0 size-px opacity-0";
  document.body.append(field);
  try {
    field.focus({ preventScroll: true });
    field.select();
    if (!document.execCommand("copy")) throw new Error("Clipboard unavailable");
  } finally {
    field.remove();
    if (previousFocus instanceof HTMLElement) previousFocus.focus({ preventScroll: true });
  }
}
