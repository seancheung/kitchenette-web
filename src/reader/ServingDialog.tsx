import { useId, useState } from "react";
import { useApp } from "../app/context";
import { Button, Dialog } from "../components/ui";
import { reader } from "../i18n/reader";
import { parseAmount, scaleAmount } from "../lib/amount";
import type { Recipe } from "../lib/api";
import { cn } from "../lib/cn";

export default function ServingDialog({
  multiplier,
  ingredients,
  onClose,
  onApply,
}: {
  multiplier: number;
  ingredients: Recipe["ingredients"];
  onClose: () => void;
  onApply: (value: number) => void;
}) {
  const { lang } = useApp();
  const copy = reader[lang];
  const [draft, setDraft] = useState(String(multiplier));
  const fieldId = useId();
  const factor = parseAmount(draft);
  const valid =
    factor !== null &&
    factor > 0 &&
    ingredients.every((item) => {
      const amount = parseAmount(item.amount);
      return amount === null || Number.isFinite(amount * factor);
    });
  const preview = ingredients.find((item) => parseAmount(item.amount) !== null);
  const presets = [
    { factor: 0.5, label: copy.half, hint: "0.5×" },
    { factor: 1, label: copy.original, hint: copy.base },
    { factor: 2, label: copy.double, hint: "2×" },
  ];
  return (
    <Dialog open onClose={onClose} title={copy.conversion}>
      <p className="text-sm text-subtle">{copy.conversionHint}</p>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (valid) onApply(factor);
        }}
      >
        <fieldset className="mt-5">
          <legend className="mb-2.5 text-sm font-semibold text-ink">{copy.common}</legend>
          <div className="grid grid-cols-3 gap-1 rounded-2xl bg-muted p-1">
            {presets.map((preset) => (
              <button
                type="button"
                key={preset.factor}
                aria-pressed={factor === preset.factor}
                onClick={() => setDraft(String(preset.factor))}
                className={cn(
                  "rounded-xl px-1 py-2 text-center text-sm transition-colors",
                  factor === preset.factor
                    ? "bg-surface text-ink shadow-sm"
                    : "text-subtle hover:text-ink",
                )}
              >
                <span className="block font-semibold">{preset.label}</span>
                <span className="block text-xs">{preset.hint}</span>
              </button>
            ))}
          </div>
        </fieldset>
        <label htmlFor={fieldId} className="mt-4 block text-sm font-semibold text-ink">
          {copy.custom}
        </label>
        <div className="mt-2 flex items-center rounded-xl border border-line bg-canvas px-3.5 focus-within:border-ink focus-within:ring-1 focus-within:ring-ink">
          <input
            id={fieldId}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            aria-invalid={!valid}
            aria-describedby={`${fieldId}-preview`}
            className="h-11 min-w-0 flex-1 bg-transparent text-ink outline-none"
          />
          <span className="text-sm text-subtle">{copy.unit}</span>
        </div>
        <p
          id={`${fieldId}-preview`}
          aria-live="polite"
          className="mt-2 min-h-5 break-words text-sm tabular-nums text-subtle"
        >
          {valid
            ? preview &&
              `${preview.name} · ${preview.amount} ${preview.unit} → ${scaleAmount(preview.amount, factor, lang)} ${preview.unit}`
            : copy.quantityError}
        </p>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            {copy.cancel}
          </Button>
          <Button type="submit" variant="primary" disabled={!valid}>
            {copy.apply}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
