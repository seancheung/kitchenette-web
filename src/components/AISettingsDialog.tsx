import { useEffect, useId, useRef, useState } from "react";
import { useApp } from "../app/context";
import { inputStyle } from "../editor/fields";
import { aiSettingsText } from "../i18n/aiSettings";
import { type AISettings, type AISettingsInput, aiApi } from "../lib/ai";
import { cn } from "../lib/cn";
import { Button, Dialog } from "./ui";

const baseUrls = {
  openai: "https://api.openai.com/v1",
  anthropic: "https://api.anthropic.com/v1",
};

function cleanUrl(value: string) {
  return value.trim().replace(/\/+$/, "");
}

function validBaseUrl(value: string) {
  try {
    const url = new URL(value);
    return (
      ["http:", "https:"].includes(url.protocol) &&
      !url.username &&
      !url.password &&
      !url.search &&
      !url.hash
    );
  } catch {
    return false;
  }
}

export function AISettingsDialog({
  onClose,
  onSaved,
}: {
  onClose: () => void;
  onSaved?: (settings: AISettings) => void;
}) {
  const { lang } = useApp();
  const copy = aiSettingsText[lang];
  const [saved, setSaved] = useState<AISettings | null>(null);
  const [provider, setProvider] = useState<AISettings["provider"]>("openai");
  const [baseUrl, setBaseUrl] = useState("");
  const [model, setModel] = useState("");
  const [key, setKey] = useState("");
  const [remove, setRemove] = useState(false);
  const [saving, setSaving] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState<"loadError" | "saveError" | "urlError" | null>(null);
  const urlRef = useRef<HTMLInputElement>(null);
  const mounted = useRef(false);
  const fields = useId();
  const sameService = saved?.provider === provider && cleanUrl(saved.baseUrl) === cleanUrl(baseUrl);
  const hasKey = sameService && saved?.hasApiKey;

  // biome-ignore lint/correctness/useExhaustiveDependencies: Retrying reloads the saved settings.
  useEffect(() => {
    const controller = new AbortController();
    mounted.current = true;
    setError(null);
    aiApi
      .settings(controller.signal)
      .then((settings) => {
        if (controller.signal.aborted) return;
        setSaved(settings);
        setProvider(settings.provider);
        setBaseUrl(settings.baseUrl);
        setModel(settings.model);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError("loadError");
      });
    return () => {
      mounted.current = false;
      controller.abort();
    };
  }, [attempt]);

  function selectProvider(next: AISettings["provider"]) {
    if (next === provider) return;
    setProvider(next);
    setBaseUrl(next === saved?.provider ? saved.baseUrl : baseUrls[next]);
    setModel(next === saved?.provider ? saved.model : "");
    setKey("");
    setRemove(false);
  }

  async function save() {
    if (saving) return;
    const endpoint = cleanUrl(baseUrl);
    if (!validBaseUrl(endpoint)) {
      setError("urlError");
      urlRef.current?.focus();
      return;
    }
    const input: AISettingsInput = { provider, baseUrl: endpoint, model: model.trim() };
    if (key.trim()) input.apiKey = key.trim();
    else if (remove && hasKey) input.apiKey = "";
    setError(null);
    setSaving(true);
    try {
      const settings = await aiApi.saveSettings(input);
      if (mounted.current) {
        onSaved?.(settings);
        onClose();
      }
    } catch {
      if (mounted.current) setError("saveError");
    } finally {
      if (mounted.current) setSaving(false);
    }
  }

  return (
    <Dialog
      open
      title={copy.title}
      onClose={() => {
        if (!saving) onClose();
      }}
    >
      {!saved ? (
        <div className="space-y-3 text-sm">
          {error === "loadError" ? (
            <>
              <p role="alert">{copy.loadError}</p>
              <Button className="min-h-8 px-3" onClick={() => setAttempt((n) => n + 1)}>
                {copy.retry}
              </Button>
            </>
          ) : (
            <p role="status" className="text-subtle">
              {copy.loading}
            </p>
          )}
        </div>
      ) : (
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            event.stopPropagation();
            void save();
          }}
        >
          <fieldset disabled={saving} className="grid min-w-0 gap-4 text-sm">
            <fieldset>
              <legend className="mb-1.5 font-medium">{copy.provider}</legend>
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
                {(["openai", "anthropic"] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={option === provider}
                    onClick={() => {
                      setError(null);
                      selectProvider(option);
                    }}
                    className={cn(
                      "min-h-8 rounded-lg px-2 text-sm text-subtle hover:text-ink",
                      option === provider && "bg-surface font-medium text-ink shadow-sm",
                    )}
                  >
                    {copy[option]}
                  </button>
                ))}
              </div>
            </fieldset>
            <label className="grid min-w-0 gap-1.5">
              <span className="font-medium">{copy.baseUrl}</span>
              <input
                ref={urlRef}
                type="url"
                autoComplete="off"
                spellCheck={false}
                placeholder={baseUrls[provider]}
                value={baseUrl}
                aria-invalid={error === "urlError"}
                aria-describedby={error === "urlError" ? `${fields}-error` : undefined}
                onChange={(event) => {
                  setBaseUrl(event.target.value);
                  setError(null);
                  setKey("");
                  setRemove(false);
                }}
                className={inputStyle}
              />
            </label>
            <div className="grid gap-1.5">
              <label htmlFor={`${fields}-model`} className="font-medium">
                {copy.model}
              </label>
              <input
                id={`${fields}-model`}
                autoComplete="off"
                spellCheck={false}
                value={model}
                aria-describedby={`${fields}-model-hint`}
                onChange={(event) => setModel(event.target.value)}
                className={inputStyle}
              />
              <p id={`${fields}-model-hint`} className="text-xs leading-5 text-subtle">
                {copy.modelHint}
              </p>
            </div>
            <div className="grid gap-1.5">
              <div className="flex flex-wrap items-center justify-between gap-x-2">
                <label htmlFor={`${fields}-key`} className="font-medium">
                  {copy.apiKey}
                </label>
                {hasKey && !key && (
                  <button
                    type="button"
                    aria-pressed={remove}
                    onClick={() => setRemove(!remove)}
                    className="rounded text-xs text-subtle underline underline-offset-2 hover:text-ink"
                  >
                    {remove ? copy.undo : copy.removeKey}
                  </button>
                )}
              </div>
              <input
                id={`${fields}-key`}
                type="password"
                autoComplete="new-password"
                spellCheck={false}
                placeholder={hasKey && !remove ? copy.savedKey : copy.optional}
                value={key}
                aria-describedby={`${fields}-key-hint`}
                onChange={(event) => {
                  setKey(event.target.value);
                  setRemove(false);
                }}
                className={inputStyle}
              />
              <p
                id={`${fields}-key-hint`}
                aria-live="polite"
                className="text-xs leading-5 text-subtle"
              >
                {remove
                  ? copy.willRemove
                  : hasKey
                    ? copy.keepKey
                    : saved.hasApiKey
                      ? copy.newEndpoint
                      : copy.keyHint}
              </p>
            </div>
          </fieldset>
          {error && (
            <p id={`${fields}-error`} role="alert" className="mt-3 text-sm text-ink">
              {copy[error]}
            </p>
          )}
          <div className="mt-5 flex justify-end gap-2">
            <Button disabled={saving} onClick={onClose} className="min-h-9 px-3">
              {copy.cancel}
            </Button>
            <Button disabled={saving} type="submit" variant="primary" className="min-h-9 px-3">
              {saving ? copy.saving : copy.save}
            </Button>
          </div>
        </form>
      )}
    </Dialog>
  );
}
