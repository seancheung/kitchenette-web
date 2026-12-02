import { Download, LoaderCircle, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { useApp } from "../app/context";
import { archiveText } from "../i18n/archives";
import { ApiError } from "../lib/api";
import { archiveExportUrl, type ImportResult, importRecipeArchive } from "../lib/archive";
import { Button, buttonClassName, Dialog, toolbarButtonClassName } from "./ui";

export function ArchiveDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { lang, refreshLibrary } = useApp();
  const m = archiveText[lang];
  const picker = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState<"invalid" | "tooLarge" | "failed" | null>(null);

  async function importFile(file: File) {
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const counts = await importRecipeArchive(file);
      setResult(counts);
      if (counts.imported > 0) refreshLibrary();
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 413) setError("tooLarge");
      else if (cause instanceof ApiError && [400, 415, 422].includes(cause.status))
        setError("invalid");
      else setError("failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} title={m.title} onClose={onClose}>
      <div className="grid justify-items-start gap-2">
        <a
          href={archiveExportUrl()}
          download
          className={buttonClassName("secondary", toolbarButtonClassName)}
        >
          <Download className="size-4" aria-hidden />
          {m.exportButton}
        </a>
        <p className="text-sm leading-6 text-subtle">{m.exportHint}</p>
      </div>
      <div className="mt-4 grid justify-items-start gap-2 border-t border-line pt-4">
        <input
          ref={picker}
          hidden
          type="file"
          accept=".zip,application/zip,application/x-zip-compressed"
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = "";
            if (file && !busy) void importFile(file);
          }}
        />
        <Button
          className={toolbarButtonClassName}
          disabled={busy}
          onClick={() => picker.current?.click()}
        >
          {busy ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden />
          ) : (
            <Upload className="size-4" aria-hidden />
          )}
          {busy ? m.importing : m.importButton}
        </Button>
        <p className="text-sm leading-6 text-subtle">{m.importHint}</p>
        {result && (
          <p role="status" className="text-sm">
            {m.result(result.imported)}
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm">
            {m[error]}
          </p>
        )}
      </div>
    </Dialog>
  );
}
