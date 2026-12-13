import { forwardRef, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  X,
} from "lucide-react";
import clsx from "clsx";

const buttonVariants = {
  primary: "bg-accent text-primary-ink hover:bg-accent-hover",
  secondary:
    "border border-border bg-surface-raised text-content-primary hover:bg-surface",
  ghost: "text-content-secondary hover:bg-surface-raised hover:text-content-primary",
  danger: "border border-border bg-danger-soft text-danger hover:bg-cancelled hover:text-primary-ink",
};

const buttonSizes = {
  sm: "min-h-8 px-3 text-xs",
  md: "min-h-10 px-4 text-sm",
  lg: "min-h-12 px-5 text-base",
};

export function Button({
  variant = "primary",
  size = "md",
  type = "button",
  loading = false,
  disabled = false,
  className,
  children,
  ...props
}) {
  return (
    <button
      {...props}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={clsx(
        "inline-flex items-center justify-center gap-2 rounded-control font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-50",
        buttonVariants[variant] ?? buttonVariants.primary,
        buttonSizes[size] ?? buttonSizes.md,
        className
      )}
    >
      {children}
    </button>
  );
}

export function Chip({ active = false, onClick, className, children, ...props }) {
  const classes = clsx(
    "inline-flex min-h-9 items-center justify-center rounded-full border px-4 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
    active
      ? "border-accent bg-accent-soft text-content-primary"
      : "border-border bg-surface text-content-secondary hover:bg-surface-raised hover:text-content-primary",
    className
  );

  if (onClick) {
    return (
      <button
        {...props}
        type="button"
        aria-pressed={active}
        onClick={onClick}
        className={classes}
      >
        {children}
      </button>
    );
  }

  return (
    <span {...props} className={classes}>
      {children}
    </span>
  );
}

const badgeVariants = {
  neutral: "border-border bg-surface-raised text-content-secondary",
  confirmed: "border-transparent bg-success-soft text-success",
  pending: "border-transparent bg-warning-soft text-warning",
  cancelled: "border-transparent bg-danger-soft text-danger",
};

export function Badge({ variant = "neutral", className, children, ...props }) {
  return (
    <span
      {...props}
      className={clsx(
        "inline-flex items-center rounded-full border px-2 py-1 text-xs font-semibold",
        badgeVariants[variant] ?? badgeVariants.neutral,
        className
      )}
    >
      {children}
    </span>
  );
}

function FieldFrame({ id, label, hint, error, children, className }) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={clsx("grid gap-2", className)}>
      {label && (
        <label htmlFor={id} className="text-sm font-medium text-content-primary">
          {label}
        </label>
      )}
      {children({ hintId, errorId, describedBy })}
      {hint && (
        <p id={hintId} className="text-xs leading-5 text-content-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-xs leading-5 text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

export const Input = forwardRef(function Input(
  { id, label, hint, error, className, ...props },
  ref
) {
  const generatedId = useId();
  const inputId = id ?? `input-${generatedId}`;

  return (
    <FieldFrame id={inputId} label={label} hint={hint} error={error}>
      {({ describedBy }) => (
        <input
          {...props}
          ref={ref}
          id={inputId}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={
            [props["aria-describedby"], describedBy].filter(Boolean).join(" ") ||
            undefined
          }
          className={clsx(
            "min-h-11 w-full rounded-control border border-border bg-surface px-4 text-sm text-content-primary placeholder:text-content-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent-soft",
            className
          )}
        />
      )}
    </FieldFrame>
  );
});

export const Select = forwardRef(function Select(
  { id, label, hint, error, className, children, ...props },
  ref
) {
  const generatedId = useId();
  const selectId = id ?? `select-${generatedId}`;

  return (
    <FieldFrame id={selectId} label={label} hint={hint} error={error}>
      {({ describedBy }) => (
        <div className="relative">
          <select
            {...props}
            ref={ref}
            id={selectId}
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={
              [props["aria-describedby"], describedBy].filter(Boolean).join(" ") ||
              undefined
            }
            className={clsx(
              "min-h-11 w-full appearance-none rounded-control border border-border bg-surface px-4 pr-10 text-sm text-content-primary focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent-soft",
              className
            )}
          >
            {children}
          </select>
          <ChevronDown
            aria-hidden="true"
            size={16}
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-content-muted"
          />
        </div>
      )}
    </FieldFrame>
  );
});

export function Stepper({
  label = "Quantity",
  value,
  min = 1,
  max = 99,
  onChange,
  className,
}) {
  const labelId = useId();
  const update = (amount) => {
    const nextValue = Math.min(max, Math.max(min, value + amount));
    if (nextValue !== value) onChange(nextValue);
  };

  return (
    <div className={clsx("grid gap-2", className)}>
      <span id={labelId} className="text-sm font-medium text-content-primary">
        {label}
      </span>
      <div
        role="group"
        aria-labelledby={labelId}
        className="inline-flex w-fit items-center gap-3 rounded-control border border-border bg-surface px-2 py-1.5"
      >
        <Button
          variant="ghost"
          size="sm"
          aria-label={`Decrease ${label.toLowerCase()}`}
          disabled={value <= min}
          onClick={() => update(-1)}
          className="h-8 min-h-8 w-8 px-0"
        >
          <Minus aria-hidden="true" size={16} />
        </Button>
        <output
          aria-live="polite"
          aria-label={`${label} count`}
          className="min-w-6 text-center text-sm font-semibold tabular-nums text-content-primary"
        >
          {value}
        </output>
        <Button
          variant="ghost"
          size="sm"
          aria-label={`Increase ${label.toLowerCase()}`}
          disabled={value >= max}
          onClick={() => update(1)}
          className="h-8 min-h-8 w-8 px-0"
        >
          <Plus aria-hidden="true" size={16} />
        </Button>
      </div>
    </div>
  );
}

export function Tabs({ items, value, onChange, label = "Content tabs", className }) {
  const tabRefs = useRef([]);
  const tabId = useId();

  const focusTab = (index) => {
    const normalized = (index + items.length) % items.length;
    onChange(items[normalized].value);
    tabRefs.current[normalized]?.focus();
  };

  const handleKeyDown = (event, index) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      focusTab(index + 1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      focusTab(index - 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      focusTab(0);
    } else if (event.key === "End") {
      event.preventDefault();
      focusTab(items.length - 1);
    }
  };

  return (
    <div
      role="tablist"
      aria-label={label}
      className={clsx(
        "flex min-w-0 gap-1 overflow-x-auto border-b border-border",
        className
      )}
    >
      {items.map((item, index) => {
        const selected = item.value === value;
        return (
          <button
            key={item.value}
            ref={(element) => {
              tabRefs.current[index] = element;
            }}
            id={`${tabId}-tab-${index}`}
            type="button"
            role="tab"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(item.value)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={clsx(
              "shrink-0 border-b-2 px-3 py-3 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
              selected
                ? "border-accent text-content-primary"
                : "border-transparent text-content-secondary hover:text-content-primary"
            )}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

export function Skeleton({ className }) {
  return (
    <div
      aria-hidden="true"
      className={clsx("animate-pulse rounded-control bg-surface-raised", className)}
    />
  );
}

export function EmptyState({
  title,
  description,
  action,
  className,
}) {
  return (
    <div
      aria-live="polite"
      className={clsx(
        "grid justify-items-center gap-2 rounded-card border border-dashed border-border px-5 py-8 text-center",
        className
      )}
    >
      {title && (
        <h2 className="text-lg font-semibold text-content-primary">{title}</h2>
      )}
      {description && (
        <p className="max-w-md text-sm leading-6 text-content-secondary">
          {description}
        </p>
      )}
      {action}
    </div>
  );
}

const toastVariants = {
  neutral: "border-border bg-surface-raised text-content-primary",
  success: "border-border bg-success-soft text-success",
  warning: "border-border bg-warning-soft text-warning",
  danger: "border-border bg-danger-soft text-danger",
};

export function Toast({
  variant = "neutral",
  onClose,
  children,
  className,
}) {
  const isDanger = variant === "danger";
  return (
    <div
      role={isDanger ? "alert" : "status"}
      aria-live={isDanger ? "assertive" : "polite"}
      className={clsx(
        "flex items-start justify-between gap-4 rounded-control border px-4 py-3 text-sm",
        toastVariants[variant] ?? toastVariants.neutral,
        className
      )}
    >
      <div>{children}</div>
      {onClose && (
        <Button
          variant="ghost"
          size="sm"
          aria-label="Dismiss message"
          onClick={onClose}
          className="-mr-2 -mt-1 h-8 min-h-8 w-8 px-0"
        >
          <X aria-hidden="true" size={16} />
        </Button>
      )}
    </div>
  );
}

const focusableSelector =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function useDialog(open, onClose) {
  const titleId = useId();
  const panelRef = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return undefined;

    const previouslyFocused = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        closeRef.current?.();
        return;
      }
      if (event.key !== "Tab" || !panelRef.current) return;

      const focusable = panelRef.current.querySelectorAll(focusableSelector);
      if (!focusable.length) {
        event.preventDefault();
        panelRef.current.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus();
    };
  }, [open]);

  return { titleId, panelRef };
}

function DialogPanel({ open, onClose, title, children, className, drawer = false }) {
  const { titleId, panelRef } = useDialog(open, onClose);
  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={clsx(
          "relative border border-border bg-surface focus:outline-none",
          drawer
            ? "ml-auto h-full w-full max-w-md overflow-y-auto rounded-l-card p-6"
            : "max-h-[calc(100vh-2rem)] w-full max-w-lg overflow-y-auto rounded-card p-6",
          className
        )}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <h2 id={titleId} className="text-xl font-semibold text-content-primary">
            {title}
          </h2>
          <Button
            variant="ghost"
            size="sm"
            aria-label="Close dialog"
            onClick={onClose}
            className="-mr-2 -mt-1 h-8 min-h-8 w-8 px-0"
          >
            <X aria-hidden="true" size={18} />
          </Button>
        </div>
        {children}
      </section>
    </div>,
    document.body
  );
}

export function Modal(props) {
  return <DialogPanel {...props} />;
}

export function Drawer(props) {
  return <DialogPanel {...props} drawer />;
}

export function Rail({
  label = "Horizontal list",
  children,
  className,
  trackClassName,
}) {
  const trackRef = useRef(null);
  const [scrollState, setScrollState] = useState({
    canScrollLeft: false,
    canScrollRight: false,
  });

  const updateScrollState = () => {
    const element = trackRef.current;
    if (!element) return;
    setScrollState({
      canScrollLeft: element.scrollLeft > 1,
      canScrollRight:
        element.scrollLeft + element.clientWidth < element.scrollWidth - 1,
    });
  };

  useEffect(() => {
    const element = trackRef.current;
    if (!element) return undefined;
    updateScrollState();
    const observer = new ResizeObserver(updateScrollState);
    const mutationObserver = new MutationObserver(updateScrollState);
    observer.observe(element);
    mutationObserver.observe(element, { childList: true, subtree: true });
    window.addEventListener("resize", updateScrollState);
    return () => {
      observer.disconnect();
      mutationObserver.disconnect();
      window.removeEventListener("resize", updateScrollState);
    };
  }, []);

  const scroll = (direction) => {
    const element = trackRef.current;
    if (!element) return;
    element.scrollBy({
      left: direction * Math.max(element.clientWidth * 0.75, 240),
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  };

  return (
    <div className={className}>
      <div
        ref={trackRef}
        role="region"
        aria-label={label}
        tabIndex={0}
        onScroll={updateScrollState}
        className={clsx(
          "flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain pb-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
          trackClassName
        )}
      >
        {children}
      </div>
      <div className="mt-3 hidden justify-end gap-2 sm:flex">
        <Button
          variant="secondary"
          size="sm"
          aria-label={`Scroll ${label} left`}
          disabled={!scrollState.canScrollLeft}
          onClick={() => scroll(-1)}
          className="h-9 min-h-9 w-9 px-0"
        >
          <ChevronLeft aria-hidden="true" size={18} />
        </Button>
        <Button
          variant="secondary"
          size="sm"
          aria-label={`Scroll ${label} right`}
          disabled={!scrollState.canScrollRight}
          onClick={() => scroll(1)}
          className="h-9 min-h-9 w-9 px-0"
        >
          <ChevronRight aria-hidden="true" size={18} />
        </Button>
      </div>
    </div>
  );
}
