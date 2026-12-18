import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Search } from "lucide-react";
import { cn } from "./ui/utils";
import { PortAgentVariant, portAgentGroups, useAgencyStore } from "./port-agency-data";

// Version 2.0 only: the Port Agent / Port Agency dropdown of a port, with the agents that are preferred for
// that port under a "Preferred" heading (Port Agency - Updates stories A AC 6 and C).
//   fixture   → Preferred, Related
//   voyage    → Preferred, Agencies in the port, Agencies in the country
//   estimate  → Preferred, then one list without headings

interface Props {
  port: string;
  variant: PortAgentVariant;
  value: string | null;
  onChange: (agencyId: string) => void;
  placeholder?: string;
  className?: string;
}

export function PortAgentSelect({ port, variant, value, onChange, placeholder = "Select port agent", className }: Props) {
  const store = useAgencyStore();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [rect, setRect] = useState<DOMRect | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const selected = store.agencies.find((a) => a.id === value);
  const q = query.trim().toLowerCase();
  const groups = portAgentGroups(store, port, variant)
    .map((g) => ({ ...g, items: g.items.filter((a) => !q || a.name.toLowerCase().includes(q)) }))
    .filter((g) => g.items.length > 0);

  useLayoutEffect(() => {
    if (open && btnRef.current) setRect(btnRef.current.getBoundingClientRect());
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const close = () => {
      setOpen(false);
      setQuery("");
    };
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (btnRef.current?.contains(t) || panelRef.current?.contains(t)) return;
      close();
    };
    const onScroll = (e: Event) => {
      if (panelRef.current?.contains(e.target as Node)) return;
      close();
    };
    document.addEventListener("mousedown", onDown);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  const pick = (id: string) => {
    onChange(id);
    setOpen(false);
    setQuery("");
  };

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "flex w-full items-center justify-between gap-2 rounded border border-gray-300 bg-white px-2.5 py-1.5 text-left text-[12px] hover:border-gray-400",
          className
        )}
      >
        <span className={cn("truncate", selected ? "text-gray-900" : "text-gray-400")}>{selected ? selected.name : placeholder}</span>
        <ChevronDown className="size-3.5 shrink-0 text-gray-400" />
      </button>

      {open &&
        rect &&
        createPortal(
          <div
            ref={panelRef}
            className="fixed z-[500] overflow-hidden rounded-md border border-gray-200 bg-white text-[12px] shadow-lg"
            style={{
              left: rect.left,
              width: Math.max(rect.width, 260),
              // opens upwards when there is not enough room below the field
              ...(window.innerHeight - rect.bottom < 320 && rect.top > window.innerHeight - rect.bottom
                ? { bottom: window.innerHeight - rect.top + 4 }
                : { top: rect.bottom + 4 }),
            }}
          >
            <div className="flex items-center gap-2 border-b border-gray-100 px-2.5 py-2">
              <Search className="size-3.5 text-gray-400" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Type to search"
                className="w-full bg-transparent text-[12px] outline-none placeholder:text-gray-400"
              />
            </div>
            <div className="max-h-64 overflow-y-auto py-1">
              {groups.length === 0 && <div className="px-3 py-3 text-gray-400">No items found</div>}
              {groups.map((g, gi) => (
                <div key={g.heading ?? `plain-${gi}`}>
                  {g.heading && (
                    <div className="px-3 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wide text-gray-400">{g.heading}</div>
                  )}
                  {g.items.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => pick(a.id)}
                      className={cn("block w-full truncate px-3 py-1.5 text-left hover:bg-gray-50", a.id === value && "bg-amber-50 font-medium")}
                    >
                      {a.name}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
