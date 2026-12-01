import { useState } from "react";
import { Search, ChevronLeft, ChevronRight } from "lucide-react";
import { Input } from "./ui/input";
import { cn } from "./ui/utils";
import { VoyageEstimateDetail } from "./voyage-estimate-detail";

// Version 2.0 only: Voyage Estimate as its own sidebar menu. A list of estimates; clicking one opens
// the same estimate screen as in Smart Inbox → Voyage Estimate, where the Port tab has the DA Desk
// (available when the estimate is Firm). All names and figures are made up for the mockup.

type EstimateStatus = "Preplanning" | "Firm";

interface EstimateRow {
  number: string;
  name: string;
  vessel: string;
  status: EstimateStatus;
  createdBy: string;
  createdOn: string;
}

const ESTIMATES: EstimateRow[] = [
  { number: "EST-2026-754-1", name: "Durban - Rotterdam", vessel: "MV FAITH", status: "Firm", createdBy: "Alex Morgan", createdOn: "02/11/2026" },
  { number: "EST-2026-851-2", name: "Rauma - Dung Quat", vessel: "UHL FREEDOM", status: "Preplanning", createdBy: "Jordan Lee", createdOn: "05/11/2026" },
  { number: "EST-2026-1151", name: "Houston - Singapore", vessel: "MV OCEAN PEARL", status: "Preplanning", createdBy: "Sam Rivera", createdOn: "09/11/2026" },
  { number: "EST-2026-1108-1", name: "Antwerp - Lagos", vessel: "MV HELGE", status: "Firm", createdBy: "Alex Morgan", createdOn: "11/11/2026" },
  { number: "EST-2026-1131-1", name: "Shanghai - Copenhagen", vessel: "MV BOREALIS", status: "Preplanning", createdBy: "Casey Brown", createdOn: "16/11/2026" },
  { number: "EST-2026-1141-2", name: "Port Sudan - Jebel Ali", vessel: "MV STELLAR HORIZON", status: "Firm", createdBy: "Jordan Lee", createdOn: "19/11/2026" },
  { number: "EST-2026-1142-2", name: "Durban - Rotterdam", vessel: "UHL FREEDOM", status: "Preplanning", createdBy: "Sam Rivera", createdOn: "23/11/2026" },
  { number: "EST-2026-1143", name: "Rauma - Dung Quat", vessel: "MV FAITH", status: "Preplanning", createdBy: "Casey Brown", createdOn: "26/11/2026" },
];

const FILTERS = ["All", "Preplanning", "Firm"] as const;

export function VoyageEstimate() {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<EstimateRow | null>(null);

  const q = query.trim().toLowerCase();
  const rows = ESTIMATES.filter(
    (r) =>
      (filter === "All" || r.status === filter) &&
      (!q || [r.number, r.name, r.vessel, r.createdBy].some((v) => v.toLowerCase().includes(q)))
  );

  return (
    <div className="flex flex-col h-full bg-[#f8f9fa] w-full relative">
      {/* Status tabs */}
      <div className="px-6 border-b border-gray-200 bg-[#f8f9fa]">
        <div className="flex items-center gap-6">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn(
                "py-4 text-sm font-medium border-b-2",
                filter === f ? "border-[#ffd700] text-gray-900" : "border-transparent text-gray-500 hover:text-gray-700"
              )}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Action bar */}
      <div className="flex items-center justify-between px-6 py-4 bg-[#f8f9fa]">
        <div className="relative w-64">
          <Search className="absolute left-2.5 top-2.5 size-4 text-gray-400" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search estimates..."
            className="pl-9 bg-white border-gray-200 h-9 text-sm focus-visible:ring-1 focus-visible:ring-[#ffd700]"
          />
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto bg-white border-y border-gray-200">
        <div className="min-w-max w-full">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#f8f9fa] border-b border-gray-200 text-[11px] font-medium text-gray-500 uppercase tracking-wider">
                <th className="px-6 py-4 whitespace-nowrap w-[180px]">Estimate Number</th>
                <th className="px-6 py-4 whitespace-nowrap w-[240px]">Estimate Name</th>
                <th className="px-6 py-4 whitespace-nowrap w-[200px]">Vessel Name</th>
                <th className="px-6 py-4 whitespace-nowrap w-[150px]">Status</th>
                <th className="px-6 py-4 whitespace-nowrap w-[180px]">Created By</th>
                <th className="px-6 py-4 whitespace-nowrap w-[120px]">Created On</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-[13px] text-gray-700 bg-white">
              {rows.map((row) => (
                <tr
                  key={row.number}
                  className="hover:bg-gray-50 transition-colors cursor-pointer"
                  onClick={() => setSelected(row)}
                >
                  <td className="px-6 py-3.5 whitespace-nowrap font-medium text-blue-600">{row.number}</td>
                  <td className="px-6 py-3.5 whitespace-nowrap">{row.name}</td>
                  <td className="px-6 py-3.5 whitespace-nowrap">{row.vessel}</td>
                  <td className="px-6 py-3.5 whitespace-nowrap">
                    <span
                      className={cn(
                        "px-2.5 py-1 rounded-full text-[11px] font-medium border",
                        row.status === "Firm"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-amber-50 text-amber-700 border-amber-200"
                      )}
                    >
                      {row.status}
                    </span>
                  </td>
                  <td className="px-6 py-3.5 whitespace-nowrap">{row.createdBy}</td>
                  <td className="px-6 py-3.5 whitespace-nowrap">{row.createdOn}</td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                    No estimates found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Footer */}
      <div className="h-14 px-6 border-t border-gray-200 bg-white flex items-center justify-between text-xs text-gray-500 shrink-0">
        <div>
          Found <span className="font-medium text-gray-900">{rows.length}</span> records
        </div>
        <div className="flex items-center gap-3">
          <button className="p-1 rounded text-gray-400 disabled:opacity-50" disabled>
            <ChevronLeft className="size-4" />
          </button>
          <span>Page 1 of 1</span>
          <button className="p-1 rounded text-gray-400 disabled:opacity-50" disabled>
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>

      {selected && (
        <VoyageEstimateDetail
          key={selected.number}
          estimate={{ number: selected.number, name: selected.name, vessel: selected.vessel }}
          initialStatus={selected.status}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}
