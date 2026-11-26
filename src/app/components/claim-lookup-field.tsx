import { useState } from "react";
import { Search, ChevronDown, X } from "lucide-react";
import { Claim, formatClaimNo } from "./claims-types";

// Version 2.0 — Related Claim / Recovery Claim picker (new Overview fields, Lena 16.11.2026):
// any other claim, found by Claim No or description, shown as removable chips like Related Fixture.
// Shared by the main Claims overlay and the Voyage → Incident/Claim sheet.
export function ClaimLookupField({
  value,
  onChange,
  options,
  dropUp = false,
}: {
  value: string[];
  onChange: (val: string[]) => void;
  options: Claim[];
  // Open the list above the field — for fields at the very bottom of a sheet, where a list below would sit behind the footer
  dropUp?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const q = search.toLowerCase();
  // Claims created from a Voyage keep their text in `claimTitle`, the others in `description`
  const text = (c: Claim) => c.description || (c as any).claimTitle || "";

  const available = options.filter(
    (c) =>
      !value.includes(c.id) &&
      (formatClaimNo(c.claimNo, true).toLowerCase().includes(q) || text(c).toLowerCase().includes(q))
  );

  return (
    <div className="space-y-2">
      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {value.map((id) => {
            const c = options.find((o) => o.id === id);
            return (
              <span
                key={id}
                className="inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-100 text-xs font-medium"
              >
                {c ? formatClaimNo(c.claimNo, true) : id}
                <button
                  type="button"
                  onClick={() => onChange(value.filter((x) => x !== id))}
                  className="text-blue-400 hover:text-blue-700 rounded p-0.5 transition-colors"
                >
                  <X className="size-3" />
                </button>
              </span>
            );
          })}
        </div>
      )}

      <div className="relative">
        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          className="flex items-center gap-2 w-full border border-gray-300 hover:border-gray-400 bg-white text-gray-700 px-3 py-1.5 rounded-md text-sm font-medium transition-colors"
        >
          <Search className="size-4 text-gray-400" />
          <span className="flex-1 text-left text-gray-500 font-normal">Search claims…</span>
          <ChevronDown className="size-4 text-gray-400" />
        </button>

        {isOpen && (
          <div className={`absolute left-0 w-full bg-white border border-gray-200 rounded-lg shadow-xl z-[200] ${dropUp ? "bottom-full mb-1" : "top-full mt-1"}`}>
            <div className="p-2 border-b border-gray-100">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-gray-400" />
                <input
                  autoFocus
                  type="text"
                  placeholder="Search by claim no or description…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-sm border border-gray-200 rounded-md focus:outline-none focus:border-blue-400"
                />
              </div>
            </div>
            <div className="max-h-52 overflow-y-auto">
              {available.length === 0 ? (
                <div className="py-5 text-center text-sm text-gray-400">No claims available</div>
              ) : (
                available.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => { onChange([...value, c.id]); setSearch(""); }}
                    className="w-full text-left px-3 py-2.5 hover:bg-gray-50 transition-colors border-b border-gray-50 last:border-0"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-gray-900">{formatClaimNo(c.claimNo, true)}</span>
                      <span className="text-xs text-gray-400">{c.vessel}</span>
                    </div>
                    <div className="text-xs text-gray-500 mt-0.5 truncate">{text(c)}</div>
                  </button>
                ))
              )}
            </div>
          </div>
        )}

        {isOpen && (
          <div className="fixed inset-0 z-[199]" onClick={() => { setIsOpen(false); setSearch(""); }} />
        )}
      </div>
    </div>
  );
}
