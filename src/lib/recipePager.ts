import type { RecipePage } from "./api";

export interface RecipeFeed {
  page: RecipePage | null;
  status: "loading" | "ready" | "error";
}

export function createRecipePager(
  initialPage: RecipePage | null,
  request: (cursor: string | null, signal: AbortSignal) => Promise<RecipePage>,
  update: (feed: RecipeFeed) => void,
) {
  let page = initialPage;
  let pending = false;
  const controller = new AbortController();
  const seen = new Set(initialPage?.items.map((recipe) => recipe.id));

  async function load() {
    if (pending || controller.signal.aborted || page?.nextCursor === null) return;
    pending = true;
    update({ page, status: "loading" });
    try {
      const next = await request(page?.nextCursor ?? null, controller.signal);
      if (controller.signal.aborted) return;
      const added = next.items.filter(({ id }) => {
        if (seen.has(id)) return false;
        seen.add(id);
        return true;
      });
      page = { items: [...(page?.items ?? []), ...added], nextCursor: next.nextCursor };
      update({ page, status: "ready" });
    } catch {
      if (!controller.signal.aborted) update({ page, status: "error" });
    } finally {
      pending = false;
    }
  }
  return { load, cancel: () => controller.abort() };
}
