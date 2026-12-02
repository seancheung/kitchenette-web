import { ArrowDown, ArrowDownWideNarrow, ArrowUp, ArrowUpNarrowWide, Check } from "lucide-react";
import { useApp } from "../app/context";
import { Popover } from "../components/ui";
import { reader } from "../i18n/reader";
import { cn } from "../lib/cn";
import { sortFields } from "../lib/librarySort";

export function LibrarySortMenu() {
  const { lang, recipeOrdering, setRecipeOrdering } = useApp();
  const copy = reader[lang];
  const { sort, order } = recipeOrdering;
  const SortIcon = order === "asc" ? ArrowUpNarrowWide : ArrowDownWideNarrow;

  return (
    <Popover
      placement="bottom-end"
      label={[copy.sort, copy.sortFields[sort], copy.sortOrders[order]].join(" · ")}
      trigger={
        <>
          <SortIcon aria-hidden className="size-4" />
          {copy.sort}
        </>
      }
      triggerClassName="h-9 px-3 font-medium"
      className="w-56 p-2"
    >
      <fieldset>
        <legend className="px-2 pb-1 text-xs font-medium text-subtle">{copy.sortBy}</legend>
        {sortFields.map((field) => (
          <button
            key={field}
            type="button"
            aria-pressed={field === sort}
            className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-start text-sm hover:bg-muted"
            onClick={() => setRecipeOrdering({ sort: field, order })}
          >
            {copy.sortFields[field]}
            {field === sort && <Check aria-hidden className="size-4 shrink-0" />}
          </button>
        ))}
      </fieldset>
      <fieldset className="mt-2 border-t border-line pt-2">
        <legend className="sr-only">{copy.sortOrder}</legend>
        <div className="flex gap-1 rounded-lg bg-muted p-1">
          {(["asc", "desc"] as const).map((direction) => {
            const Icon = direction === "asc" ? ArrowUp : ArrowDown;
            return (
              <button
                key={direction}
                type="button"
                aria-pressed={direction === order}
                className={cn(
                  "flex min-h-8 flex-1 items-center justify-center gap-1 rounded-md px-1 text-xs",
                  direction === order && "bg-surface font-semibold shadow-sm",
                )}
                onClick={() => setRecipeOrdering({ sort, order: direction })}
              >
                <Icon aria-hidden className="size-3.5" />
                {copy.sortOrders[direction]}
              </button>
            );
          })}
        </div>
      </fieldset>
    </Popover>
  );
}
