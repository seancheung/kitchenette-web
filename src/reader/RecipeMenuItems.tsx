import { Check, Copy, Download, RotateCcw, Trash2 } from "lucide-react";
import { useState } from "react";
import type { ReaderCopy } from "../i18n/reader";
import type { Recipe } from "../lib/api";
import { archiveExportUrl } from "../lib/archive";
import { copyMarkdown, recipeMarkdown } from "../lib/recipeMarkdown";

const itemStyle =
  "flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-start text-sm text-ink hover:bg-muted";

export function RecipeMenuItems({
  recipe,
  copy,
  close,
  onClearState,
  onDelete,
}: {
  recipe: Recipe;
  copy: ReaderCopy;
  close: () => void;
  onClearState: () => void;
  onDelete: () => void;
}) {
  const [copyState, setCopyState] = useState<"idle" | "copied" | "error">("idle");
  async function copyRecipe() {
    try {
      await copyMarkdown(recipeMarkdown(recipe, copy));
      setCopyState("copied");
    } catch {
      setCopyState("error");
    }
  }

  return (
    <>
      <button
        type="button"
        className={itemStyle}
        onClick={() => {
          onClearState();
          close();
        }}
      >
        <RotateCcw className="size-4 shrink-0" aria-hidden />
        {copy.clearState}
      </button>
      <a className={itemStyle} href={archiveExportUrl(recipe.id)} download onClick={close}>
        <Download className="size-4 shrink-0" aria-hidden />
        {copy.exportZip}
      </a>
      <button type="button" className={itemStyle} onClick={copyRecipe}>
        {copyState === "copied" ? (
          <Check className="size-4 shrink-0" aria-hidden />
        ) : (
          <Copy className="size-4 shrink-0" aria-hidden />
        )}
        <span aria-live="polite">
          {copyState === "copied" ? copy.markdownCopied : copy.copyMarkdown}
        </span>
      </button>
      {copyState === "error" && (
        <p role="alert" className="px-2.5 pb-2 text-xs leading-5 text-subtle">
          {copy.clipboardError}
        </p>
      )}
      <div className="mt-1 border-t border-line pt-1">
        <button
          type="button"
          className={itemStyle}
          onClick={() => {
            close();
            onDelete();
          }}
        >
          <Trash2 className="size-4 shrink-0" aria-hidden />
          {copy.delete}
        </button>
      </div>
    </>
  );
}
