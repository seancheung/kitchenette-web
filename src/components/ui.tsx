import {
  autoUpdate,
  FloatingFocusManager,
  FloatingOverlay,
  FloatingPortal,
  flip,
  offset,
  type Placement,
  shift,
  useClick,
  useDismiss,
  useFloating,
  useInteractions,
  useRole,
  useTransitionStatus,
} from "@floating-ui/react";
import { X } from "lucide-react";
import {
  type ButtonHTMLAttributes,
  createContext,
  type ReactElement,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useId,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { useApp } from "../app/context";
import { cn } from "../lib/cn";

export const ToolbarTarget = createContext<HTMLElement | null>(null);
export const toolbarButtonClassName = "min-h-9 min-w-9 shrink-0 px-2 min-[400px]:px-3";
export const toolbarIconButtonClassName = "size-9 min-h-9 shrink-0 p-0";
export const pageTitleClassName = "text-2xl font-semibold tracking-tight";
export const sectionTitleClassName = "text-lg font-semibold tracking-tight text-ink sm:text-xl";

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const DialogExitContext = createContext<(() => void) | null>(null);

// Keep the last dialog and its contents mounted until Floating UI finishes the exit.
export function DialogPresence({ children }: { children: ReactElement | false | null }) {
  const open = Boolean(children);
  const [slot, setSlot] = useState({ dialog: children, open, key: 0 });
  if (open !== slot.open || (children && children !== slot.dialog)) {
    setSlot({
      dialog: children || slot.dialog,
      open,
      // Reopening during an exit starts a fresh editing session.
      key: open && !slot.open ? slot.key + 1 : slot.key,
    });
  }
  const release = useCallback(() => setSlot((old) => ({ ...old, dialog: null })), []);
  return (
    <DialogExitContext.Provider key={slot.key} value={open ? null : release}>
      {children || slot.dialog}
    </DialogExitContext.Provider>
  );
}

export function ToolbarActions({ children }: { children: ReactNode }) {
  const target = useContext(ToolbarTarget);
  return target ? createPortal(children, target) : null;
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost";
};

export function buttonClassName(
  variant: NonNullable<ButtonProps["variant"]> = "secondary",
  className?: string,
) {
  return cn(
    "inline-flex min-h-10 items-center justify-center gap-2 rounded-full px-4 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50",
    {
      primary: "bg-accent text-on-accent hover:bg-accent/85",
      secondary: "bg-muted text-ink hover:bg-line",
      ghost: "text-ink hover:bg-muted",
    }[variant],
    className,
  );
}

export function Button({
  className,
  type = "button",
  variant = "secondary",
  ...props
}: ButtonProps) {
  return <button type={type} className={buttonClassName(variant, className)} {...props} />;
}

export function Popover({
  trigger,
  children,
  label,
  triggerClassName,
  className,
  placement = "bottom-start",
}: {
  trigger: ReactNode;
  children: ReactNode | ((close: () => void) => ReactNode);
  label?: string;
  triggerClassName?: string;
  className?: string;
  placement?: Placement;
}) {
  const [open, setOpen] = useState(false);
  const { refs, floatingStyles, context } = useFloating({
    open,
    onOpenChange: setOpen,
    placement,
    strategy: "fixed",
    transform: false,
    middleware: [offset(8), flip({ padding: 12 }), shift({ padding: 12 })],
    whileElementsMounted: autoUpdate,
  });
  const click = useClick(context);
  const dismiss = useDismiss(context);
  const role = useRole(context, { role: "dialog" });
  const { getReferenceProps, getFloatingProps } = useInteractions([click, dismiss, role]);
  const { isMounted, status } = useTransitionStatus(context, {
    duration: reducedMotion.matches ? 0 : 120,
  });
  return (
    <>
      <button
        type="button"
        ref={refs.setReference}
        {...getReferenceProps({ "aria-label": label })}
        className={cn(
          "inline-flex items-center justify-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-sm text-ink hover:bg-line",
          triggerClassName,
        )}
      >
        {trigger}
      </button>
      {isMounted && (
        <FloatingPortal>
          <FloatingFocusManager context={context} modal={false} disabled={!open}>
            <div
              ref={refs.setFloating}
              style={floatingStyles}
              inert={!open}
              data-transition={status}
              data-side={context.placement.split("-")[0]}
              {...getFloatingProps({ "aria-label": label })}
              className={cn(
                "popover-panel z-[70] max-h-[min(65dvh,30rem)] max-w-[calc(100vw-1.5rem)] overflow-y-auto rounded-2xl border border-line/70 bg-surface p-3 text-ink shadow-xl",
                className,
              )}
            >
              {typeof children === "function" ? children(() => setOpen(false)) : children}
            </div>
          </FloatingFocusManager>
        </FloatingPortal>
      )}
    </>
  );
}

export function Dialog({
  open,
  onClose,
  title,
  children,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  className?: string;
}) {
  const { copy } = useApp();
  const titleId = useId();
  const release = useContext(DialogExitContext);
  const visible = open && !release;
  const { refs, context } = useFloating({
    open: visible,
    onOpenChange: (next) => {
      if (!next) onClose();
    },
  });
  const dismiss = useDismiss(context);
  const role = useRole(context, { role: "dialog" });
  const { getFloatingProps } = useInteractions([dismiss, role]);
  const { isMounted, status } = useTransitionStatus(context, {
    duration: reducedMotion.matches ? 0 : 120,
  });
  useEffect(() => {
    if (!isMounted) release?.();
  }, [isMounted, release]);
  if (!isMounted) return null;
  return (
    <FloatingPortal>
      <FloatingOverlay
        lockScroll
        data-transition={status}
        inert={!visible}
        className="dialog-backdrop fixed inset-0 z-50 grid place-items-center bg-scrim p-4 backdrop-blur-[3px]"
      >
        <FloatingFocusManager context={context} initialFocus={refs.floating} disabled={!visible}>
          <div
            ref={refs.setFloating}
            {...getFloatingProps({ "aria-labelledby": titleId, "aria-modal": true })}
            tabIndex={-1}
            className={cn(
              "dialog-panel max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-line/60 bg-surface p-5 text-ink shadow-2xl outline-none sm:p-6",
              className,
            )}
          >
            <header className="mb-3 flex items-center justify-between gap-3">
              <h2 id={titleId} className={sectionTitleClassName}>
                {title}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label={copy.close}
                className="grid size-9 shrink-0 place-items-center rounded-full bg-muted hover:bg-line"
              >
                <X size={17} />
              </button>
            </header>
            {children}
          </div>
        </FloatingFocusManager>
      </FloatingOverlay>
    </FloatingPortal>
  );
}
