import { useEffect, useMemo, useRef, useState } from "react";
import { getSuggestion, trackSuggestion, type Operation, type SuggestionRow } from "./port-expense-suggestion";

interface Options {
  port: string;
  op: Operation;
  vesselType: string;
  plannedDays: number | null;
  inquiryRef: string;
  // Whether the 3 suggestion lines are shown when the component first appears.
  defaultExpanded?: boolean;
}

// Shared by the Inquiry add overlay and the edit overlay: works out the suggestion for one Port Expenses line and keeps
// the show / hide state of its 3 suggestion lines (yellow icon).
export function usePortExpenseSuggestion({ port, op, vesselType, plannedDays, inquiryRef, defaultExpanded = true }: Options) {
  // Worked out again whenever the port, the operation, the vessel type or the planned port days change.
  const suggestion = useMemo(
    () => (port ? getSuggestion({ port, op, vesselType, plannedDays }) : null),
    [port, op, vesselType, plannedDays],
  );

  const [expanded, setExpanded] = useState(defaultExpanded);
  const iconRef = useRef<HTMLButtonElement>(null);

  // When a suggestion becomes available again (for example the vessel type is changed to a supported type), the 3
  // lines are shown by default.
  const hasSuggestion = suggestion !== null;
  const hadSuggestion = useRef(hasSuggestion);
  useEffect(() => {
    if (hasSuggestion && !hadSuggestion.current) setExpanded(true);
    hadSuggestion.current = hasSuggestion;
  }, [hasSuggestion]);

  // The yellow icon: shows the lines, or hides them again. Only the user showing them is recorded.
  const toggle = () => {
    if (!expanded) {
      trackSuggestion({ event: "list_opened", inquiry: inquiryRef, port, operation: op, vesselType, plannedDays });
    }
    setExpanded((v) => !v);
  };

  // Call after the user has clicked Select on a line: the lines close, the focus goes back to the yellow icon.
  const used = (row: SuggestionRow) => {
    setExpanded(false);
    window.setTimeout(() => iconRef.current?.focus(), 0);
    trackSuggestion({
      event: "row_used",
      inquiry: inquiryRef,
      port,
      operation: op,
      vesselType,
      plannedDays,
      option: row.key === "typical" ? "Typical" : row.key === "high" ? "High" : "Last call",
      suggestedAmount: row.amount,
      rateEntered: row.amount,
    });
  };

  return { suggestion, expanded, setExpanded, iconRef, toggle, used };
}
