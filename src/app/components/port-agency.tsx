import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ChevronDown, ChevronLeft, ChevronRight, Columns3, Filter, ListOrdered, Plus, Search } from "lucide-react";
import { Checkbox } from "./ui/checkbox";
import { Input } from "./ui/input";
import { cn } from "./ui/utils";
import { PortAgencyOverlay } from "./port-agency-overlay";
import {
  AGENT_TYPES,
  Agency,
  AgencyState,
  AgentType,
  agencyCountries,
  agencyPorts,
  allCountries,
  blockPorts,
  byName,
  preferredIdsForPort,
  primaryCountry,
  servesCountry,
  servesPort,
  useAgencyStore,
} from "./port-agency-data";

// Version 2.0 only: the Port Agency listing (Port Agency - listing updates, story B).
//  - opens on Country; the group button order is Country, Agency, Port
//  - new columns Agent Type and Primary Country (Agency view: Show/Hide, Reorder, Add Filter)
//  - second group button All / Preferred Agent / Charterer's Agent in all three views
//  - Country view: the country's preferred agent first, light green; Port view: the port's preferred agents first, light green

type View = "country" | "agency" | "port";
type TypeFilter = "All" | AgentType;

const VIEWS: { key: View; label: string }[] = [
  { key: "country", label: "Country" },
  { key: "agency", label: "Agency" },
  { key: "port", label: "Port" },
];
const TYPE_BUTTONS: TypeFilter[] = ["All", "Preferred Agent", "Charterer's Agent"];

const COLUMNS = [
  { key: "name", label: "Name" },
  { key: "agentType", label: "Agent Type" },
  { key: "countries", label: "Countries of Operation" },
  { key: "primary", label: "Primary Country" },
  { key: "ports", label: "Ports" },
  { key: "rating", label: "Overall Rating" },
] as const;
type ColKey = (typeof COLUMNS)[number]["key"];
const LABEL: Record<ColKey, string> = Object.fromEntries(COLUMNS.map((c) => [c.key, c.label])) as Record<ColKey, string>;

const GREEN = "bg-green-100 hover:bg-green-200";

// ─── small pieces ────────────────────────────────────────────────────────────

function Segmented<T extends string>({ options, value, onChange, labels }: { options: readonly T[]; value: T; onChange: (v: T) => void; labels?: Record<string, string> }) {
  return (
    <div className="flex items-center rounded bg-gray-100 p-1">
      {options.map((o) => (
        <button
          key={o}
          onClick={() => onChange(o)}
          className={cn("whitespace-nowrap rounded px-3 py-1 text-[13px] font-medium", value === o ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700")}
        >
          {labels?.[o] ?? o}
        </button>
      ))}
    </div>
  );
}

function PopMenu({ label, icon, badge, children }: { label: string; icon: React.ReactNode; badge?: number; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex h-9 items-center gap-1.5 rounded border border-gray-300 bg-white px-3 text-[13px] font-medium text-gray-700 hover:bg-gray-50"
      >
        {icon}
        {label}
        {!!badge && <span className="rounded-full bg-[#ffd700] px-1.5 text-[10px] font-semibold text-black">{badge}</span>}
      </button>
      {open && <div className="absolute right-0 top-10 z-30 w-64 rounded-md border border-gray-200 bg-white p-3 text-[13px] shadow-lg">{children}</div>}
    </div>
  );
}

// ─── agencies table (Agency view and the sub-lists of Country and Port) ──────

function AgencyTable({
  agencies,
  cols,
  highlight,
  country,
  onOpen,
  bare,
}: {
  agencies: Agency[];
  cols: ColKey[];
  highlight: Set<string>;
  country?: string;
  onOpen: (id: string) => void;
  bare?: boolean;
}) {
  const store = useAgencyStore();
  const cell = (a: Agency, k: ColKey) => {
    switch (k) {
      case "name":
        return <span className="font-medium text-blue-600">{a.name}</span>;
      case "agentType":
        return (
          <span className={cn("rounded-full border px-2 py-0.5 text-[11px] font-medium", a.agentType === "Preferred Agent" ? "border-blue-200 bg-blue-50 text-blue-700" : "border-amber-200 bg-amber-50 text-amber-700")}>
            {a.agentType}
          </span>
        );
      case "countries":
        return agencyCountries(a).join(", ");
      case "primary":
        return primaryCountry(a);
      case "ports": {
        const list = country
          ? a.blocks.filter((b) => b.country === country).flatMap((b) => blockPorts(store, b))
          : agencyPorts(store, a);
        const text = list.join(", ");
        return <span title={text} className="block max-w-[240px] truncate">{text || "—"}</span>;
      }
      case "rating":
        return a.rating ? `★ ${a.rating.toFixed(1)}` : <span className="text-gray-300">—</span>;
    }
  };
  return (
    <table className={cn("w-full border-collapse text-left", bare && "bg-white")}>
      <thead>
        <tr className="border-b border-gray-200 bg-[#f8f9fa] text-[11px] font-medium uppercase tracking-wider text-gray-500">
          {cols.map((k) => (
            <th key={k} className="whitespace-nowrap px-6 py-3">{LABEL[k]}</th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-gray-100 text-[13px] text-gray-700">
        {agencies.map((a) => (
          <tr key={a.id} onClick={() => onOpen(a.id)} className={cn("cursor-pointer transition-colors", highlight.has(a.id) ? GREEN : "hover:bg-gray-50")}>
            {cols.map((k) => (
              <td key={k} className="whitespace-nowrap px-6 py-3">{cell(a, k)}</td>
            ))}
          </tr>
        ))}
        {agencies.length === 0 && (
          <tr>
            <td colSpan={cols.length} className="px-6 py-10 text-center text-gray-400">No Port Agencies found</td>
          </tr>
        )}
      </tbody>
    </table>
  );
}

// ─── view builders ───────────────────────────────────────────────────────────

interface Line {
  key: string;
  label: string;
  country?: string;
  agencies: Agency[];
  highlight: Set<string>;
}

function countryLines(s: AgencyState, typeOk: (a: Agency) => boolean, q: string): Line[] {
  return allCountries(s)
    .map((c) => {
      const preferred = s.agencies.find((a) => a.blocks.some((b) => b.country === c && b.preferredForCountry));
      let list = s.agencies.filter((a) => servesCountry(a, c) && typeOk(a));
      if (q && !c.toLowerCase().includes(q)) list = list.filter((a) => a.name.toLowerCase().includes(q));
      // the country's preferred agent first (light green), the others alphabetical
      list = [...list].sort((x, y) => (x.id === preferred?.id ? -1 : y.id === preferred?.id ? 1 : byName(x, y)));
      return { key: `country:${c}`, label: c, country: c, agencies: list, highlight: new Set(preferred && list.some((a) => a.id === preferred.id) ? [preferred.id] : []) };
    })
    .filter((l) => l.agencies.length > 0);
}

function portLines(s: AgencyState, typeOk: (a: Agency) => boolean, q: string): Line[] {
  return [...s.ports]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((p) => {
      const prefIds = preferredIdsForPort(s, p.name);
      let list = s.agencies.filter((a) => servesPort(a, p) && typeOk(a));
      if (q && !`${p.name} ${p.country}`.toLowerCase().includes(q)) list = list.filter((a) => a.name.toLowerCase().includes(q));
      // the port's own preferred agent first, then the country's preferred agent, then the others alphabetical
      const rank = (a: Agency) => (prefIds.includes(a.id) ? prefIds.indexOf(a.id) : 99);
      list = [...list].sort((x, y) => rank(x) - rank(y) || byName(x, y));
      return { key: `port:${p.name}`, label: `${p.name}, ${p.country}`, country: p.country, agencies: list, highlight: new Set(prefIds.filter((id) => list.some((a) => a.id === id))) };
    })
    .filter((l) => l.agencies.length > 0);
}

// ─── page ────────────────────────────────────────────────────────────────────

export function PortAgency({ onBack }: { onBack?: () => void }) {
  const store = useAgencyStore();
  const [view, setView] = useState<View>("country"); // AC 1: the listing always opens on Country
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("All"); // AC 3: opens on All
  const [query, setQuery] = useState("");
  const [order, setOrder] = useState<ColKey[]>(COLUMNS.map((c) => c.key));
  const [hidden, setHidden] = useState<Set<ColKey>>(new Set());
  const [filters, setFilters] = useState({ agentType: "", primary: "", country: "" });
  const [expanded, setExpanded] = useState<Set<string>>(new Set(["country:South Africa", "port:Durban"]));
  const [overlay, setOverlay] = useState<string | null | undefined>(undefined); // undefined closed, null Add, id Edit

  const q = query.trim().toLowerCase();
  const typeOk = (a: Agency) => typeFilter === "All" || a.agentType === typeFilter;
  const visibleCols = order.filter((k) => !hidden.has(k));
  const subCols = (exclude: ColKey) => visibleCols.filter((k) => k !== exclude);
  const countries = allCountries(store);

  const agencyRows = store.agencies
    .filter(typeOk)
    .filter((a) => !filters.agentType || a.agentType === filters.agentType)
    .filter((a) => !filters.primary || primaryCountry(a) === filters.primary)
    .filter((a) => !filters.country || servesCountry(a, filters.country))
    .filter(
      (a) =>
        !q ||
        a.name.toLowerCase().includes(q) ||
        agencyCountries(a).some((c) => c.toLowerCase().includes(q)) ||
        agencyPorts(store, a).some((p) => p.toLowerCase().includes(q))
    )
    .sort(byName);

  const lines = view === "country" ? countryLines(store, typeOk, q) : view === "port" ? portLines(store, typeOk, q) : [];
  const filterCount = Object.values(filters).filter(Boolean).length;
  const toggle = (key: string) =>
    setExpanded((p) => {
      const n = new Set(p);
      n.has(key) ? n.delete(key) : n.add(key);
      return n;
    });
  const move = (k: ColKey, d: -1 | 1) =>
    setOrder((o) => {
      const i = o.indexOf(k);
      const j = i + d;
      if (j < 0 || j >= o.length) return o;
      const n = [...o];
      [n[i], n[j]] = [n[j], n[i]];
      return n;
    });

  return (
    <div className="relative flex h-full w-full flex-col bg-[#f8f9fa]">
      {onBack && (
        <div className="flex items-center border-b border-gray-200 bg-white px-8 py-3">
          <button onClick={onBack} className="flex items-center gap-1 text-[13px] font-medium text-gray-600 hover:text-gray-900">
            <ChevronLeft className="size-4" /> BACK
          </button>
        </div>
      )}

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
        <div className="flex flex-wrap items-center gap-3">
          <Segmented options={VIEWS.map((v) => v.key)} value={view} onChange={setView} labels={Object.fromEntries(VIEWS.map((v) => [v.key, v.label]))} />
          <Segmented options={TYPE_BUTTONS} value={typeFilter} onChange={setTypeFilter} />
          <div className="relative w-60">
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search"
              className="h-9 rounded-none border-0 border-b border-gray-300 bg-white pl-3 pr-8 text-sm shadow-none focus-visible:border-gray-500 focus-visible:ring-0"
            />
            <Search className="absolute right-2 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          {view === "agency" && (
            <>
              <PopMenu label="Add Filter" icon={<Filter className="size-3.5" />} badge={filterCount}>
                <div className="space-y-3">
                  <FilterSelect label="Agent Type" value={filters.agentType} onChange={(v) => setFilters({ ...filters, agentType: v })} options={AGENT_TYPES} />
                  <FilterSelect label="Primary Country" value={filters.primary} onChange={(v) => setFilters({ ...filters, primary: v })} options={countries} />
                  <FilterSelect label="Countries of Operation" value={filters.country} onChange={(v) => setFilters({ ...filters, country: v })} options={countries} />
                  <button onClick={() => setFilters({ agentType: "", primary: "", country: "" })} className="text-[12px] text-blue-600 hover:underline">Clear filters</button>
                </div>
              </PopMenu>
              <PopMenu label="Show/Hide" icon={<Columns3 className="size-3.5" />}>
                <div className="space-y-2">
                  {order.map((k) => (
                    <label key={k} className="flex items-center gap-2">
                      <Checkbox
                        checked={!hidden.has(k)}
                        disabled={k === "name"}
                        onCheckedChange={(v) => setHidden((h) => { const n = new Set(h); v === true ? n.delete(k) : n.add(k); return n; })}
                      />
                      {LABEL[k]}
                    </label>
                  ))}
                </div>
              </PopMenu>
              <PopMenu label="Reorder" icon={<ListOrdered className="size-3.5" />}>
                <div className="space-y-1">
                  {order.map((k, i) => (
                    <div key={k} className="flex items-center justify-between rounded px-1 py-0.5 hover:bg-gray-50">
                      <span>{LABEL[k]}</span>
                      <span className="flex gap-0.5">
                        <button disabled={i === 0} onClick={() => move(k, -1)} className="rounded p-1 text-gray-500 hover:bg-gray-100 disabled:opacity-25"><ArrowUp className="size-3.5" /></button>
                        <button disabled={i === order.length - 1} onClick={() => move(k, 1)} className="rounded p-1 text-gray-500 hover:bg-gray-100 disabled:opacity-25"><ArrowDown className="size-3.5" /></button>
                      </span>
                    </div>
                  ))}
                </div>
              </PopMenu>
            </>
          )}
          <button onClick={() => setOverlay(null)} className="flex h-9 items-center gap-1.5 rounded bg-[#ffd700] px-4 text-[13px] font-medium text-black hover:bg-[#e6c200]">
            <Plus className="size-4" /> Add Port Agency
          </button>
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-auto border-y border-gray-200 bg-white">
        {view === "agency" ? (
          <div className="min-w-max">
            <AgencyTable agencies={agencyRows} cols={visibleCols} highlight={new Set()} onOpen={setOverlay} />
          </div>
        ) : (
          <div className="min-w-max">
            <div className="flex items-center justify-end gap-3 border-b border-gray-100 px-6 py-2 text-[12px] text-blue-600">
              <button onClick={() => setExpanded(new Set(lines.map((l) => l.key)))}>Expand All</button>
              <button onClick={() => setExpanded(new Set())}>Collapse All</button>
            </div>
            {lines.map((l) => {
              const open = expanded.has(l.key) || !!q;
              return (
                <div key={l.key} className="border-b border-gray-100">
                  <button onClick={() => toggle(l.key)} className="flex w-full items-center gap-2 px-6 py-3 text-left hover:bg-gray-50">
                    {open ? <ChevronDown className="size-4 text-gray-400" /> : <ChevronRight className="size-4 text-gray-400" />}
                    <span className="text-[13px] font-medium text-gray-900">{l.label}</span>
                    <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] text-gray-500">{l.agencies.length}</span>
                  </button>
                  {open && (
                    <div className="border-t border-gray-100">
                      <AgencyTable
                        bare
                        agencies={l.agencies}
                        cols={subCols(view === "country" ? "countries" : "ports")}
                        highlight={l.highlight}
                        country={view === "country" ? l.country : undefined}
                        onOpen={setOverlay}
                      />
                    </div>
                  )}
                </div>
              );
            })}
            {lines.length === 0 && <div className="px-6 py-16 text-center text-[13px] text-gray-400">No Port Agencies found</div>}
          </div>
        )}
      </div>

      {overlay !== undefined && <PortAgencyOverlay key={overlay ?? "add"} agencyId={overlay} onClose={() => setOverlay(undefined)} />}
    </div>
  );
}

function FilterSelect({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: readonly string[] }) {
  return (
    <div>
      <label className="mb-1 block text-[11px] font-medium text-gray-500">{label}</label>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="h-8 w-full rounded-md border border-gray-300 bg-white px-2 text-[13px]">
        <option value="">Any</option>
        {options.map((o) => (
          <option key={o} value={o}>{o}</option>
        ))}
      </select>
    </div>
  );
}
