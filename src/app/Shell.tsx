import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import {
  Archive,
  Check,
  ChevronLeft,
  ChevronRight,
  Monitor,
  Moon,
  Settings2,
  Soup,
  Sparkles,
  Sun,
} from "lucide-react";
import { useState } from "react";
import { AISettingsDialog } from "../components/AISettingsDialog";
import { ArchiveDialog } from "../components/ArchiveDialog";
import {
  DialogPresence,
  Popover,
  pageTitleClassName,
  ToolbarTarget,
  toolbarIconButtonClassName,
} from "../components/ui";
import { aiSettingsText } from "../i18n/aiSettings";
import { archiveText } from "../i18n/archives";
import { cn } from "../lib/cn";
import { type Language, type Theme, useApp } from "./context";

const contentWidth = "mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8";

function PreferencesMenu() {
  const { lang, setLang, theme, setTheme, copy } = useApp();
  const [panel, setPanel] = useState<"ai" | "archives" | null>(null);
  const themes = [
    ["system", Monitor],
    ["light", Sun],
    ["dark", Moon],
  ] as const;
  const languages: [Language, string][] = [
    ["en", copy.english],
    ["zh-CN", copy.chinese],
  ];
  return (
    <>
      <Popover
        label={copy.preferences}
        placement="bottom-end"
        trigger={<Settings2 className="size-4" aria-hidden />}
        triggerClassName={toolbarIconButtonClassName}
        className="w-60 p-4"
      >
        {(close) => (
          <div className="space-y-5">
            <div>
              <p className="mb-2 text-xs font-semibold text-subtle">{copy.theme}</p>
              <div className="flex rounded-xl bg-muted p-1">
                {themes.map(([value, Icon]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setTheme(value as Theme)}
                    aria-pressed={theme === value}
                    className={cn(
                      "flex flex-1 flex-col items-center gap-1 rounded-lg p-2 text-xs",
                      theme === value && "bg-surface font-semibold shadow-sm",
                    )}
                  >
                    <Icon size={16} />
                    {copy[value]}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-1 text-xs font-semibold text-subtle">{copy.language}</p>
              {languages.map(([value, name]) => (
                <button
                  key={value}
                  type="button"
                  lang={value}
                  aria-pressed={lang === value}
                  onClick={() => setLang(value)}
                  className="flex w-full items-center justify-between rounded-lg px-2 py-2 text-sm hover:bg-muted"
                >
                  {name}
                  {lang === value && <Check size={15} />}
                </button>
              ))}
            </div>
            <div className="border-t border-line pt-2">
              <button
                type="button"
                onClick={() => {
                  close();
                  setPanel("ai");
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-start text-sm hover:bg-muted"
              >
                <Sparkles className="size-4 text-subtle" aria-hidden />
                {aiSettingsText[lang].title}
                <ChevronRight className="ms-auto size-4 text-subtle" aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => {
                  close();
                  setPanel("archives");
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-start text-sm hover:bg-muted"
              >
                <Archive className="size-4 text-subtle" aria-hidden />
                {archiveText[lang].title}
                <ChevronRight className="ms-auto size-4 text-subtle" aria-hidden />
              </button>
            </div>
          </div>
        )}
      </Popover>
      <DialogPresence>
        {panel === "ai" && <AISettingsDialog onClose={() => setPanel(null)} />}
      </DialogPresence>
      <ArchiveDialog open={panel === "archives"} onClose={() => setPanel(null)} />
    </>
  );
}

export function Shell() {
  const { copy } = useApp();
  const path = useRouterState({ select: (state) => state.location.pathname });
  const [tools, setTools] = useState<HTMLDivElement | null>(null);
  return (
    <ToolbarTarget.Provider value={tools}>
      <div className="min-h-dvh">
        <header className="sticky top-0 z-30 h-16 border-b border-line/70 bg-canvas sm:h-18">
          <div className={cn(contentWidth, "flex h-full items-center gap-2 sm:gap-4")}>
            <Link
              to="/"
              aria-label={copy.brand}
              className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap text-lg font-semibold tracking-tight"
            >
              <Soup className="size-6" strokeWidth={1.6} />
              {copy.brand}
            </Link>
            {path !== "/" && (
              <Link
                to="/"
                className="hidden shrink-0 items-center gap-1 text-sm text-subtle hover:text-ink sm:inline-flex"
              >
                <ChevronLeft size={16} />
                {copy.library}
              </Link>
            )}
            <div ref={setTools} className="ms-auto flex min-w-0 items-center justify-end gap-2" />
            <div className="shrink-0">
              <PreferencesMenu />
            </div>
          </div>
        </header>
        <main className={cn(contentWidth, "pb-12 pt-4 sm:pt-6")}>
          <Outlet />
        </main>
      </div>
    </ToolbarTarget.Provider>
  );
}

export function NotFound() {
  const { copy } = useApp();
  return (
    <section className="py-24 text-center">
      <h1 className={cn(pageTitleClassName, "mb-4")}>{copy.notFound}</h1>
      <Link to="/" className="text-subtle underline underline-offset-4">
        {copy.goHome}
      </Link>
    </section>
  );
}
