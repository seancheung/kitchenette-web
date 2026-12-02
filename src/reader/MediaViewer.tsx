import { ChevronLeft, ChevronRight, Play } from "lucide-react";
import type { ReactNode } from "react";
import { Dialog } from "../components/ui";
import type { ReaderCopy } from "../i18n/reader";
import type { Media } from "../lib/api";
import { cn } from "../lib/cn";

export type Attachment = {
  media: Media;
  label: string;
  heading: string;
  body: ReactNode;
  key: string;
};

export function MediaPreview({ media, className }: { media: Media; className?: string }) {
  if (media.kind === "image")
    return <img src={media.url} alt="" loading="lazy" className={className} />;
  return (
    <video
      src={media.url}
      preload="metadata"
      muted
      playsInline
      tabIndex={-1}
      className={className}
    />
  );
}

export default function MediaViewer({
  entries,
  index,
  copy,
  onChange,
  onClose,
}: {
  entries: Attachment[];
  index: number;
  copy: ReaderCopy;
  onChange: (index: number) => void;
  onClose: () => void;
}) {
  const current = entries[index];
  if (!current) return null;
  return (
    <Dialog
      open
      onClose={onClose}
      title={copy.media}
      className="flex h-[min(90dvh,calc(75vw+14rem),46rem)] max-w-4xl flex-col p-4 sm:p-6 [@media(max-height:30rem)]:p-3"
    >
      <div className="relative min-h-24 flex-1 overflow-hidden rounded-2xl bg-muted">
        {current.media.kind === "video" ? (
          // biome-ignore lint/a11y/useMediaCaption: Local user uploads do not include caption files.
          <video
            key={current.key}
            src={current.media.url}
            controls
            playsInline
            preload="metadata"
            aria-label={current.heading}
            className="absolute inset-0 size-full object-contain"
          />
        ) : (
          <img
            key={current.key}
            src={current.media.url}
            alt={current.heading}
            className="absolute inset-0 size-full object-contain"
          />
        )}
      </div>
      <div className="mt-3 flex h-[clamp(3.5rem,11dvh,6rem)] shrink-0 items-start justify-between gap-3">
        <div key={current.key} className="h-full min-w-0 flex-1 overflow-y-auto">
          <p className="text-xs font-medium text-subtle">{current.label}</p>
          <p className="break-words text-base font-semibold text-ink">{current.heading}</p>
          {current.body && (
            <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-subtle">
              {current.body}
            </p>
          )}
        </div>
        {entries.length > 1 && (
          <div className="flex shrink-0 items-center gap-1">
            <button
              aria-label={copy.previous}
              type="button"
              disabled={!index}
              onClick={() => onChange(index - 1)}
              className="grid size-9 place-items-center rounded-full bg-muted text-ink enabled:hover:bg-line disabled:opacity-30"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              aria-label={copy.next}
              type="button"
              disabled={index === entries.length - 1}
              onClick={() => onChange(index + 1)}
              className="grid size-9 place-items-center rounded-full bg-muted text-ink enabled:hover:bg-line disabled:opacity-30"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        )}
      </div>
      {entries.length > 1 && (
        <div className="mt-3 flex shrink-0 gap-2 overflow-x-auto py-1 px-0.5">
          {entries.map((entry, position) => (
            <button
              type="button"
              key={entry.key}
              aria-current={position === index}
              onClick={() => onChange(position)}
              className="w-20 shrink-0 rounded-lg text-start text-xs text-subtle"
            >
              <span
                className={cn(
                  "relative block aspect-video overflow-hidden rounded-lg bg-muted",
                  position === index && "ring-2 ring-ink ring-offset-1 ring-offset-surface",
                )}
              >
                <MediaPreview media={entry.media} className="size-full object-cover" />
                {entry.media.kind === "video" && (
                  <span className="absolute bottom-1 start-1 grid size-5 place-items-center rounded-full bg-media-overlay text-media-ink">
                    <Play className="size-3 fill-current" />
                  </span>
                )}
              </span>
              <span className="mt-1 block truncate">{entry.label}</span>
            </button>
          ))}
        </div>
      )}
    </Dialog>
  );
}
