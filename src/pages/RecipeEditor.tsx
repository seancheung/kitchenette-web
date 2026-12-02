import { useNavigate } from "@tanstack/react-router";
import { AlertCircle, LoaderCircle, Save } from "lucide-react";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { useApp } from "../app/context";
import {
  Button,
  DialogPresence,
  pageTitleClassName,
  ToolbarActions,
  toolbarIconButtonClassName,
} from "../components/ui";
import {
  type Attachment,
  type CachedUpload,
  type Draft,
  fileKind,
  localKey,
  releaseUnusedUploads,
  toDraft,
  toRecipeInput,
} from "../editor/draft";
import { inputStyle, TagField } from "../editor/fields";
import { ImageCropDialog } from "../editor/ImageCropDialog";
import { RecipeAssistant } from "../editor/RecipeAssistant";
import { CoverField, IngredientFields, StepFields } from "../editor/RecipeFields";
import { editorMessages } from "../i18n/editor";
import { api, type Media } from "../lib/api";
import { cn } from "../lib/cn";

export default function RecipeEditor({ id }: { id?: string }) {
  const [attempt, setAttempt] = useState(0);
  return (
    <EditorSession
      key={`${id ?? "new"}-${attempt}`}
      id={id}
      onRetry={() => setAttempt((value) => value + 1)}
    />
  );
}

type ErrorKey =
  | "titleRequired"
  | "titleTooLong"
  | "ingredientRequired"
  | "invalidTime"
  | "invalidImage"
  | "invalidMedia"
  | "tooLarge"
  | "tooManyAttachments"
  | "uploadError"
  | "saveError";
type FormError = { key: ErrorKey; detail?: string };

function EditorSession({ id, onRetry }: { id?: string; onRetry: () => void }) {
  const { lang, libraryRevision, refreshLibrary } = useApp();
  const m = editorMessages[lang];
  const navigate = useNavigate();
  const [draft, setDraft] = useState<Draft>(() => toDraft());
  const [status, setStatus] = useState<"loading" | "error" | "ready">(id ? "loading" : "ready");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [error, setError] = useState<FormError | null>(null);
  const [saving, setSaving] = useState(false);
  const [cropTarget, setCropTarget] = useState<Attachment | null>(null);
  const busy = useRef(false);
  const persistedId = useRef(id);
  const mounted = useRef(false);
  const previewUrls = useRef(new Set<string>());
  const uploadCache = useRef(new Map<File, CachedUpload>());
  const retainedFiles = useRef(new Set<File>());
  const alert = useRef<HTMLDivElement>(null);

  useEffect(() => {
    mounted.current = true;
    const urls = previewUrls.current;
    const uploads = uploadCache.current;
    function onPageHide(event: PageTransitionEvent) {
      if (!event.persisted && !busy.current) releaseUnusedUploads(uploads);
    }
    window.addEventListener("pagehide", onPageHide);
    return () => {
      mounted.current = false;
      window.removeEventListener("pagehide", onPageHide);
      if (!busy.current) releaseUnusedUploads(uploads);
      for (const url of urls) URL.revokeObjectURL(url);
      urls.clear();
    };
  }, []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: Importing recipes can introduce new tag suggestions.
  useEffect(() => {
    let active = true;
    api
      .tags()
      .then((tags) => {
        if (active) setSuggestions(tags);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [libraryRevision]);

  useEffect(() => {
    let active = true;
    if (id) {
      setStatus("loading");
      api
        .getRecipe(id)
        .then((recipe) => {
          if (active) {
            setDraft(toDraft(recipe));
            setStatus("ready");
          }
        })
        .catch(() => {
          if (active) setStatus("error");
        });
    }
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    const attachments = [draft.cover, ...draft.steps.flatMap((step) => step.media)];
    const live = new Set<string>();
    const files = new Set<File>();
    for (const attachment of attachments) {
      if (attachment?.file) {
        live.add(attachment.url);
        files.add(attachment.file);
      }
    }
    retainedFiles.current = files;
    if (!busy.current) releaseUnusedUploads(uploadCache.current, files);
    for (const url of previewUrls.current) {
      if (live.has(url)) continue;
      URL.revokeObjectURL(url);
      previewUrls.current.delete(url);
    }
  }, [draft.cover, draft.steps]);

  useEffect(() => {
    if (error) alert.current?.focus();
  }, [error]);

  function update(changes: Partial<Draft>) {
    setError(null);
    setDraft((current) => ({ ...current, ...changes }));
  }

  function localAttachment(file: File, kind: Media["kind"]): Attachment {
    const url = URL.createObjectURL(file);
    previewUrls.current.add(url);
    return { id: localKey(), name: file.name, kind, file, url };
  }

  function applyCrop(file: File) {
    if (!cropTarget) return;
    setCropTarget(null);
    if (file.size > 256 * 1024 * 1024) {
      setError({ key: "tooLarge" });
      return;
    }
    const replacement = localAttachment(file, "image");
    if (cropTarget === draft.cover) {
      update({ cover: replacement });
    } else {
      update({
        steps: draft.steps.map((row) =>
          row.media.includes(cropTarget)
            ? { ...row, media: row.media.map((item) => (item === cropTarget ? replacement : item)) }
            : row,
        ),
      });
    }
  }

  function pickFiles(files: File[], stepKey?: string) {
    const currentStep = stepKey ? draft.steps.find((row) => row.key === stepKey) : undefined;
    if (stepKey && !currentStep) return;
    if (currentStep && currentStep.media.length + files.length > 60) {
      setError({ key: "tooManyAttachments" });
      return;
    }
    const selected: { file: File; kind: Media["kind"] }[] = [];
    for (const file of files) {
      if (file.size > 256 * 1024 * 1024) {
        setError({ key: "tooLarge" });
        return;
      }
      const kind = fileKind(file);
      if (!kind || (!stepKey && kind !== "image")) {
        setError({ key: stepKey ? "invalidMedia" : "invalidImage" });
        return;
      }
      selected.push({ file, kind });
    }
    const attachments = selected.map(({ file, kind }) => localAttachment(file, kind));
    if (currentStep) {
      update({
        steps: draft.steps.map((row) =>
          row.key === stepKey ? { ...row, media: [...row.media, ...attachments] } : row,
        ),
      });
    } else {
      update({ cover: attachments[0] ?? null });
    }
  }

  function validate(): FormError | null {
    if (!draft.title.trim()) return { key: "titleRequired" };
    if (Array.from(draft.title.trim()).length > 300) return { key: "titleTooLong" };
    if (draft.minutes.trim()) {
      const minutes = Number(draft.minutes);
      if (!Number.isSafeInteger(minutes) || minutes < 1 || minutes > 100000)
        return { key: "invalidTime" };
    }
    const incomplete = draft.ingredients.findIndex(
      (row) => !row.name.trim() && Boolean(row.amount.trim() || row.unit.trim()),
    );
    return incomplete < 0 ? null : { key: "ingredientRequired", detail: String(incomplete + 1) };
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;
    const invalid = validate();
    if (invalid) {
      setError(invalid);
      return;
    }
    busy.current = true;
    setSaving(true);
    setError(null);
    let failure: FormError = { key: "saveError" };
    const previousUploads = new Set(uploadCache.current.keys());
    async function resolveFile(attachment: Attachment): Promise<Media> {
      if (!attachment.file) {
        const { id, name, kind, url } = attachment;
        return { id, name, kind, url };
      }
      const cached = uploadCache.current.get(attachment.file);
      if (cached) {
        // A server restart can remove uploads left by a failed save.
        const needsCheck = previousUploads.delete(attachment.file) && !cached.attached;
        if (!needsCheck || (await api.uploadExists(cached.media.id))) return cached.media;
        uploadCache.current.delete(attachment.file);
      }
      failure = { key: "uploadError", detail: attachment.file.name };
      const stored = await api.upload(attachment.file);
      uploadCache.current.set(attachment.file, { media: stored, attached: false });
      failure = { key: "saveError" };
      return stored;
    }
    try {
      const input = await toRecipeInput(draft, resolveFile);
      const saved = await api.saveRecipe(input, persistedId.current);
      refreshLibrary();
      persistedId.current = saved.id;
      const attached = new Set(saved.steps.flatMap((step) => step.media.map((media) => media.id)));
      if (saved.cover) attached.add(saved.cover.id);
      for (const entry of uploadCache.current.values())
        entry.attached = attached.has(entry.media.id);
      if (mounted.current) await navigate({ to: "/recipes/$id", params: { id: saved.id } });
    } catch {
      if (mounted.current) {
        setError(failure);
      }
    } finally {
      busy.current = false;
      releaseUnusedUploads(
        uploadCache.current,
        mounted.current ? retainedFiles.current : undefined,
      );
      if (mounted.current) setSaving(false);
    }
  }

  if (status !== "ready") {
    return (
      <section
        className="mx-auto flex max-w-3xl flex-col items-start gap-4 py-16 text-subtle"
        aria-live="polite"
      >
        <p>{status === "loading" ? m.loading : m.loadError}</p>
        {status === "error" && (
          <Button variant="secondary" onClick={onRetry}>
            {m.retry}
          </Button>
        )}
      </section>
    );
  }

  return (
    <div className="w-full pt-3 text-ink">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <h1 className={pageTitleClassName}>{id ? m.edit : m.create}</h1>
        <RecipeAssistant draft={draft} isNew={!id} disabled={saving} onApply={update} />
        <ToolbarActions>
          <Button
            type="submit"
            form="recipe-editor-form"
            variant="primary"
            aria-label={saving ? m.saving : m.save}
            title={saving ? m.saving : m.save}
            className={toolbarIconButtonClassName}
            disabled={saving}
          >
            {saving ? (
              <LoaderCircle className="size-4 animate-spin" aria-hidden />
            ) : (
              <Save className="size-4" aria-hidden />
            )}
          </Button>
        </ToolbarActions>
      </div>
      <form id="recipe-editor-form" noValidate onSubmit={save} aria-busy={saving}>
        {error && (
          <div
            ref={alert}
            role="alert"
            tabIndex={-1}
            className="mb-5 flex items-center gap-2 rounded-xl border border-line bg-muted px-4 py-3 text-sm text-ink outline-none"
          >
            <AlertCircle size={18} className="shrink-0" aria-hidden />
            {m[error.key].replace("{n}", error.detail ?? "").replace("{name}", error.detail ?? "")}
          </div>
        )}
        <fieldset
          disabled={saving}
          className="m-0 grid min-w-0 grid-cols-1 items-start gap-y-6 border-0 p-0 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-x-10 lg:gap-y-8"
        >
          <div className="grid min-w-0 gap-4">
            <label className="grid gap-1.5">
              <span className="text-sm font-medium">{m.title}</span>
              <input
                className={cn(inputStyle, "min-h-10 text-base font-medium placeholder:font-normal")}
                aria-required
                value={draft.title}
                onChange={(event) => update({ title: event.target.value })}
              />
            </label>
            <label className="grid gap-1.5">
              <span className="text-sm font-medium">{m.description}</span>
              <textarea
                rows={2}
                className={cn(inputStyle, "resize-y text-sm leading-6")}
                value={draft.description}
                placeholder={m.descriptionHint}
                onChange={(event) => update({ description: event.target.value })}
              />
            </label>
            <div className="grid items-start gap-4 min-[24rem]:grid-cols-[minmax(0,1fr)_8rem]">
              <div className="grid min-w-0 gap-1.5">
                <span className="text-sm font-medium">{m.tags}</span>
                <TagField
                  messages={m}
                  tags={draft.tags}
                  suggestions={suggestions}
                  onChange={(tags) => update({ tags })}
                />
              </div>
              <label className="grid gap-1.5">
                <span className="text-sm font-medium">{m.minutes}</span>
                <span className="flex items-center gap-2 text-xs leading-5 text-subtle">
                  <input
                    type="text"
                    inputMode="numeric"
                    aria-label={m.minutes}
                    placeholder={m.optional}
                    value={draft.minutes}
                    onChange={(event) => update({ minutes: event.target.value })}
                    className={cn(inputStyle, "w-20")}
                  />
                  {m.minuteUnit}
                </span>
              </label>
            </div>
          </div>
          <CoverField
            messages={m}
            cover={draft.cover}
            onCrop={setCropTarget}
            onPick={(files) => pickFiles(files)}
            onRemove={() => update({ cover: null })}
          />
          <IngredientFields
            rows={draft.ingredients}
            messages={m}
            onChange={(ingredients) => update({ ingredients })}
          />
          <StepFields
            rows={draft.steps}
            onCrop={setCropTarget}
            messages={m}
            onChange={(steps) => update({ steps })}
            onPick={(key, files) => pickFiles(files, key)}
          />
        </fieldset>
      </form>
      <DialogPresence>
        {cropTarget && (
          <ImageCropDialog
            photo={cropTarget}
            messages={m}
            onClose={() => setCropTarget(null)}
            onApply={applyCrop}
          />
        )}
      </DialogPresence>
    </div>
  );
}
