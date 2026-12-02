export const sortFields = ["name", "createdAt", "updatedAt", "minutes", "ingredientCount"] as const;
export type RecipeOrdering = {
  sort: (typeof sortFields)[number];
  order: "asc" | "desc";
};

export function parseRecipeOrdering(preference: string | null): RecipeOrdering {
  const [field, order, ...extra] = preference?.split(":") ?? [];
  const sort = sortFields.find((value) => value === field);
  if (sort && (order === "asc" || order === "desc") && !extra.length) return { sort, order };
  return { sort: "updatedAt", order: "desc" };
}
