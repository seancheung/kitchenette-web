import { parseAmount } from "../lib/amount";
import { api, type Media, type Recipe, type RecipeInput } from "../lib/api";

export type Attachment = Media & { file?: File; draftKey?: string };
export type CachedUpload = { media: Media; attached: boolean };

export function releaseUnusedUploads(cache: Map<File, CachedUpload>, keep?: Set<File>) {
  for (const [file, upload] of cache) {
    if (keep?.has(file)) continue;
    cache.delete(file);
    if (!upload.attached) void api.discardUpload(upload.media.id).catch(() => {});
  }
}
type Ingredient = RecipeInput["ingredients"][number];
export type IngredientRow = Ingredient & { key: string };
export type StepRow = { key: string; title: string; body: string; media: Attachment[] };
export type Draft = {
  title: string;
  description: string;
  minutes: string;
  tags: string[];
  cover: Attachment | null;
  ingredients: IngredientRow[];
  steps: StepRow[];
};

let nextKey = 0;
export function localKey() {
  return `draft-${++nextKey}`;
}

export function ingredientRow(item?: Ingredient): IngredientRow {
  return { key: localKey(), name: "", amount: "", unit: "", ...item };
}

export function stepRow(step?: RecipeInput["steps"][number]): StepRow {
  return {
    key: localKey(),
    title: step?.title ?? "",
    body: step?.body ?? "",
    media: step?.media.map((media) => ({ ...media, draftKey: localKey() })) ?? [],
  };
}

export function toDraft(recipe?: Recipe): Draft {
  return {
    title: recipe?.title ?? "",
    description: recipe?.description ?? "",
    minutes: recipe?.minutes?.toString() ?? "",
    tags: recipe?.tags ?? [],
    cover: recipe?.cover ?? null,
    ingredients: recipe ? recipe.ingredients.map(ingredientRow) : [ingredientRow()],
    steps: recipe ? recipe.steps.map(stepRow) : [stepRow()],
  };
}

export const imageAccept = ".jpg,.jpeg,.png,.webp,.gif,image/jpeg,image/png,image/webp,image/gif";
export const mediaAccept = `${imageAccept},.mp4,.mov,.webm,video/mp4,video/quicktime,video/webm`;

export function fileKind(file: File): Media["kind"] | null {
  const extension = file.name.toLowerCase().split(".").pop();
  if (/^image\/(jpeg|png|webp|gif)$/.test(file.type)) return "image";
  if (/^video\/(mp4|quicktime|webm)$/.test(file.type)) return "video";
  if (!file.type || file.type === "application/octet-stream") {
    if (["jpg", "jpeg", "png", "gif", "webp"].includes(extension ?? "")) return "image";
    if (["mp4", "mov", "webm"].includes(extension ?? "")) return "video";
  }
  return null;
}

export async function toRecipeInput(
  draft: Draft,
  resolveFile: (file: Attachment) => Promise<Media>,
): Promise<RecipeInput> {
  const steps: RecipeInput["steps"] = [];
  for (const step of draft.steps) {
    const title = step.title.trim();
    const body = step.body.trim();
    if (!title && !body && !step.media.length) continue;
    const media: Media[] = [];
    for (const attachment of step.media) media.push(await resolveFile(attachment));
    steps.push({ title, body, media });
  }

  return {
    title: draft.title.trim(),
    description: draft.description.trim(),
    tags: draft.tags,
    minutes: draft.minutes.trim() ? Number(draft.minutes) : null,
    cover: draft.cover ? await resolveFile(draft.cover) : null,
    ingredients: draft.ingredients
      .filter((row) => row.name.trim())
      .map((row) => ({
        name: row.name.trim(),
        amount: row.amount.trim(),
        unit: parseAmount(row.amount) === null ? "" : row.unit.trim(),
      })),
    steps,
  };
}
