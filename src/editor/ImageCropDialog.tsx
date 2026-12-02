import { useRef, useState } from "react";
import ReactCrop, {
  centerCrop,
  convertToPixelCrop,
  makeAspectCrop,
  type PercentCrop,
} from "react-image-crop";
import "react-image-crop/dist/ReactCrop.css";
import { Button, Dialog } from "../components/ui";
import type { EditorMessages } from "../i18n/editor";
import type { Attachment } from "./draft";

// Matches maxImageEdge in kitchenette-server/media.go.
const maxCropEdge = 2560;
const cropPresets = [
  { label: "1:1", aspect: 1 },
  { label: "4:3", aspect: 4 / 3 },
  { label: "16:9", aspect: 16 / 9 },
];
const cropShortcutStyle = "min-h-8 rounded-md px-2.5 text-xs tabular-nums";

export function ImageCropDialog({
  photo,
  messages: m,
  onClose,
  onApply,
}: {
  photo: Attachment;
  messages: EditorMessages;
  onClose: () => void;
  onApply: (file: File) => void;
}) {
  const image = useRef<HTMLImageElement>(null);
  const cancelled = useRef(false);
  const [crop, setCrop] = useState<PercentCrop>();
  const [encoding, setEncoding] = useState(false);
  const [error, setError] = useState(false);

  function cancel() {
    cancelled.current = true;
    onClose();
  }

  function resetCrop() {
    setCrop({ unit: "%", x: 0, y: 0, width: 100, height: 100 });
    setError(false);
  }

  function selectAspect(aspect: number) {
    const source = image.current;
    if (!source?.naturalWidth || !source.naturalHeight) return;
    const { naturalWidth: width, naturalHeight: height } = source;
    const largest = makeAspectCrop({ unit: "%", width: 100 }, aspect, width, height);
    setCrop(centerCrop(largest, width, height));
    setError(false);
  }

  async function apply() {
    const source = image.current;
    if (!source || !crop?.width || !crop.height || encoding) return;
    cancelled.current = false;
    setEncoding(true);
    setError(false);
    try {
      const area = convertToPixelCrop(crop, source.naturalWidth, source.naturalHeight);
      const scale = Math.min(1, maxCropEdge / Math.max(area.width, area.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(area.width * scale));
      canvas.height = Math.max(1, Math.round(area.height * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Canvas unavailable");
      context.drawImage(
        source,
        area.x,
        area.y,
        area.width,
        area.height,
        0,
        0,
        canvas.width,
        canvas.height,
      );
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("Image encoding failed");
      if (cancelled.current || source !== image.current) return;
      const name = `${photo.name.replace(/\.[^.]+$/, "")}.png`;
      onApply(new File([blob], name, { type: blob.type }));
    } catch {
      setError(true);
    } finally {
      setEncoding(false);
    }
  }

  return (
    <Dialog
      open
      title={m.cropPhoto}
      onClose={cancel}
      className="flex h-[min(90dvh,42rem)] max-w-2xl flex-col [@media(max-height:30rem)]:p-3"
    >
      <div className="flex min-h-0 flex-1 items-center justify-center rounded-xl bg-muted p-2 [container-type:size]">
        <ReactCrop
          className="max-h-[100cqh]"
          crop={crop}
          onChange={(_, percent) => setCrop(percent)}
          keepSelection
          ruleOfThirds
          disabled={!crop || encoding}
        >
          <img
            ref={image}
            src={photo.url}
            alt={photo.name}
            onLoad={resetCrop}
            onError={() => setError(true)}
          />
        </ReactCrop>
      </div>
      <p className="mt-3 text-sm text-subtle">{m.cropHint}</p>
      {(/\.(gif|webp|apng|png)$/i.test(photo.name) ||
        /image\/(gif|webp|png)/.test(photo.file?.type ?? "")) && (
        <p className="mt-1 text-sm text-subtle">{m.cropStill}</p>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm">
          {m.cropError}
        </p>
      )}
      <div className="mt-4 flex flex-wrap items-center justify-end gap-2 max-sm:[&>button]:px-3">
        <fieldset className="me-auto flex items-center gap-1" disabled={!crop || encoding}>
          <legend className="sr-only">{m.cropRatio}</legend>
          {cropPresets.map(({ label, aspect }) => (
            <Button key={label} className={cropShortcutStyle} onClick={() => selectAspect(aspect)}>
              {label}
            </Button>
          ))}
          <Button className={cropShortcutStyle} variant="ghost" onClick={resetCrop}>
            {m.resetCrop}
          </Button>
        </fieldset>
        <Button onClick={cancel}>{m.cancelCrop}</Button>
        <Button
          variant="primary"
          disabled={encoding || !crop?.width || !crop.height}
          onClick={apply}
        >
          {m.applyCrop}
        </Button>
      </div>
    </Dialog>
  );
}
