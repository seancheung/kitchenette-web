import { ChevronDown, ImagePlus, Plus, Search, X } from "lucide-react";
import { type ReactNode, useRef, useState } from "react";
import { Button, Popover } from "../components/ui";
import type { EditorMessages } from "../i18n/editor";
import { cn } from "../lib/cn";

export const inputStyle =
  "w-full min-w-0 rounded-lg border border-line bg-canvas px-3 py-2 text-ink outline-none placeholder:text-subtle focus:border-ink focus:ring-1 focus:ring-ink disabled:bg-muted disabled:text-subtle";
export const iconButton =
  "inline-flex size-8 shrink-0 items-center justify-center rounded-full text-subtle transition hover:bg-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-ink disabled:opacity-40";
export const addButtonStyle = "min-h-8 gap-1.5 px-3 py-1.5 text-sm font-normal";

type TagFieldProps = {
  messages: EditorMessages;
  tags: string[];
  suggestions: string[];
  onChange: (tags: string[]) => void;
};

export function TagField({ messages, tags, suggestions, onChange }: TagFieldProps) {
  const [query, setQuery] = useState("");
  const selected = new Set(tags.map((tag) => tag.toLowerCase()));
  const candidate = query.trim();
  const matching = suggestions.filter(
    (tag) =>
      !selected.has(tag.toLowerCase()) && tag.toLowerCase().includes(candidate.toLowerCase()),
  );
  const tooLong = Array.from(candidate).length > 100;
  const canCreate = Boolean(candidate) && !tooLong && !selected.has(candidate.toLowerCase());
  function add(tag: string, close: () => void) {
    if (!tag || selected.has(tag.toLowerCase()) || tags.length >= 100) return;
    onChange([...tags, tag]);
    setQuery("");
    close();
  }
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      {tags.map((tag) => (
        <span
          key={tag}
          className="inline-flex max-w-full items-center gap-1 rounded-full bg-muted py-1 ps-2.5 pe-1 text-xs font-medium text-ink"
        >
          <span className="truncate">{tag}</span>
          <button
            type="button"
            className={cn(iconButton, "size-6")}
            aria-label={`${messages.removeTag}: ${tag}`}
            onClick={() => onChange(tags.filter((value) => value !== tag))}
          >
            <X size={13} aria-hidden />
          </button>
        </span>
      ))}
      {tags.length < 100 && (
        <Popover
          label={messages.addTag}
          triggerClassName={addButtonStyle}
          trigger={
            <>
              <Plus size={15} aria-hidden />
              {messages.addTag}
            </>
          }
        >
          {(close) => (
            <div className="w-60 max-w-full p-2">
              <div className="flex items-center gap-1.5 rounded-lg border border-line bg-canvas px-2.5 focus-within:border-ink">
                <Search size={15} className="shrink-0 text-subtle" aria-hidden />
                <input
                  className="min-w-0 flex-1 bg-transparent py-2 text-sm text-ink outline-none"
                  aria-label={messages.tagHint}
                  placeholder={messages.tagHint}
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                      event.preventDefault();
                      if (canCreate)
                        add(
                          matching.find((tag) => tag.toLowerCase() === candidate.toLowerCase()) ??
                            candidate,
                          close,
                        );
                    }
                  }}
                />
              </div>
              {tooLong && (
                <p role="alert" className="mt-2 text-xs text-subtle">
                  {messages.tagTooLong}
                </p>
              )}
              <div className="max-h-56 overflow-y-auto">
                {canCreate &&
                  !matching.some((tag) => tag.toLowerCase() === candidate.toLowerCase()) && (
                    <button
                      type="button"
                      className="mt-1 flex min-h-9 w-full items-center gap-1.5 rounded-lg px-2 py-2 text-start text-xs font-medium text-ink hover:bg-muted"
                      onClick={() => add(candidate, close)}
                    >
                      <Plus size={15} aria-hidden />
                      <span className="truncate">
                        {messages.add} “{candidate}”
                      </span>
                    </button>
                  )}
                {matching.map((tag) => (
                  <button
                    type="button"
                    key={tag}
                    className="block min-h-9 w-full truncate rounded-lg px-2 py-2 text-start text-xs text-ink hover:bg-muted"
                    onClick={() => add(tag, close)}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
          )}
        </Popover>
      )}
    </div>
  );
}

const commonUnits = ["g", "kg", "ml", "L", "tsp", "tbsp", "cup"];

export function UnitField({
  messages,
  value,
  disabled,
  label,
  onChange,
}: {
  messages: EditorMessages;
  value: string;
  disabled: boolean;
  label: string;
  onChange: (unit: string) => void;
}) {
  return (
    <div
      className={cn(
        "flex min-w-0 items-center rounded-lg border border-line bg-canvas ps-2.5 pe-1 focus-within:border-ink focus-within:ring-1 focus-within:ring-ink",
        disabled && "bg-muted",
      )}
    >
      <input
        aria-label={label}
        disabled={disabled}
        value={disabled ? "" : value}
        placeholder={disabled ? "—" : undefined}
        onChange={(event) => onChange(event.target.value)}
        className="w-0 min-w-0 flex-1 bg-transparent py-2 text-sm text-ink outline-none disabled:text-subtle"
      />
      {!disabled && (
        <Popover
          label={messages.unitOptions}
          triggerClassName="size-6 bg-transparent p-0 text-subtle"
          className="p-1"
          trigger={<ChevronDown size={15} aria-hidden />}
        >
          {(close) => (
            <div className="grid w-28 gap-0.5 p-1">
              {commonUnits.map((unit) => (
                <button
                  key={unit}
                  type="button"
                  className="rounded-lg px-3 py-1.5 text-start text-sm text-ink hover:bg-muted"
                  onClick={() => {
                    onChange(unit);
                    close();
                  }}
                >
                  {unit}
                </button>
              ))}
            </div>
          )}
        </Popover>
      )}
    </div>
  );
}

export function FilePicker({
  accept,
  multiple = false,
  label,
  onPick,
  className,
  icon = <ImagePlus size={16} aria-hidden />,
}: {
  accept: string;
  multiple?: boolean;
  label: string;
  onPick: (files: File[]) => void;
  className?: string;
  icon?: ReactNode;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={input}
        type="file"
        accept={accept}
        multiple={multiple}
        aria-label={label}
        className="hidden"
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          event.target.value = "";
          if (files.length) onPick(files);
        }}
      />
      <Button
        className={className}
        type="button"
        variant="secondary"
        onClick={() => input.current?.click()}
      >
        {icon}
        {label}
      </Button>
    </>
  );
}
