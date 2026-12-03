import { Link, useNavigate } from "@tanstack/react-router";
import { Check, Clock3, Ellipsis, Maximize2, Pencil, Play, SlidersHorizontal } from "lucide-react";
import { type ReactNode, useEffect, useMemo, useState } from "react";
import { useApp } from "../app/context";
import {
  Button,
  buttonClassName,
  Dialog,
  DialogPresence,
  Popover,
  pageTitleClassName,
  sectionTitleClassName,
  ToolbarActions,
  toolbarIconButtonClassName,
} from "../components/ui";
import { reader } from "../i18n/reader";
import { parseAmount, scaleAmount } from "../lib/amount";
import { api, type Recipe } from "../lib/api";
import { cn } from "../lib/cn";
import { createIngredientMatcher } from "../lib/ingredientMentions";
import MediaViewer, { type Attachment, MediaPreview } from "../reader/MediaViewer";
import { RecipeMenuItems } from "../reader/RecipeMenuItems";
import ServingDialog from "../reader/ServingDialog";

type CookingState = { multiplier: number; prepared: string[]; completedSteps: string[] };
const defaultCookingState: CookingState = { multiplier: 1, prepared: [], completedSteps: [] };

function toggleEntry(entries: string[], key: string) {
  return entries.includes(key) ? entries.filter((entry) => entry !== key) : [...entries, key];
}

function markIngredients(text: string, matches: { start: number; end: number }[]) {
  if (!matches.length) return text;
  const parts: ReactNode[] = [];
  let cursor = 0;
  for (const { start, end } of matches) {
    if (start > cursor) parts.push(text.slice(cursor, start));
    parts.push(
      <mark
        key={start}
        className="bg-transparent text-inherit underline decoration-subtle decoration-dotted decoration-1 underline-offset-4"
      >
        {text.slice(start, end)}
      </mark>,
    );
    cursor = end;
  }
  if (cursor < text.length) parts.push(text.slice(cursor));
  return parts;
}

function readCookingState(key: string): CookingState {
  try {
    const raw = sessionStorage.getItem(key);
    const saved = raw && JSON.parse(raw);
    if (
      saved &&
      Number.isFinite(saved.multiplier) &&
      saved.multiplier > 0 &&
      Array.isArray(saved.prepared)
    ) {
      return {
        multiplier: saved.multiplier,
        prepared: saved.prepared.filter((entry: unknown) => typeof entry === "string"),
        completedSteps: Array.isArray(saved.completedSteps)
          ? saved.completedSteps.filter((entry: unknown) => typeof entry === "string")
          : [],
      };
    }
  } catch {
    // Cooking still works when browser storage is unavailable.
  }
  return defaultCookingState;
}

function RecipeReader({ recipe }: { recipe: Recipe }) {
  const { lang, refreshLibrary } = useApp();
  const copy = reader[lang];
  const dateFormat = useMemo(
    () => new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeStyle: "short" }),
    [lang],
  );
  const navigate = useNavigate();
  const storageKey = `kitchenette.cooking.${recipe.id}`;
  const [cooking, setCooking] = useState(() => readCookingState(storageKey));
  const [servingsOpen, setServingsOpen] = useState(false);
  const [mediaIndex, setMediaIndex] = useState<number | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(false);
  useEffect(() => {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(cooking));
    } catch {
      // Keep the in-memory cooking state on restricted browsers.
    }
  }, [storageKey, cooking]);

  const stepDescriptions = useMemo(() => {
    const findIngredients = createIngredientMatcher(recipe.ingredients.map((item) => item.name));
    return recipe.steps.map(({ body }) => markIngredients(body, findIngredients(body)));
  }, [recipe.ingredients, recipe.steps]);

  const entries: Attachment[] = recipe.cover
    ? [
        {
          media: recipe.cover,
          key: "cover",
          label: copy.cover,
          heading: recipe.title,
          body: recipe.description,
        },
      ]
    : [];
  const steps = recipe.steps.map((step, index) => {
    const label = copy.step(index + 1);
    const body = stepDescriptions[index];
    const startIndex = entries.length;
    for (const media of step.media) {
      entries.push({
        media,
        key: `${entries.length}:${media.id}`,
        label,
        heading: step.title || label,
        body,
      });
    }
    const key = `${recipe.updatedAt}:${index}`;
    return {
      ...step,
      body,
      number: index + 1,
      startIndex,
      label,
      key,
      completed: cooking.completedSteps.includes(key),
    };
  });

  async function removeRecipe() {
    setDeleting(true);
    setDeleteError(false);
    try {
      await api.deleteRecipe(recipe.id);
      refreshLibrary();
    } catch {
      setDeleteError(true);
      setDeleting(false);
      return;
    }
    try {
      sessionStorage.removeItem(storageKey);
    } catch {
      /* Optional browser storage. */
    }
    await navigate({ to: "/" });
  }

  return (
    <section className="w-full text-ink">
      <ToolbarActions>
        <div className="flex items-center gap-2">
          <Link
            to="/recipes/$id/edit"
            params={{ id: recipe.id }}
            aria-label={copy.edit}
            title={copy.edit}
            className={buttonClassName("secondary", toolbarIconButtonClassName)}
          >
            <Pencil aria-hidden="true" className="size-4" />
          </Link>
          <Popover
            trigger={<Ellipsis className="size-4" aria-hidden />}
            label={copy.more}
            triggerClassName={toolbarIconButtonClassName}
            placement="bottom-end"
            className="w-52 p-1"
          >
            {(close) => (
              <RecipeMenuItems
                recipe={recipe}
                copy={copy}
                close={close}
                onClearState={() => setCooking(defaultCookingState)}
                onDelete={() => {
                  setDeleteError(false);
                  setDeleteOpen(true);
                }}
              />
            )}
          </Popover>
        </div>
      </ToolbarActions>
      <div className="grid min-w-0 items-start gap-y-6 md:grid-cols-[minmax(14rem,1fr)_minmax(0,2fr)] md:gap-x-8 md:gap-y-7 lg:gap-x-12">
        <div
          className={cn(
            recipe.cover
              ? "grid grid-cols-[minmax(0,1fr)_5.5rem] gap-x-4 gap-y-1 md:contents"
              : "md:col-span-full",
          )}
        >
          <div
            className={cn(
              "min-w-0",
              recipe.cover &&
                "contents md:col-start-2 md:row-start-1 md:flex md:flex-col md:items-start md:self-center",
            )}
          >
            <div className="col-start-1 row-start-1 min-w-0 max-w-full self-center md:self-auto">
              <h1 className={cn(pageTitleClassName, "break-words")}>{recipe.title}</h1>
              {recipe.minutes !== null && (
                <p className="mt-2 flex items-center gap-1.5 text-xs text-subtle">
                  <Clock3 className="size-3.5 shrink-0" aria-hidden="true" />
                  {copy.cookingTime(recipe.minutes)}
                </p>
              )}
            </div>
            {recipe.description && (
              <p className="col-span-full mt-2 max-w-prose whitespace-pre-wrap break-words text-sm leading-6 text-subtle">
                {recipe.description}
              </p>
            )}
            {recipe.tags.length > 0 && (
              <div className="col-span-full mt-2 flex max-w-full flex-wrap items-center gap-1.5 md:mt-3">
                {recipe.tags.map((tag) => (
                  <span
                    key={tag}
                    className="max-w-full break-words rounded-full bg-muted px-2.5 py-1 text-xs font-medium"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
          {recipe.cover && (
            <button
              type="button"
              aria-label={`${copy.openMedia}: ${copy.cover}`}
              onClick={() => setMediaIndex(0)}
              className="group relative col-start-2 row-start-1 aspect-square w-full self-start overflow-hidden rounded-xl bg-muted md:col-start-1 md:aspect-[2/1] md:max-h-44"
            >
              <img src={recipe.cover.url} alt={recipe.title} className="size-full object-cover" />
              <span className="absolute right-3 bottom-3 rounded-full bg-media-overlay p-2 text-media-ink opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                <Maximize2 className="size-4" />
              </span>
            </button>
          )}
        </div>
        <section className="min-w-0">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h2 className={sectionTitleClassName}>{copy.ingredients}</h2>
            <Button
              className="relative min-h-7 gap-1.5 px-2.5 text-xs before:absolute before:inset-x-0 before:-inset-y-2"
              variant="secondary"
              aria-haspopup="dialog"
              onClick={() => setServingsOpen(true)}
            >
              <SlidersHorizontal aria-hidden="true" className="size-3.5" />
              <span className="sr-only">{copy.conversion}</span>
              {cooking.multiplier.toLocaleString(lang, { maximumSignificantDigits: 8 })}×
            </Button>
          </div>
          {recipe.ingredients.length === 0 && (
            <p className="py-4 text-sm text-subtle">{copy.noIngredients}</p>
          )}
          <ul className="divide-y divide-line">
            {recipe.ingredients.map((item, position) => {
              const key = JSON.stringify([position, item.name, item.amount, item.unit]);
              const checked = cooking.prepared.includes(key);
              return (
                <li key={key}>
                  <label className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-md py-2">
                    <input
                      type="checkbox"
                      className="peer sr-only"
                      checked={checked}
                      onChange={() => {
                        setCooking((previous) => ({
                          ...previous,
                          prepared: toggleEntry(previous.prepared, key),
                        }));
                      }}
                    />
                    <span
                      aria-hidden="true"
                      className="grid size-[19px] shrink-0 place-items-center rounded-full border border-subtle text-transparent peer-checked:border-accent peer-checked:bg-accent peer-checked:text-on-accent peer-focus-visible:ring-2 peer-focus-visible:ring-subtle peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-canvas"
                    >
                      <Check className="size-3" strokeWidth={3} />
                    </span>
                    <span
                      className={cn("min-w-0 flex-1 break-words text-sm", checked && "text-subtle")}
                    >
                      {item.name}
                    </span>
                    <span className="max-w-[45%] break-words text-end text-sm font-medium tabular-nums">
                      {scaleAmount(item.amount, cooking.multiplier, lang)}
                      {item.unit && parseAmount(item.amount) !== null && ` ${item.unit}`}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </section>
        <section className="min-w-0">
          <h2 className={sectionTitleClassName}>{copy.steps}</h2>
          {steps.length === 0 && <p className="mt-4 text-sm text-subtle">{copy.noSteps}</p>}
          <ol className="mt-3 space-y-5">
            {steps.map((step) => (
              <li key={step.key} className="flex items-start gap-2.5 sm:gap-3">
                <button
                  type="button"
                  aria-label={step.label}
                  aria-pressed={step.completed}
                  className="relative grid size-7 shrink-0 place-items-center rounded-full bg-muted text-sm font-semibold tabular-nums before:absolute before:-inset-2 aria-pressed:bg-accent aria-pressed:text-on-accent"
                  onClick={() =>
                    setCooking((previous) => ({
                      ...previous,
                      completedSteps: toggleEntry(previous.completedSteps, step.key),
                    }))
                  }
                >
                  {step.completed ? <Check aria-hidden="true" className="size-4" /> : step.number}
                </button>
                <div className="min-w-0 flex-1">
                  {step.title && (
                    <h3 className="break-words text-base leading-7 font-semibold tracking-tight">
                      {step.title}
                    </h3>
                  )}
                  {step.body && (
                    <p className="max-w-[72ch] whitespace-pre-wrap break-words text-pretty text-sm leading-6 text-ink">
                      {step.body}
                    </p>
                  )}
                  {step.media.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {step.media.map((media, offset) => {
                        const position = step.startIndex + offset;
                        return (
                          <button
                            key={entries[position].key}
                            type="button"
                            aria-label={`${copy.openMedia}: ${step.label}, ${media.name}`}
                            onClick={() => setMediaIndex(position)}
                            className={cn(
                              "group relative max-w-full overflow-hidden rounded-lg bg-muted",
                              step.media.length === 1
                                ? "aspect-[2/1] w-52 sm:w-60"
                                : "aspect-video w-28 sm:w-32",
                            )}
                          >
                            <MediaPreview media={media} className="size-full object-cover" />
                            <span className="absolute bottom-2 left-2 grid size-8 place-items-center rounded-full bg-media-overlay text-media-ink">
                              {media.kind === "video" ? (
                                <Play className="size-4 fill-current" />
                              ) : (
                                <Maximize2 className="size-4" />
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>
      <dl className="mt-8 flex flex-wrap gap-x-5 gap-y-1 border-t border-line/70 pt-3 text-xs leading-5 text-subtle">
        {(["createdAt", "updatedAt"] as const).map((field) => (
          <div key={field} className="flex flex-wrap items-baseline gap-x-1.5">
            <dt>{copy.sortFields[field]}</dt>
            <dd>
              <time dateTime={recipe[field]}>{dateFormat.format(new Date(recipe[field]))}</time>
            </dd>
          </div>
        ))}
      </dl>
      <DialogPresence>
        {servingsOpen && (
          <ServingDialog
            multiplier={cooking.multiplier}
            ingredients={recipe.ingredients}
            onClose={() => setServingsOpen(false)}
            onApply={(multiplier) => {
              setCooking((previous) => ({ ...previous, multiplier }));
              setServingsOpen(false);
            }}
          />
        )}
      </DialogPresence>
      <DialogPresence>
        {mediaIndex !== null && (
          <MediaViewer
            entries={entries}
            index={mediaIndex}
            copy={copy}
            onChange={setMediaIndex}
            onClose={() => setMediaIndex(null)}
          />
        )}
      </DialogPresence>
      <Dialog
        open={deleteOpen}
        onClose={() => {
          if (!deleting) setDeleteOpen(false);
        }}
        title={copy.delete}
      >
        <p className="text-sm text-subtle">{copy.deleteConfirm}</p>
        {deleteError && (
          <p role="alert" className="mt-3 text-sm font-medium">
            {copy.deleteError}
          </p>
        )}
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="secondary" disabled={deleting} onClick={() => setDeleteOpen(false)}>
            {copy.cancel}
          </Button>
          <Button variant="primary" disabled={deleting} onClick={removeRecipe}>
            {copy.delete}
          </Button>
        </div>
      </Dialog>
    </section>
  );
}

export default function RecipeDetail({ id }: { id: string }) {
  const { lang } = useApp();
  const copy = reader[lang];
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [failedId, setFailedId] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  // biome-ignore lint/correctness/useExhaustiveDependencies: Retry reloads the same recipe.
  useEffect(() => {
    let current = true;
    setFailedId(null);
    api
      .getRecipe(id)
      .then((value) => {
        if (current) setRecipe(value);
      })
      .catch(() => {
        if (current) setFailedId(id);
      });
    return () => {
      current = false;
    };
  }, [id, attempt]);
  if (failedId === id) {
    return (
      <section className="grid justify-items-center gap-4 py-24 text-center text-ink">
        <p role="alert">{copy.loadRecipeError}</p>
        <Button onClick={() => setAttempt((value) => value + 1)}>{copy.retry}</Button>
        <Link to="/" className="text-sm text-subtle underline">
          {copy.back}
        </Link>
      </section>
    );
  }
  if (recipe?.id !== id)
    return (
      <p role="status" className="py-24 text-center text-sm text-subtle">
        {copy.loading}
      </p>
    );
  return <RecipeReader key={id} recipe={recipe} />;
}
