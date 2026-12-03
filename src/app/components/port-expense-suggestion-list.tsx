import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Info, TriangleAlert } from "lucide-react";
import type { Suggestion, SuggestionRow } from "./port-expense-suggestion";

const money = (value: number) => `$ ${value.toLocaleString("en-US")}`;

const CONFIDENCE_STYLE: Record<string, string> = {
  High: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Medium: "bg-amber-50 text-amber-700 border-amber-200",
  Low: "bg-red-50 text-red-700 border-red-200",
};

// The option the user selected last on the Port Expenses line. Kept on the line so it can be marked "Current selection".
export interface PickedSuggestion {
  key: SuggestionRow["key"];
  amount: number; // the amount that was put into the Rate when it was selected
}

interface ToggleProps {
  expanded: boolean;
  onToggle: () => void;
}

// Yellow info icon in the Rate cell of the Port Expenses line. It shows or hides the 3 suggestion lines that sit
// directly under that line. Nothing is ever put into the Rate until the user clicks Select on one of the lines.
export const PortExpenseSuggestionToggle = React.forwardRef<HTMLButtonElement, ToggleProps>(
  function PortExpenseSuggestionToggle({ expanded, onToggle }, ref) {
    return (
      <button
        ref={ref}
        type="button"
        aria-label="Suggested Port Expenses"
        aria-expanded={expanded}
        title={expanded ? "Hide suggested Port Expenses" : "Show suggested Port Expenses"}
        onClick={onToggle}
        className="inline-flex items-center justify-center size-[18px] rounded-full bg-yellow-400 text-white hover:bg-yellow-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-yellow-600 shrink-0"
      >
        <Info className="size-3.5" strokeWidth={3} />
      </button>
    );
  },
);

interface LinesProps {
  suggestion: Suggestion;
  picked?: PickedSuggestion;
  onSelect: (row: SuggestionRow) => void;
  // "add": the Income/Expense table of the add overlay (Account Head, Particulars, Terms, Rate, Qty, Amount, x).
  // "accounting": the Accounting Details table of the edit overlay. Its first column (Cost Category, the port) is a
  // merged cell that already covers these rows, so the rows start at Account Head and the Rate column is further right.
  layout?: "add" | "accounting";
}

// The suggestion lines, as table rows to be placed directly under the Port Expenses line of the Income/Expense table:
// a slim heading row, then Typical (Median), High (P80) and Last Call. Each line: name, info icon with the
// justification, amount, and Select (or the "Current selection" badge).
export function PortExpenseSuggestionLines({ suggestion, picked, onSelect, layout = "add" }: LinesProps) {
  const accent = "shadow-[inset_3px_0_0_#facc15]";
  // Columns in front of the Rate column / after it (the same 7 columns in both layouts).
  const labelSpan = layout === "add" ? 3 : 4;
  const trailingSpan = layout === "add" ? 3 : 2;
  return (
    <>
      <tr className="bg-yellow-50">
        <td colSpan={7} className={`py-2 pl-6 pr-2 ${accent}`}>
          <div className="flex items-center flex-wrap gap-x-3 gap-y-1">
            <span className="text-[12px] font-semibold text-gray-900">
              Suggested Port Expenses <span className="font-normal text-gray-500">{suggestion.title}</span>
            </span>
            <span className="flex items-center gap-1.5 text-[11px] text-gray-600">
              Confidence
              <span className={`px-1.5 py-px rounded border font-medium ${CONFIDENCE_STYLE[suggestion.confidence]}`}>
                {suggestion.confidence}
              </span>
              {suggestion.confidence === "Low" && (
                <span className="px-1.5 py-px rounded bg-red-600 text-white text-[10px] font-semibold uppercase tracking-wide">
                  Low confidence
                </span>
              )}
            </span>
          </div>
          <div className="mt-0.5 text-[11px] text-gray-500">
            {suggestion.basis} · {suggestion.rangeText}
          </div>
          {suggestion.warning && (
            <div className="mt-1.5 inline-flex items-start gap-1.5 text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-2 py-1">
              <TriangleAlert className="size-3.5 mt-px shrink-0" />
              {suggestion.warning}
            </div>
          )}
          <div className="mt-0.5 text-[11px] text-gray-400">
            Select a line to use its amount as the Rate of the Port Expenses line above. You can still change the Rate afterwards.
          </div>
        </td>
      </tr>

      {suggestion.rows.map((row) => {
        const isPicked = picked?.key === row.key;
        // The figures were worked out again (port, port days, vessel type...) after this line was selected.
        const changed = isPicked && picked.amount !== row.amount;
        return (
          <tr key={row.key} className="bg-yellow-50/60 border-b border-yellow-100">
            <td colSpan={labelSpan} className={`py-1.5 pl-6 pr-2 ${accent}`}>
              <div className="flex items-center gap-1.5">
                <span className="text-gray-800 font-medium">{row.name}</span>
                <JustificationInfo row={row} />
              </div>
              {changed && (
                <div className="mt-0.5 text-[11px] text-amber-700">
                  Figures changed since you selected this. The Rate still shows {money(picked.amount)}.
                </div>
              )}
            </td>
            <td className="py-1.5 px-2 text-right text-gray-900 font-semibold tabular-nums">{money(row.amount)}</td>
            <td colSpan={trailingSpan} className="py-1.5 px-2">
              <div className="flex items-center justify-end gap-2">
                {isPicked && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-medium whitespace-nowrap">
                    <Check className="size-3" strokeWidth={3} />
                    Current selection
                  </span>
                )}
                {(!isPicked || changed) && (
                  <button
                    type="button"
                    onClick={() => onSelect(row)}
                    aria-label={`Select ${row.name}, ${money(row.amount)}`}
                    className="px-2.5 py-0.5 rounded border border-yellow-500 bg-white text-[12px] font-medium text-gray-900 hover:bg-yellow-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-yellow-600"
                  >
                    Select
                  </button>
                )}
              </div>
            </td>
          </tr>
        );
      })}
    </>
  );
}

// Grey info icon on each suggestion line: opens a small box with the justification (the logic) of that line.
function JustificationInfo({ row }: { row: SuggestionRow }) {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label={`How ${row.name} was calculated`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center justify-center text-gray-400 hover:text-blue-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-full"
      >
        <Info className="size-3.5" />
      </button>
      {open && (
        <JustificationPopover
          anchor={buttonRef}
          row={row}
          onClose={() => {
            setOpen(false);
            buttonRef.current?.focus();
          }}
        />
      )}
    </>
  );
}

const POPOVER_WIDTH = 340;

function JustificationPopover({
  anchor,
  row,
  onClose,
}: {
  anchor: React.RefObject<HTMLButtonElement | null>;
  row: SuggestionRow;
  onClose: () => void;
}) {
  const popRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);

  const place = () => {
    const el = anchor.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const h = popRef.current?.offsetHeight ?? 0;
    const left = Math.max(8, Math.min(window.innerWidth - POPOVER_WIDTH - 8, r.left - 8));
    // Open below the icon; when it does not fit there, open above it, or slide up as far as needed.
    let top = r.bottom + 6;
    if (top + h > window.innerHeight - 8) {
      const above = r.top - 6 - h;
      top = above >= 8 ? above : Math.max(8, window.innerHeight - 8 - h);
    }
    setPos((prev) => (prev && prev.left === left && prev.top === top ? prev : { left, top }));
  };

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
      aria-label={`How ${row.name} was calculated`}
      tabIndex={-1}
      style={{ position: "fixed", left: pos.left, top: pos.top, width: POPOVER_WIDTH, maxHeight: "calc(100vh - 16px)", zIndex: 100 }}
      className="bg-white rounded-lg border border-gray-200 shadow-[0_8px_30px_rgba(0,0,0,0.18)] text-left font-sans outline-none overflow-y-auto p-3"
    >
      <div className="text-[12px] font-semibold text-gray-900">{row.name}</div>
      <div className="text-[11px] uppercase tracking-wide text-gray-400 mt-0.5 mb-1.5">How we calculated it</div>
      <div className="space-y-1.5">
        {row.justification.map((sentence, i) => (
          <p key={i} className="text-[12px] leading-relaxed text-gray-600">
            {sentence}
          </p>
        ))}
      </div>
    </div>,
    document.body,
  );
}
