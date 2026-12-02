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
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, init);
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new ApiError(response.status, body.error || response.statusText);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

const recipePath = (id: string) => `/recipes/${encodeURIComponent(id)}`;

export const api = {
  listRecipes(filters: { q?: string; tag?: string } = {}) {
    const search = new URLSearchParams();
    if (filters.q) search.set("q", filters.q);
    if (filters.tag) search.set("tag", filters.tag);
    return request<Recipe[]>(`/recipes?${search}`);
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
  upload(file: File) {
    const body = new FormData();
    body.set("file", file);
    return request<Media>("/media", { method: "POST", body });
  },
  discardUpload(id: string) {
    return request<void>(`/media/${encodeURIComponent(id)}`, {
      method: "DELETE",
      keepalive: true,
    });
  },
};
