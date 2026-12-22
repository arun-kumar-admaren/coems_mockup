// Version 2.0 helpers for the Insurance module (Lena's list of 07.12.2026, call 10.12.2026,
// answers 15.12.2026): COEMS-26472 (Add / Edit overlay), 26473 (Notes tab), 26475 (listing),
// 26471 (Duplicate + Create for Multiple Vessels). Financials tab (COEMS-26474) is not built here.
import { useState } from "react";
import { Check, ChevronsUpDown, Send, Trash2, X } from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from "./ui/command";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./ui/dialog";
import { cn } from "./ui/utils";
import { TYPE_OF_COVER_V2 } from "./insurance-constants";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface InsNote { id: string; author: string; date: string; text: string }
export interface InsHistory {
  id: string; user: string; at: string;
  type: "Created" | "Added" | "Updated" | "Removed";
  field: string; oldValue?: string; newValue?: string;
}

export const CURRENT_USER = "Nikhil Mathew";

// ─── Lists ────────────────────────────────────────────────────────────────────

// Criterion 7: the new Insurer / Club list replaces the current one.
export const INSURERS_V2 = ["Gard", "Gard M&E", "London P&I", "North Standard", "Norwegian Hull Club (NHC)", "UK Defence Club"];

export const DOCUMENT_OWNERS = ["UHL HQ Chartering"];

export const ENTITY_COVERS = ["Transport insurance", "Professional indemnity"];

// Criterion 4: Entity → only Transport insurance / Professional indemnity; Vessel → all other
// covers incl. the new War Buy Back; Fixture → the same list without War Buy Back.
// COEMS-26474 criterion 14: Hull and Machinery (H&M) and Increased Value (IV) are one Type of Cover.
export const COVER_HMIV = "Hull and Machinery (H&M) + Increased Value (IV)";
export const coverV2 = (t: string) =>
  t === "Hull and Machinery (H&M)" || t === "Increased Value (IV)" ? COVER_HMIV : t;

export function coversFor(relatedTo: string): string[] {
  const others = TYPE_OF_COVER_V2.map(coverV2).filter((c, i, a) => a.indexOf(c) === i && !ENTITY_COVERS.includes(c));
  if (relatedTo === "Entity") return ENTITY_COVERS;
  if (relatedTo === "Vessel") return [...others, "War Buy Back"];
  if (relatedTo === "Fixture") return others;
  return [...others, "War Buy Back", ...ENTITY_COVERS];
}

// ─── Fixtures, scopes and the voyage dates (criterion 6) ──────────────────────

interface VoyageInfo { vessel: string; eta?: string; ata?: string; ets?: string; ats?: string }

// Effective From = arrival at the fixture's first loading port (ETA expected / ATA actual),
// Valid Through = departure from the last discharge port (ETS expected / ATS actual).
export const FIXTURE_VOYAGE: Record<string, VoyageInfo> = {
  "AEW-F-2026-407": { vessel: "MV ATLANTIC PRIDE", eta: "2026-03-02", ata: "2026-03-04", ets: "2026-08-30" },
  "AEW-F-2026-405": { vessel: "MV NORTHERN LIGHT", eta: "2026-05-10", ets: "2026-07-20" },
  "AEW-F-2026-401": { vessel: "MV OCEAN STAR", eta: "2026-01-10", ata: "2026-01-12", ets: "2026-02-18", ats: "2026-02-20" },
  "AEW-F-2026-398": { vessel: "" }, // fixture without a vessel and without voyage dates yet
};

// Scopes carry no voyage: their dates and vessel are entered by hand.
export const SCOPES = ["SCOPE-2026-FLEET-PI", "SCOPE-2026-TANKER-WAR"];
export const FIXTURE_SCOPE_OPTIONS = [...Object.keys(FIXTURE_VOYAGE), ...SCOPES];
export const isScope = (v: string) => SCOPES.includes(v);

type RelFields = { insuranceCategory: string; fixture: string; vessel: string; intendedVessel?: string; policyStartDate: string; policyEndDate: string };

// v1 "Crew" category does not exist in v2.0: those insurances are vessel insurances.
export const relatedToOf = (p: { insuranceCategory: string }) =>
  p.insuranceCategory === "Crew" ? "Vessel" : p.insuranceCategory;

export const hasVoyage = (p: Pick<RelFields, "insuranceCategory" | "fixture">) =>
  relatedToOf(p) === "Fixture" && !!p.fixture && p.fixture in FIXTURE_VOYAGE;

export interface ShownDate { value: string; grey: boolean; note?: string }

export function effDates(p: RelFields): { from: ShownDate; to: ShownDate; followsVoyage: boolean } {
  if (hasVoyage(p)) {
    const v = FIXTURE_VOYAGE[p.fixture];
    const from: ShownDate = v.ata ? { value: v.ata, grey: false, note: "Actual (ATA)" } : v.eta ? { value: v.eta, grey: true, note: "Expected (ETA)" } : { value: "", grey: false };
    const to: ShownDate = v.ats ? { value: v.ats, grey: false, note: "Actual (ATS)" } : v.ets ? { value: v.ets, grey: true, note: "Expected (ETS)" } : { value: "", grey: false };
    return { from, to, followsVoyage: true };
  }
  return {
    from: { value: p.policyStartDate, grey: false },
    to: { value: p.policyEndDate, grey: false },
    followsVoyage: false,
  };
}

// Related Vessel is always filled for Fixture and Vessel insurances.
export function vesselOf(p: RelFields): string {
  if (relatedToOf(p) === "Entity") return "";
  if (hasVoyage(p) && FIXTURE_VOYAGE[p.fixture].vessel) return FIXTURE_VOYAGE[p.fixture].vessel;
  if (p.vessel && p.vessel !== "none") return p.vessel;
  return p.intendedVessel && p.intendedVessel !== "none" ? p.intendedVessel : "";
}

export function fmtDate(iso: string): string {
  const m = iso?.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso || "";
}

// ─── Small UI pieces ──────────────────────────────────────────────────────────

const fieldCls =
  "flex h-10 w-full items-center rounded-md border border-input px-3 text-sm";

/** Read-only date from the voyage: grey while only the expected date exists, black once actual. */
export function ReadOnlyDate({ shown }: { shown: ShownDate }) {
  return (
    <div>
      <div className={cn(fieldCls, "bg-gray-50", shown.grey ? "text-gray-400" : "text-gray-900")}>
        {shown.value ? fmtDate(shown.value) : ""}
      </div>
      <p className="text-[10px] text-gray-400 mt-1">{shown.value ? `${shown.note} · follows the voyage` : "No date in the voyage yet"}</p>
    </div>
  );
}

export function DateText({ shown }: { shown: ShownDate }) {
  if (!shown.value) return <span className="text-gray-400">—</span>;
  return <span className={shown.grey ? "text-gray-400" : "text-gray-900"}>{fmtDate(shown.value)}</span>;
}

export function ReadOnlyText({ value, placeholder }: { value: string; placeholder?: string }) {
  return (
    <div className={cn(fieldCls, "bg-gray-50", value ? "text-gray-900" : "text-gray-400")}>
      {value || placeholder || ""}
    </div>
  );
}

/** Searchable single-select (Related Fixture / Scope, Related Vessel). */
export function SearchableSelect({
  value, onChange, options, placeholder,
}: { value: string; onChange: (v: string) => void; options: string[]; placeholder: string }) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" className={cn(fieldCls, "justify-between bg-background text-left", !value && "text-muted-foreground")}>
          <span className="truncate">{value || placeholder}</span>
          <ChevronsUpDown className="size-4 opacity-50 shrink-0" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
        <Command>
          <CommandInput placeholder="Search..." />
          <CommandList>
            <CommandEmpty>No result.</CommandEmpty>
            {options.map((o) => (
              <CommandItem key={o} value={o} onSelect={() => { onChange(o); setOpen(false); }}>
                <Check className={cn("size-4 mr-2", value === o ? "opacity-100" : "opacity-0")} />
                {o}
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

/** Searchable multi-select with removable chips (Create for Multiple Vessels). */
export function MultiVesselSelect({
  values, onChange, options,
}: { values: string[]; onChange: (v: string[]) => void; options: string[] }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button type="button" className={cn(fieldCls, "justify-between bg-background text-left text-muted-foreground")}>
            <span>{values.length ? "Add another vessel" : "Select vessels"}</span>
            <ChevronsUpDown className="size-4 opacity-50 shrink-0" />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
          <Command>
            <CommandInput placeholder="Search vessels..." />
            <CommandList>
              <CommandEmpty>No vessel.</CommandEmpty>
              {options.filter((o) => !values.includes(o)).map((o) => (
                <CommandItem key={o} value={o} onSelect={() => onChange([...values, o])}>{o}</CommandItem>
              ))}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {values.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {values.map((v) => (
            <span key={v} className="inline-flex items-center gap-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs pl-2.5 pr-1 py-0.5">
              {v}
              <button type="button" aria-label={`Remove ${v}`} onClick={() => onChange(values.filter((x) => x !== v))}
                className="rounded-full hover:bg-blue-100 p-0.5"><X className="size-3" /></button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Notes tab (COEMS-26473) ──────────────────────────────────────────────────

const initials = (name: string) => name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();

export function NotesTab({
  notes, onAdd, onEdit, onDelete,
}: {
  notes: InsNote[];
  onAdd: (text: string) => void;
  onEdit: (id: string, text: string) => void;
  onDelete: (id: string) => void;
}) {
  const [draft, setDraft] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const submit = () => {
    if (!draft.trim()) return;
    onAdd(draft.trim());
    setDraft("");
  };
  const sorted = [...notes].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") submit(); }}
          placeholder="Add a note..."
        />
        <Button size="icon" className="bg-blue-600 hover:bg-blue-700 text-white shrink-0" disabled={!draft.trim()} onClick={submit} aria-label="Add note">
          <Send className="size-4" />
        </Button>
      </div>

      {sorted.length === 0 ? (
        <p className="text-sm text-gray-400">No notes yet.</p>
      ) : (
        <ul className="space-y-4">
          {sorted.map((n) => {
            const own = n.author === CURRENT_USER;
            const isEditing = editingId === n.id;
            return (
              <li key={n.id} className="group flex gap-3">
                <div className="size-9 shrink-0 rounded-full bg-blue-100 text-blue-700 text-xs font-semibold flex items-center justify-center">{initials(n.author)}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-gray-900">{n.author}</span>
                    <span className="text-xs text-gray-400">{fmtDate(n.date)}</span>
                    {own && !isEditing && (
                      <button type="button" aria-label="Delete note" onClick={() => onDelete(n.id)}
                        className="ml-auto opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-600 transition-opacity">
                        <Trash2 className="size-4" />
                      </button>
                    )}
                  </div>
                  {isEditing ? (
                    <div className="mt-1 flex items-start gap-2">
                      <Textarea value={editText} onChange={(e) => setEditText(e.target.value)} className="min-h-[60px] resize-none" autoFocus />
                      <div className="flex flex-col gap-1">
                        <button type="button" aria-label="Save note" className="text-green-600 hover:text-green-700"
                          onClick={() => { if (editText.trim()) onEdit(n.id, editText.trim()); setEditingId(null); }}><Check className="size-5" /></button>
                        <button type="button" aria-label="Cancel edit" className="text-gray-400 hover:text-gray-600"
                          onClick={() => setEditingId(null)}><X className="size-5" /></button>
                      </div>
                    </div>
                  ) : (
                    <p
                      className={cn("text-sm text-gray-700 mt-0.5 whitespace-pre-wrap", own && "cursor-pointer hover:bg-gray-50 rounded")}
                      onClick={() => { if (own) { setEditingId(n.id); setEditText(n.text); } }}
                      title={own ? "Click to edit" : undefined}
                    >
                      {n.text}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

// ─── History pop-up ───────────────────────────────────────────────────────────

const HISTORY_STYLES: Record<string, string> = {
  Created: "bg-blue-100 text-blue-700",
  Added: "bg-green-100 text-green-700",
  Updated: "bg-amber-100 text-amber-700",
  Removed: "bg-red-100 text-red-700",
};

export function HistoryDialog({
  open, onOpenChange, entries,
}: { open: boolean; onOpenChange: (o: boolean) => void; entries: InsHistory[] }) {
  const sorted = [...entries].sort((a, b) => (a.at < b.at ? 1 : -1));
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>History</DialogTitle>
          <DialogDescription>Every change on this insurance, newest first.</DialogDescription>
        </DialogHeader>
        {sorted.length === 0 ? (
          <p className="text-sm text-gray-400">No history yet.</p>
        ) : (
          <ul className="space-y-3">
            {sorted.map((h) => (
              <li key={h.id} className="border border-gray-100 rounded-lg p-3 text-sm">
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <span className={cn("px-2 py-0.5 rounded font-medium", HISTORY_STYLES[h.type])}>{h.type}</span>
                  <span className="font-medium text-gray-700">{h.user}</span>
                  <span>{fmtDate(h.at)} {h.at.slice(11, 16)}</span>
                </div>
                <p className="mt-1.5 text-gray-800"><span className="font-medium">{h.field}</span></p>
                {h.oldValue !== undefined && <p className="text-gray-500">Previous: {h.oldValue}</p>}
                {h.newValue !== undefined && <p className="text-gray-900">New: {h.newValue}</p>}
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}
