import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, ChevronUp, Info, TriangleAlert } from "lucide-react";
import type { Suggestion, SuggestionRow } from "./port-expense-suggestion";

interface TriggerProps {
  suggestion: Suggestion;
  onOpen: () => void;
  onSelect: (row: SuggestionRow) => void;
}

const money = (value: number) => `$${value.toLocaleString("en-US")}`;

const CONFIDENCE_STYLE: Record<string, string> = {
  High: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Medium: "bg-amber-50 text-amber-700 border-amber-200",
  Low: "bg-red-50 text-red-700 border-red-200",
};

// Yellow info icon shown in the Rate cell of the Port Expenses line. It opens the "Suggested Port Expenses" list.
// Nothing is ever filled in until the user clicks a row of the list.
export function PortExpenseSuggestionTrigger({ suggestion, onOpen, onSelect }: TriggerProps) {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const close = () => {
    setOpen(false);
    buttonRef.current?.focus();
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label="Suggested Port Expenses"
        aria-haspopup="dialog"
        aria-expanded={open}
        title="Suggested Port Expenses"
        onClick={() => {
          if (!open) onOpen();
          setOpen((v) => !v);
        }}
        className="inline-flex items-center justify-center size-[18px] rounded-full bg-yellow-400 text-white hover:bg-yellow-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-yellow-600 shrink-0"
      >
        <Info className="size-3.5" strokeWidth={3} />
      </button>
      {open && (
        <SuggestionPopover
          anchor={buttonRef}
          suggestion={suggestion}
          onClose={close}
          onSelect={(row) => {
            onSelect(row);
            setOpen(false);
          }}
        />
      )}
    </>
  );
}

interface PopoverProps {
  anchor: React.RefObject<HTMLButtonElement | null>;
  suggestion: Suggestion;
  onClose: () => void;
  onSelect: (row: SuggestionRow) => void;
}

const WIDTH = 400;

function SuggestionPopover({ anchor, suggestion, onClose, onSelect }: PopoverProps) {
  const popRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const [showHow, setShowHow] = useState(false);

  const place = () => {
    const el = anchor.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const h = popRef.current?.offsetHeight ?? 0;
    const left = Math.max(8, Math.min(window.innerWidth - WIDTH - 8, r.right - WIDTH));
    // Open below the icon; when the list does not fit there, open above it, or slide up as far as needed.
    let top = r.bottom + 6;
    if (top + h > window.innerHeight - 8) {
      const above = r.top - 6 - h;
      top = above >= 8 ? above : Math.max(8, window.innerHeight - 8 - h);
    }
    // Same place as before: return the old state so React skips the update (no render loop).
    setPos((prev) => (prev && prev.left === left && prev.top === top ? prev : { left, top }));
  };

  // Measured after every render of the list, so it also moves when the explanation is opened or closed.
  useLayoutEffect(() => {
    place();
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (popRef.current?.contains(t) || anchor.current?.contains(t)) return;
      onClose();
    };
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("mousedown", onDown);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    popRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, []);

  if (!pos) return null;

  return createPortal(
    <div
      ref={popRef}
      role="dialog"
      aria-label={`Suggested Port Expenses, ${suggestion.title}`}
      tabIndex={-1}
      style={{ position: "fixed", left: pos.left, top: pos.top, width: WIDTH, maxHeight: "calc(100vh - 16px)", zIndex: 100 }}
      className="bg-white rounded-lg border border-gray-200 shadow-[0_8px_30px_rgba(0,0,0,0.18)] text-left font-sans outline-none overflow-y-auto"
    >
      {/* Title */}
      <div className="px-4 pt-3 pb-2 border-b border-gray-100">
        <div className="text-[13px] font-semibold text-gray-900">
          Suggested Port Expenses <span className="font-normal text-gray-500">{suggestion.title}</span>
        </div>
        <div className="mt-1 flex items-center flex-wrap gap-x-3 gap-y-1 text-[12px] text-gray-600">
          <span>{suggestion.rangeText}</span>
          <span className="flex items-center gap-1.5">
            Confidence
            <span className={`px-1.5 py-px rounded border text-[11px] font-medium ${CONFIDENCE_STYLE[suggestion.confidence]}`}>
              {suggestion.confidence}
            </span>
            {suggestion.confidence === "Low" && (
              <span className="px-1.5 py-px rounded bg-red-600 text-white text-[10px] font-semibold uppercase tracking-wide">
                Low confidence
              </span>
            )}
          </span>
        </div>
        <div className="mt-1.5">
          <button
            type="button"
            onClick={() => setShowHow((v) => !v)}
            aria-expanded={showHow}
            className="inline-flex items-center gap-1 text-[12px] text-blue-600 hover:underline"
          >
            By how we have calculated it
            {showHow ? <ChevronUp className="size-3" /> : <ChevronDown className="size-3" />}
          </button>
          {showHow && (
            <p className="mt-1.5 text-[12px] leading-relaxed text-gray-600 bg-gray-50 rounded p-2">{suggestion.explanation}</p>
          )}
        </div>
        {suggestion.warning && (
          <div className="mt-2 flex items-start gap-1.5 text-[12px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-2 py-1.5">
            <TriangleAlert className="size-3.5 mt-px shrink-0" />
            {suggestion.warning}
          </div>
        )}
      </div>

      {/* Rows */}
      <ul className="py-1">
        {suggestion.rows.map((row) => (
          <li key={row.key}>
            <button
              type="button"
              onClick={() => onSelect(row)}
              className="w-full text-left px-4 py-2 hover:bg-yellow-50 focus:bg-yellow-50 focus:outline-none flex items-start justify-between gap-4"
            >
              <span className="min-w-0">
                <span className="block text-[13px] font-medium text-gray-900">{row.name}</span>
                <span className="block text-[12px] text-gray-600 mt-0.5">{row.detail}</span>
                {row.meta && <span className="block text-[11px] text-gray-400 mt-0.5">{row.meta}</span>}
              </span>
              <span className="text-[14px] font-semibold text-gray-900 tabular-nums shrink-0">{money(row.amount)}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className="px-4 py-2 border-t border-gray-100 text-[11px] text-gray-400">
        Click an option to use it as the Rate. You can still change the Rate afterwards.
      </div>
    </div>,
    document.body,
  );
}
