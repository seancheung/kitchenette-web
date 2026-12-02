import { Link, useLocation } from "@tanstack/react-router";
import { BookOpen, ChevronDown, Clock3, CookingPot, Plus, Search, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useApp } from "../app/context";
import {
  Button,
  buttonClassName,
  Popover,
  pageTitleClassName,
  ToolbarActions,
  toolbarButtonClassName,
  toolbarLabelClassName,
} from "../components/ui";
import { type ReaderCopy, reader } from "../i18n/reader";
import { api, type RecipePage, type RecipeSummary, type TagCount } from "../lib/api";
import { cn } from "../lib/cn";
import { createRecipePager, type RecipeFeed } from "../lib/recipePager";
import { LibrarySortMenu } from "../reader/LibrarySortMenu";

function tagKey(label: string) {
  // Go lowercases each rune independently, using simple Unicode case mappings.
  return Array.from(label, (char) => (char === "\u0130" ? "i" : char.toLowerCase())).join("");
}

// Render previous cards immediately when the router restores this history entry's scroll.
let lastVisit: { entry: string; key: string; query: string; tag: string; page: RecipePage } | null =
  null;
let lastTags: { revision: number; counts: TagCount[] } | null = null;

function initialFeed(key: string): RecipeFeed {
  const page = lastVisit?.key === key ? lastVisit.page : null;
  return { page, status: page ? "ready" : "loading" };
}

function filterStyle(selected: boolean) {
  return cn(
    "min-h-8 rounded-full px-3 py-1 text-xs font-medium transition-colors",
    selected ? "bg-accent text-on-accent" : "bg-muted text-ink hover:bg-line",
  );
}

function RecipeCard({
  recipe,
  copy,
  onTag,
}: {
  recipe: RecipeSummary;
  copy: ReaderCopy;
  onTag: (tag: string) => void;
}) {
  const tags = recipe.tags.slice(0, 2);
  const extra = recipe.tags.length - tags.length;
  return (
    <article className="group relative flex min-w-0 items-center gap-3 border-b border-line/70 py-3 last:border-b-0 sm:flex-col sm:items-stretch sm:gap-2.5 sm:border-0 sm:py-0">
      <div className="aspect-[4/3] w-24 shrink-0 overflow-hidden rounded-xl bg-muted sm:aspect-[1.65/1] sm:w-full">
        {recipe.cover ? (
          <img
            src={recipe.cover.url}
            alt=""
            loading="lazy"
            className="size-full object-cover transition-transform duration-300 motion-safe:group-hover:scale-[1.025]"
          />
        ) : (
          <div className="grid size-full place-items-center text-subtle">
            <CookingPot aria-hidden="true" className="size-7 stroke-[1.4] sm:size-10" />
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <h2 className="text-base leading-snug font-semibold tracking-tight text-ink sm:text-lg">
          <Link
            to="/recipes/$id"
            params={{ id: recipe.id }}
            className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:outline-2"
          >
            <span className="line-clamp-2 break-words">{recipe.title}</span>
          </Link>
        </h2>
        {(tags.length > 0 || recipe.minutes !== null) && (
          <div className="mt-1 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs leading-5 text-subtle sm:flex-nowrap">
            {tags.length > 0 && (
              <span className="min-w-0 truncate" title={tags.join(" · ")}>
                {tags.join(" · ")}
              </span>
            )}
            {extra > 0 && (
              <Popover
                placement="top"
                label={copy.moreTags(extra)}
                triggerClassName="relative z-[1] min-h-6 shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-ink"
                trigger={`+${extra}`}
              >
                {(close) => (
                  <div className="w-56 p-1">
                    <p className="mb-2.5 text-sm font-semibold text-ink">{copy.tags}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {recipe.tags.map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          className="max-w-full break-words rounded-full bg-muted px-3 py-1 text-start text-xs text-ink transition-opacity hover:opacity-70"
                          onClick={() => {
                            onTag(tag);
                            close();
                          }}
                        >
                          {tag}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </Popover>
            )}
            {recipe.minutes !== null && (
              <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap sm:ms-auto">
                <Clock3 className="size-3.5" aria-hidden="true" />
                {copy.minutes(recipe.minutes)}
              </span>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

export default function Library() {
  const { lang, libraryRevision, recipeOrdering } = useApp();
  const copy = reader[lang];
  const entry = useLocation({
    select: (location) =>
      location.pathname === "/" ? (location.state.__TSR_key ?? location.href) : "",
  });
  const [query, setQuery] = useState(() => (lastVisit?.entry === entry ? lastVisit.query : ""));
  const [tag, setTag] = useState(() => (lastVisit?.entry === entry ? lastVisit.tag : ""));
  const q = query.trim();
  const { sort, order } = recipeOrdering;
  const key = JSON.stringify([entry, q, tag, sort, order, libraryRevision]);
  const [feed, setFeed] = useState(() => initialFeed(key));
  const loadPage = useRef<(() => Promise<void>) | null>(null);
  const sentinel = useRef<HTMLDivElement>(null);
  const [tagCounts, setTagCounts] = useState<TagCount[]>(() =>
    lastTags?.revision === libraryRevision ? lastTags.counts : [],
  );
  const [tagRetry, setTagRetry] = useState(0);

  // biome-ignore lint/correctness/useExhaustiveDependencies: Retry reloads filters after a connection failure.
  useEffect(() => {
    const controller = new AbortController();
    api
      .tagCounts(controller.signal)
      .then((counts) => {
        if (controller.signal.aborted) return;
        lastTags = { revision: libraryRevision, counts };
        setTagCounts(counts);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [tagRetry, libraryRevision]);

  useEffect(() => {
    if (!entry) return;
    const initial = initialFeed(key);
    if (!initial.page) lastVisit = null;
    setFeed(initial);
    const pager = createRecipePager(
      initial.page,
      (cursor, signal) => api.listRecipeSummaries({ q, tag, sort, order, cursor }, signal),
      (next) => {
        if (next.status === "ready" && next.page) {
          lastVisit = { entry, key, query: q, tag, page: next.page };
        }
        setFeed(next);
      },
    );
    loadPage.current = pager.load;
    const timer = initial.page ? undefined : window.setTimeout(pager.load, q ? 160 : 0);
    return () => {
      window.clearTimeout(timer);
      pager.cancel();
      loadPage.current = null;
    };
  }, [entry, key, q, tag, sort, order]);

  const nextCursor = feed.page?.nextCursor;
  useEffect(() => {
    const target = sentinel.current;
    if (
      !target ||
      !nextCursor ||
      feed.status !== "ready" ||
      typeof IntersectionObserver === "undefined"
    )
      return;
    const load = loadPage.current;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          observer.disconnect();
          void load?.();
        }
      },
      { rootMargin: "0px 0px 240px" },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [nextCursor, feed.status]);

  const filtered = Boolean(q || tag);
  const tags = tagCounts.map(({ label }) => label);
  const quickTags = useMemo(
    () =>
      [...tagCounts]
        .sort((a, b) => b.count - a.count)
        .slice(0, 4)
        .map(({ label }) => label),
    [tagCounts],
  );
  const activeKey = tagKey(tag);
  const activeTag = tags.find((label) => tagKey(label) === activeKey) ?? tag;
  const choices = ["", ...quickTags];
  if (activeTag && !quickTags.includes(activeTag)) choices.push(activeTag);
  const recipes = feed.page?.items ?? [];
  return (
    <section className="w-full pt-3 text-ink">
      <ToolbarActions>
        <Link
          to="/recipes/new"
          aria-label={copy.add}
          className={buttonClassName("primary", toolbarButtonClassName)}
        >
          <Plus className="size-4" aria-hidden="true" />
          <span className={toolbarLabelClassName}>{copy.add}</span>
        </Link>
      </ToolbarActions>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,18rem)_auto]">
        <h1 className={cn(pageTitleClassName, "col-span-full sm:col-span-1")}>{copy.library}</h1>
        <div className="flex h-10 min-w-0 items-center gap-2 rounded-xl bg-muted px-3 text-subtle focus-within:ring-2 focus-within:ring-ink/40">
          <Search aria-hidden="true" className="size-4 shrink-0" />
          <input
            aria-label={copy.search}
            placeholder={copy.search}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            type="text"
            className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-subtle"
          />
          {query && (
            <button
              aria-label={copy.clearSearch}
              type="button"
              onClick={() => setQuery("")}
              className="-me-1 rounded-full p-1.5 text-subtle hover:text-ink"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
        <LibrarySortMenu />
      </div>
      {choices.length > 1 && (
        <nav aria-label={copy.tags} className="mt-3 flex flex-wrap items-center gap-1.5 sm:mt-4">
          {choices.map((value, index) => (
            <button
              key={value}
              type="button"
              aria-pressed={value === activeTag}
              title={value || copy.all}
              onClick={() => setTag(value)}
              className={cn(
                filterStyle(value === activeTag),
                "max-w-[min(40vw,10rem)] truncate",
                index > 1 && value !== activeTag && "hidden sm:block",
              )}
            >
              {value || copy.all}
            </button>
          ))}
          {tags.length > 1 && (
            <Popover
              label={copy.tags}
              triggerClassName={cn(
                "min-h-8 gap-1 bg-transparent px-2 py-1 text-xs font-medium text-subtle hover:bg-muted hover:text-ink",
                tags.length <= 4 && "sm:hidden",
              )}
              trigger={
                <>
                  {copy.tags}
                  <ChevronDown className="size-3.5" aria-hidden="true" />
                </>
              }
            >
              {(close) => (
                <div className="flex w-72 max-w-[calc(100vw-4rem)] flex-wrap gap-1.5 p-0.5">
                  {["", ...tags].map((value) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={value === activeTag}
                      className={cn(
                        filterStyle(value === activeTag),
                        "max-w-full break-words text-start",
                      )}
                      onClick={() => {
                        setTag(value);
                        close();
                      }}
                    >
                      {value || copy.all}
                    </button>
                  ))}
                </div>
              )}
            </Popover>
          )}
        </nav>
      )}
      {recipes.length > 0 ? (
        <>
          <div
            aria-busy={feed.status === "loading"}
            className="mt-2 grid grid-cols-1 sm:mt-5 sm:grid-cols-2 sm:gap-x-5 sm:gap-y-6 lg:grid-cols-3 xl:grid-cols-4"
          >
            {recipes.map((recipe) => (
              <RecipeCard key={recipe.id} recipe={recipe} copy={copy} onTag={setTag} />
            ))}
          </div>
          {nextCursor && (
            <div ref={sentinel} className="mt-5 flex flex-col items-center gap-2 text-sm">
              {feed.status === "error" && (
                <p role="alert" className="text-subtle">
                  {copy.loadMoreError}
                </p>
              )}
              {feed.status === "loading" ? (
                <p role="status" className="py-2 text-subtle">
                  {copy.loadingMore}
                </p>
              ) : (
                <Button
                  className={toolbarButtonClassName}
                  onClick={() => void loadPage.current?.()}
                >
                  {feed.status === "error" ? copy.retry : copy.loadMore}
                </Button>
              )}
            </div>
          )}
        </>
      ) : feed.status === "error" ? (
        <div role="alert" className="grid justify-items-center gap-4 py-24 text-center">
          <p>{copy.loadError}</p>
          <Button
            onClick={() => {
              setTagRetry((n) => n + 1);
              void loadPage.current?.();
            }}
          >
            {copy.retry}
          </Button>
        </div>
      ) : feed.status === "loading" ? (
        <p role="status" className="py-20 text-center text-sm text-subtle">
          {copy.loading}
        </p>
      ) : (
        <div className="mt-4 flex min-h-64 flex-col items-center justify-center gap-2.5 rounded-2xl border border-line px-5 py-10 text-center sm:min-h-72">
          <span className="mb-1 grid size-11 place-items-center rounded-xl bg-muted text-subtle">
            {filtered ? (
              <Search className="size-5 stroke-[1.5]" />
            ) : (
              <BookOpen className="size-5 stroke-[1.5]" />
            )}
          </span>
          <h2 className="text-xl font-semibold tracking-tight">
            {filtered ? copy.noMatches : copy.noRecipes}
          </h2>
          <p className="max-w-sm text-sm leading-6 text-subtle">
            {filtered ? copy.searchHint : copy.emptyHint}
          </p>
          {filtered ? (
            <Button
              className="mt-2"
              onClick={() => {
                setQuery("");
                setTag("");
              }}
            >
              {copy.reset}
            </Button>
          ) : (
            <Link to="/recipes/new" className={buttonClassName("primary", "mt-2")}>
              {copy.createFirst}
            </Link>
          )}
        </div>
      )}
    </section>
  );
}
