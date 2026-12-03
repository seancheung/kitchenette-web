import { Clock3, LoaderCircle, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useApp } from "../app/context";
import { AISettingsDialog } from "../components/AISettingsDialog";
import { Button, Dialog, DialogPresence } from "../components/ui";
import { aiEditorMessages } from "../i18n/aiEditor";
import { editorMessages } from "../i18n/editor";
import { type AIAssistRequest, aiApi } from "../lib/ai";
import { ApiError } from "../lib/api";
import { cn } from "../lib/cn";
import { draftFromAI, isBlankRecipeText, recipeTextForAI } from "./aiDraft";
import { type Draft, localKey } from "./draft";
import { addButtonStyle, inputStyle } from "./fields";

type Mode = AIAssistRequest["mode"];
type Failure =
  | "invalid"
  | "tooLarge"
  | "unconfigured"
  | "failed"
  | "timeout"
  | "auth"
  | "rateLimit"
  | "invalidResult";

function failureFor(error: unknown): Failure {
  if (!(error instanceof ApiError)) return "failed";
  if (error.code === "provider_auth") return "auth";
  if (error.code === "invalid_result") return "invalidResult";
  switch (error.status) {
    case 400:
      return "invalid";
    case 409:
      return "unconfigured";
    case 413:
      return "tooLarge";
    case 429:
      return "rateLimit";
    case 504:
      return "timeout";
    default:
      return "failed";
  }
}

type Preview = { draft: Draft; sources: string[][] };

function DraftPreview({ preview, original }: { preview: Preview; original?: Draft }) {
  const { lang } = useApp();
  const m = editorMessages[lang];
  const { draft, sources } = preview;
  const originalNames = new Set(original?.ingredients.map((row) => row.name.trim().toLowerCase()));
  const originalStepNumbers = new Map(original?.steps.map((row, index) => [row.key, index + 1]));
  return (
    <article className="grid min-w-0 gap-4 break-words text-sm">
      <div className="grid gap-1.5">
        <h3 className="text-lg font-semibold">{draft.title}</h3>
        {draft.description && <p className="whitespace-pre-wrap leading-6">{draft.description}</p>}
        {(draft.tags.length > 0 || draft.minutes) && (
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {draft.tags.map((tag) => (
              <span key={tag} className="max-w-full rounded-full bg-muted px-2 py-1">
                {tag}
              </span>
            ))}
            {draft.minutes && (
              <span className="inline-flex items-center gap-1 text-subtle">
                <Clock3 size={14} aria-hidden />
                {draft.minutes} {m.minuteUnit}
              </span>
            )}
          </div>
        )}
      </div>
      {draft.ingredients.length > 0 && (
        <section>
          <h4 className="mb-1 font-semibold">{m.ingredients}</h4>
          <ul className="divide-y divide-line">
            {draft.ingredients.map((row) => (
              <li key={row.key} className="flex items-baseline justify-between gap-3 py-1.5">
                <span className="min-w-0">
                  {row.name}
                  {original && !originalNames.has(row.name.trim().toLowerCase()) && (
                    <span className="ms-1.5 inline-block rounded-full bg-muted px-1.5 py-0.5 align-middle text-xs text-subtle">
                      {aiEditorMessages[lang].added}
                    </span>
                  )}
                </span>
                <span className="max-w-[50%] text-end text-subtle">
                  {[row.amount, row.unit].filter(Boolean).join(" ")}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {draft.steps.length > 0 && (
        <section>
          <h4 className="mb-2 font-semibold">{m.steps}</h4>
          <ol className="list-decimal space-y-2 ps-5 marker:text-subtle">
            {draft.steps.map((row, index) => (
              <li key={row.key} className="ps-1">
                {row.title && <p className="font-medium">{row.title}</p>}
                {row.body && <p className="whitespace-pre-wrap leading-6">{row.body}</p>}
                {sources[index].length > 1 && (
                  <p className="text-xs text-subtle">
                    {aiEditorMessages[lang].mergedFrom(
                      sources[index]
                        .flatMap((key) => originalStepNumbers.get(key) ?? [])
                        .sort((a, b) => a - b),
                    )}
                  </p>
                )}
                {row.media.length > 0 && (
                  <p className="text-xs text-subtle">
                    {aiEditorMessages[lang].attachments(row.media.length)}
                  </p>
                )}
              </li>
            ))}
          </ol>
        </section>
      )}
    </article>
  );
}

function AssistantDialog({
  mode,
  draft,
  onApply,
  onClose,
}: {
  mode: Mode;
  draft: Draft;
  onApply: (next: Draft) => void;
  onClose: () => void;
}) {
  const { lang } = useApp();
  const m = aiEditorMessages[lang];
  const [input, setInput] = useState("");
  const [candidate, setCandidate] = useState<Preview | null>(null);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);

  const minutes = Number(draft.minutes);
  const incompleteIngredient = draft.ingredients.findIndex(
    (row) => !row.name.trim() && (row.amount.trim() || row.unit.trim()),
  );
  let inputError: string | undefined;
  if (
    mode === "polish" &&
    draft.minutes.trim() &&
    (!Number.isSafeInteger(minutes) || minutes < 1 || minutes > 100000)
  ) {
    inputError = editorMessages[lang].invalidTime;
  } else if (mode === "polish" && incompleteIngredient >= 0) {
    inputError = editorMessages[lang].ingredientRequired.replace(
      "{n}",
      String(incompleteIngredient + 1),
    );
  }

  async function generate() {
    if (controller.current) return;
    const request = new AbortController();
    controller.current = request;
    setPending(true);
    setFailure(null);
    try {
      const payload: AIAssistRequest =
        mode === "extract"
          ? { mode, language: lang, text: input.trim() }
          : {
              mode,
              language: lang,
              recipe: recipeTextForAI(draft),
              instructions: input.trim() || undefined,
            };
      const result = await aiApi.assist(payload, request.signal);
      if (!request.signal.aborted) {
        try {
          setCandidate({
            draft: draftFromAI(draft, result, localKey),
            sources: result.steps.map((step) => step.sourceKeys),
          });
        } catch {
          setFailure("invalidResult");
        }
      }
    } catch (error) {
      if (!request.signal.aborted) setFailure(failureFor(error));
    } finally {
      controller.current = null;
      if (!request.signal.aborted) setPending(false);
    }
  }

  return (
    <>
      <Dialog
        open={!showSettings}
        title={candidate ? m.preview : m.assistant}
        onClose={onClose}
        className="flex max-w-xl flex-col overflow-hidden"
      >
        <div className="-m-1.5 min-h-0 overflow-y-auto p-1.5">
          {candidate ? (
            <DraftPreview preview={candidate} original={mode === "polish" ? draft : undefined} />
          ) : (
            <div className="grid gap-3">
              <p className="text-sm leading-6 text-subtle">
                {mode === "extract" ? m.extractHint : m.polishHint}
              </p>
              {inputError && (
                <p role="alert" className="rounded-xl bg-muted px-3 py-2 text-sm">
                  {inputError}
                </p>
              )}
              <label className="grid gap-1.5 text-sm font-medium">
                {mode === "extract" ? m.source : m.instructions}
                <textarea
                  rows={mode === "extract" ? 6 : 3}
                  className={cn(inputStyle, "resize-y text-sm leading-6 font-normal")}
                  value={input}
                  placeholder={mode === "extract" ? m.sourceHint : m.instructionsHint}
                  disabled={pending}
                  onChange={(event) => setInput(event.target.value)}
                />
              </label>
            </div>
          )}
          {failure && (
            <div className="mt-3 rounded-xl bg-muted px-3 py-2 text-sm" role="alert">
              <p>{m[failure]}</p>
              {(failure === "unconfigured" || failure === "auth" || failure === "failed") && (
                <button
                  type="button"
                  onClick={() => setShowSettings(true)}
                  className="mt-1 rounded-sm font-medium underline underline-offset-2"
                >
                  {m.configure}
                </button>
              )}
            </div>
          )}
        </div>
        <div className="mt-4 flex shrink-0 flex-wrap justify-end gap-2">
          <Button
            className={addButtonStyle}
            onClick={candidate ? () => setCandidate(null) : onClose}
          >
            {candidate ? m.back : m.cancel}
          </Button>
          {candidate ? (
            <Button
              variant="primary"
              className={addButtonStyle}
              onClick={() => {
                onApply(candidate.draft);
                onClose();
              }}
            >
              {m.apply}
            </Button>
          ) : (
            <Button
              variant="primary"
              className={addButtonStyle}
              disabled={pending || Boolean(inputError) || (mode === "extract" && !input.trim())}
              onClick={generate}
            >
              {pending && <LoaderCircle size={15} aria-hidden className="animate-spin" />}
              <span aria-live="polite">{pending ? m.generating : m.generate}</span>
            </Button>
          )}
        </div>
      </Dialog>
      <DialogPresence>
        {showSettings && (
          <AISettingsDialog
            onClose={() => setShowSettings(false)}
            onSaved={() => setFailure(null)}
          />
        )}
      </DialogPresence>
    </>
  );
}

export function RecipeAssistant({
  draft,
  isNew,
  disabled,
  onApply,
}: {
  draft: Draft;
  isNew: boolean;
  disabled: boolean;
  onApply: (next: Draft) => void;
}) {
  const { lang } = useApp();
  const [open, setOpen] = useState(false);
  const mode = isNew && isBlankRecipeText(draft) ? "extract" : "polish";
  return (
    <>
      <Button className={addButtonStyle} disabled={disabled} onClick={() => setOpen(true)}>
        <Sparkles size={15} aria-hidden />
        {aiEditorMessages[lang].assistant}
      </Button>
      <DialogPresence>
        {open && (
          <AssistantDialog
            mode={mode}
            draft={draft}
            onClose={() => setOpen(false)}
            onApply={onApply}
          />
        )}
      </DialogPresence>
    </>
  );
}
