import type { RecipeOrdering } from "./librarySort";

export interface Media {
  id: string;
  url: string;
  kind: "image" | "video";
  name: string;
}

export interface Ingredient {
  name: string;
  amount: string;
  unit: string;
}

export interface RecipeStep {
  title: string;
  body: string;
  media: Media[];
}

export interface RecipeInput {
  title: string;
  description: string;
  tags: string[];
  minutes: number | null;
  cover: Media | null;
  ingredients: Ingredient[];
  steps: RecipeStep[];
}

export interface Recipe extends RecipeInput {
  id: string;
  createdAt: string;
  updatedAt: string;
}

export type RecipeSummary = Pick<
  Recipe,
  "id" | "title" | "cover" | "tags" | "minutes" | "createdAt" | "updatedAt"
>;

export interface RecipePage {
  items: RecipeSummary[];
  nextCursor: string | null;
}

export interface TagCount {
  label: string;
  count: number;
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly code?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, init);
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new ApiError(response.status, body.error || response.statusText, body.code);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

const recipePath = (id: string) => `/recipes/${encodeURIComponent(id)}`;

export const api = {
  listRecipeSummaries(
    {
      q,
      tag,
      sort,
      order,
      cursor,
    }: RecipeOrdering & { q: string; tag: string; cursor: string | null },
    signal: AbortSignal,
  ) {
    const search = new URLSearchParams({ view: "summary", limit: "24", sort, order });
    if (q) search.set("q", q);
    if (tag) search.set("tag", tag);
    if (cursor) search.set("cursor", cursor);
    return request<RecipePage>(`/recipes?${search}`, { signal });
  },
  getRecipe(id: string) {
    return request<Recipe>(recipePath(id));
  },
  saveRecipe(input: RecipeInput, id?: string) {
    return request<Recipe>(id ? recipePath(id) : "/recipes", {
      method: id ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
  },
  deleteRecipe(id: string) {
    return request<void>(recipePath(id), { method: "DELETE" });
  },
  tags() {
    return request<string[]>("/tags");
  },
  tagCounts(signal: AbortSignal) {
    return request<TagCount[]>("/tags?view=counts", { signal });
  },
  upload(file: File) {
    const body = new FormData();
    body.set("file", file);
    return request<Media>("/media", { method: "POST", body });
  },
  async uploadExists(id: string) {
    const response = await fetch(`/api/media/${encodeURIComponent(id)}`, {
      method: "HEAD",
      cache: "no-store",
    });
    if (response.status === 404) return false;
    if (!response.ok) throw new ApiError(response.status, response.statusText);
    return true;
  },
  discardUpload(id: string) {
    return request<void>(`/media/${encodeURIComponent(id)}`, {
      method: "DELETE",
      keepalive: true,
    });
  },
};
