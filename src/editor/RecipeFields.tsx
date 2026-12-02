import { ArrowDown, ArrowUp, Crop, Ellipsis, ImagePlus, Plus, Trash2, X } from "lucide-react";
import { Button, Popover, sectionTitleClassName } from "../components/ui";
import type { EditorMessages } from "../i18n/editor";
import { parseAmount } from "../lib/amount";
import { cn } from "../lib/cn";
import {
  type Attachment,
  type Draft,
  type IngredientRow,
  imageAccept,
  ingredientRow,
  mediaAccept,
  type StepRow,
  stepRow,
} from "./draft";
import { addButtonStyle, FilePicker, iconButton, inputStyle, UnitField } from "./fields";

export function IngredientFields({
  rows,
  messages: m,
  onChange,
}: {
  rows: IngredientRow[];
  messages: EditorMessages;
  onChange: (rows: IngredientRow[]) => void;
}) {
  function update(key: string, field: "name" | "amount" | "unit", value: string) {
    onChange(rows.map((row) => (row.key === key ? { ...row, [field]: value } : row)));
  }
  const columns =
    "grid grid-cols-[minmax(0,1.7fr)_minmax(3.5rem,.85fr)_minmax(4rem,.85fr)_1.75rem] items-center gap-1.5 sm:gap-2";
  return (
    <section
      className="min-w-0 space-y-3 border-t border-line pt-5"
      aria-labelledby="editor-ingredients"
    >
      <div className="space-y-1">
        <h2 id="editor-ingredients" className={sectionTitleClassName}>
          {m.ingredients}
        </h2>
        <p className="text-sm leading-5 text-subtle">{m.amountHint}</p>
      </div>
      <div className="space-y-2">
        <div className={cn(columns, "text-xs font-medium text-subtle")}>
          <span className="ps-2.5">{m.name}</span>
          <span className="ps-2.5">{m.amount}</span>
          <span className="ps-2.5">{m.unit}</span>
        </div>
        {rows.map((row, index) => (
          <div key={row.key} className={columns}>
            <input
              className={cn(inputStyle, "px-2.5 text-sm")}
              aria-label={`${m.name} ${index + 1}`}
              value={row.name}
              onChange={(event) => update(row.key, "name", event.target.value)}
            />
            <input
              className={cn(inputStyle, "px-2.5 text-sm")}
              aria-label={`${m.amount} ${index + 1}`}
              value={row.amount}
              onChange={(event) => update(row.key, "amount", event.target.value)}
            />
            <UnitField
              messages={m}
              label={`${m.unit} ${index + 1}`}
              value={row.unit}
              disabled={parseAmount(row.amount) === null}
              onChange={(unit) => update(row.key, "unit", unit)}
            />
            <button
              type="button"
              className={cn(iconButton, "size-7")}
              aria-label={`${m.removeIngredient} ${index + 1}`}
              onClick={() => onChange(rows.filter((item) => item.key !== row.key))}
            >
              <X size={15} aria-hidden />
            </button>
          </div>
        ))}
      </div>
      <Button
        className={addButtonStyle}
        type="button"
        variant="secondary"
        disabled={rows.length >= 300}
        onClick={() => onChange([...rows, ingredientRow()])}
      >
        <Plus size={15} aria-hidden />
        {m.addIngredient}
      </Button>
    </section>
  );
}

export function CoverField({
  messages: m,
  cover,
  onPick,
  onCrop,
  onRemove,
}: {
  messages: EditorMessages;
  cover: Draft["cover"];
  onPick: (files: File[]) => void;
  onCrop: (photo: Attachment) => void;
  onRemove: () => void;
}) {
  return (
    <section className="min-w-0 space-y-1.5" aria-labelledby="editor-cover">
      <h2 id="editor-cover" className="text-sm font-medium">
        {m.cover}
      </h2>
      {cover ? (
        <MediaPreview isCover attachment={cover} messages={m} onCrop={onCrop} onRemove={onRemove} />
      ) : (
        <div className="flex min-h-20 items-center justify-center rounded-xl border border-dashed border-line bg-muted/35 lg:min-h-40">
          <FilePicker
            className={addButtonStyle}
            accept={imageAccept}
            label={m.addCover}
            onPick={onPick}
            icon={<ImagePlus size={15} aria-hidden />}
          />
        </div>
      )}
    </section>
  );
}

function MediaPreview({
  attachment,
  isCover = false,
  messages,
  onCrop,
  onRemove,
}: {
  attachment: Attachment;
  isCover?: boolean;
  messages: EditorMessages;
  onCrop: (photo: Attachment) => void;
  onRemove: () => void;
}) {
  return (
    <div className="relative min-w-0 overflow-hidden rounded-xl bg-muted">
      {attachment.kind === "image" ? (
        <img
          src={attachment.url}
          alt={isCover ? messages.cover : attachment.name}
          className={cn("h-32 w-full object-cover", isCover && "lg:h-40")}
        />
      ) : (
        <video
          controls
          muted
          playsInline
          preload="metadata"
          aria-label={attachment.name}
          className="h-32 w-full object-contain"
          src={attachment.url}
        />
      )}
      {attachment.kind === "image" && (
        <button
          type="button"
          className={cn(iconButton, "absolute start-1.5 top-1.5 bg-canvas/90 text-ink shadow-sm")}
          aria-label={`${messages.cropPhoto}: ${attachment.name}`}
          title={messages.cropPhoto}
          onClick={() => onCrop(attachment)}
        >
          <Crop size={16} aria-hidden />
        </button>
      )}
      <button
        type="button"
        className={cn(
          iconButton,
          "absolute end-1.5 top-1.5 size-7 bg-canvas/90 text-ink shadow-sm",
        )}
        aria-label={isCover ? messages.removeCover : `${messages.removeMedia}: ${attachment.name}`}
        title={isCover ? messages.removeCover : messages.removeMedia}
        onClick={onRemove}
      >
        <X size={14} aria-hidden />
      </button>
    </div>
  );
}

export function StepFields({
  rows,
  messages: m,
  onChange,
  onPick,
  onCrop,
}: {
  rows: StepRow[];
  messages: EditorMessages;
  onChange: (rows: StepRow[]) => void;
  onPick: (key: string, files: File[]) => void;
  onCrop: (photo: Attachment) => void;
}) {
  function update(key: string, partial: Partial<StepRow>) {
    onChange(rows.map((row) => (row.key === key ? { ...row, ...partial } : row)));
  }
  function move(index: number, delta: number) {
    const sorted = [...rows];
    sorted.splice(index + delta, 0, ...sorted.splice(index, 1));
    onChange(sorted);
  }
  const menuAction =
    "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-start text-sm text-ink hover:bg-muted disabled:opacity-35";
  return (
    <section
      className="min-w-0 space-y-3 border-t border-line pt-5"
      aria-labelledby="editor-method"
    >
      <h2 className={sectionTitleClassName} id="editor-method">
        {m.steps}
      </h2>
      <ol className="divide-y divide-line">
        {rows.map((row, index) => (
          <li
            key={row.key}
            className="grid min-w-0 grid-cols-[1.75rem_minmax(0,1fr)] items-start gap-2.5 py-4 first:pt-0 last:pb-0"
          >
            <span className="mt-1 grid size-7 place-items-center rounded-full bg-muted text-sm font-semibold tabular-nums text-ink">
              {index + 1}
            </span>
            <div className="min-w-0 space-y-2">
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  className={cn(inputStyle, "text-sm font-semibold")}
                  aria-label={`${m.step} ${index + 1}: ${m.stepTitle}`}
                  placeholder={m.stepTitle}
                  value={row.title}
                  onChange={(event) => update(row.key, { title: event.target.value })}
                />
                <Popover
                  label={`${m.stepOptions} ${index + 1}`}
                  triggerClassName={cn(iconButton, "bg-transparent p-0")}
                  className="p-1"
                  trigger={<Ellipsis size={17} aria-hidden />}
                >
                  {(close) => (
                    <div className="w-40 p-1">
                      <button
                        type="button"
                        className={menuAction}
                        disabled={index === 0}
                        onClick={() => {
                          move(index, -1);
                          close();
                        }}
                      >
                        <ArrowUp size={15} aria-hidden />
                        {m.moveUp}
                      </button>
                      <button
                        type="button"
                        className={menuAction}
                        disabled={index === rows.length - 1}
                        onClick={() => {
                          move(index, 1);
                          close();
                        }}
                      >
                        <ArrowDown size={15} aria-hidden />
                        {m.moveDown}
                      </button>
                      <button
                        type="button"
                        className={menuAction}
                        onClick={() => {
                          onChange(rows.filter((step) => step.key !== row.key));
                          close();
                        }}
                      >
                        <Trash2 size={15} aria-hidden />
                        {m.removeStep}
                      </button>
                    </div>
                  )}
                </Popover>
              </div>
              <textarea
                className={cn(inputStyle, "block min-h-16 resize-y text-sm leading-6")}
                rows={2}
                aria-label={`${m.step} ${index + 1}: ${m.directions}`}
                placeholder={m.directions}
                value={row.body}
                onChange={(event) => update(row.key, { body: event.target.value })}
              />
              {row.media.length > 0 && (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {row.media.map((attachment, mediaIndex) => (
                    <MediaPreview
                      key={attachment.draftKey ?? attachment.id}
                      attachment={attachment}
                      messages={m}
                      onCrop={onCrop}
                      onRemove={() =>
                        update(row.key, {
                          media: row.media.filter((_, current) => current !== mediaIndex),
                        })
                      }
                    />
                  ))}
                </div>
              )}
              <FilePicker
                className={addButtonStyle}
                accept={mediaAccept}
                multiple
                label={m.addMedia}
                onPick={(files) => onPick(row.key, files)}
                icon={<ImagePlus size={15} aria-hidden />}
              />
            </div>
          </li>
        ))}
      </ol>
      <Button
        className={addButtonStyle}
        type="button"
        variant="secondary"
        disabled={rows.length >= 300}
        onClick={() => onChange([...rows, stepRow()])}
      >
        <Plus size={15} aria-hidden />
        {m.addStep}
      </Button>
    </section>
  );
}
