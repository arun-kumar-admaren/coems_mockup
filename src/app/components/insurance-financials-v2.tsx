// Version 2.0 — Insurance Financials tab (COEMS-26474): Lena's fields and formulas per Type of
// Cover, with Currency, Deductible and Payment on every insurance. CGL and Extended Crew Cover
// keep today's Financials fields until Lena sends hers (criterion 26), so they are not here.
import { useState, useSyncExternalStore } from "react";
import { Check, ChevronsUpDown, Plus, X } from "lucide-react";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from "./ui/command";
import { cn } from "./ui/utils";
import { INSURERS_V2, COVER_HMIV } from "./insurance-v2";

export type Fin = Record<string, any>;

// ─── Covers that keep today's fields (criterion 26) ───────────────────────────

export const LEGACY_COVERS = ["Comprehensive General Liability (CGL)", "Extended Crew Cover (P&I extension)"];

// Gross tonnage comes from the vessel information in the background (criterion 19).
export const VESSEL_GT: Record<string, number> = {
  "MV OCEAN STAR": 38500, "MV PACIFIC VOYAGER": 42100, "MV ATLANTIC PRIDE": 36800, "MV NORTHERN LIGHT": 29400,
};

// ─── EWRI Locations list (criterion 18, Settings) ─────────────────────────────

let locations: string[] = ["Gulf of Aden", "Red Sea", "Black Sea", "Persian Gulf", "Gulf of Guinea", "Strait of Hormuz"];
let usedLocations: string[] = [];
const subs = new Set<() => void>();
const notify = () => subs.forEach((f) => f());
export const getLocations = () => locations;
export const setLocations = (l: string[]) => { locations = l; notify(); };
export const getUsedLocations = () => usedLocations;
export const setUsedLocations = (l: string[]) => {
  if (l.length === usedLocations.length && l.every((x, i) => x === usedLocations[i])) return;
  usedLocations = l; notify();
};
export function useLocations() {
  return useSyncExternalStore((cb) => { subs.add(cb); return () => { subs.delete(cb); }; }, getLocations);
}
export function useUsedLocations() {
  return useSyncExternalStore((cb) => { subs.add(cb); return () => { subs.delete(cb); }; }, getUsedLocations);
}

// ─── Field definitions ────────────────────────────────────────────────────────

interface Ctx { v: (k: string) => number; gt: number | null; insurer: string; deductible: number }

type F =
  | { k: string; label: string; t: "amount" | "pct" | "int" | "rate4" | "text" | "pa" }
  | { k: string; label: string; t: "calc"; f: (c: Ctx) => number | null; hint: string }
  | { k: string; label: string; t: "uw" }
  | { k: string; label: string; t: "amountNote" | "pctNote" }
  | { k: string; label: string; t: "days"; parts: string[] }
  | { k: string; label: string; t: "ro"; src: string }
  | { k: string; label: string; t: "loc" };

interface Section { title: string; fields: F[] }

const A = (k: string, label: string): F => ({ k, label, t: "amount" });
const P = (k: string, label: string): F => ({ k, label, t: "pct" });
const I = (k: string, label: string): F => ({ k, label, t: "int" });
const T = (k: string, label: string): F => ({ k, label, t: "text" });
const U = (k: string, label: string): F => ({ k, label, t: "uw" });
const AN = (k: string, label: string): F => ({ k, label, t: "amountNote" });
const PN = (k: string, label: string): F => ({ k, label, t: "pctNote" });
const C = (k: string, label: string, f: (c: Ctx) => number | null, hint: string): F => ({ k, label, t: "calc", f, hint });
const RO = (k: string, label: string, src: string): F => ({ k, label, t: "ro", src });

const premTaxTotal = (): F[] => [
  A("premium", "Premium"),
  P("taxRate", "Tax rate %"),
  C("tax", "Tax", (c) => c.v("premium") * c.v("taxRate") / 100, "= Premium × Tax rate %"),
  C("total", "Total Premium", (c) => c.v("premium") + c.v("tax"), "= Premium + Tax"),
];

const HMIV: Section[] = [
  { title: "Sums Insured", fields: [
    A("hmSum", "H&M Sum Insured"), A("disb", "Disbursements"), A("ftl", "Freight Total Loss"),
    A("equip", "Equipment"), A("far", "Freight All risks"), A("ivTotal", "IV total"),
    C("tsi", "TSI (Total Sum Insured)", (c) => c.v("hmSum") + c.v("ivTotal"), "= H&M Sum Insured + IV total"),
  ] },
  { title: "Insurance Premiums and Deductibles", fields: [
    U("uwHm", "Leading H&M underwriter"), U("uwIv", "Leading IV Underwriter"),
    { k: "pa", label: "Particular Average deductible", t: "pa" },
    P("hmRate", "H&M rate"), P("ivRate", "IV rate"),
    C("hmPrem", "H&M premium", (c) => c.v("hmSum") * c.v("hmRate") / 100, "= H&M Sum Insured × H&M rate"),
    AN("pbcc", "PB/CC (Performance Bonus / Continuity Credit)"),
    C("hmNet", "H&M Premium net of PB/CC", (c) => c.v("hmPrem") - c.v("pbcc"), "= H&M premium − PB/CC"),
    P("taxHmRate", "Tax rate H&M %"),
    C("taxHm", "Tax H&M", (c) => c.v("hmPrem") * c.v("taxHmRate") / 100, "= H&M premium × Tax rate H&M (on the premium before PB/CC)"),
    C("ivPrem", "IV premium", (c) => c.v("ivTotal") * c.v("ivRate") / 100, "= IV total × IV rate"),
    P("taxIvRate", "Tax rate IV %"),
    C("taxIv", "Tax IV", (c) => c.v("ivPrem") * c.v("taxIvRate") / 100, "= IV premium × Tax rate IV"),
    C("totalNet", "Total net premium", (c) => c.v("hmPrem") + c.v("ivPrem"), "= H&M premium + IV premium (before PB/CC)"),
    C("totalGross", "Total gross premium incl. Tax", (c) => c.v("taxHm") + c.v("taxIv") + c.v("totalNet"), "= Tax H&M + Tax IV + Total net premium"),
  ] },
];

const LOH: Section[] = [
  { title: "Sums Insured", fields: [
    A("daily", "LoH daily indemnity"),
    { k: "basis", label: "LoH basis", t: "days", parts: ["Days deductible", "Max. days per incident", "Days claimable per year"] },
    C("sum", "LoH sum insured", (c) => c.v("daily") * c.v("basis2"), "= LoH daily indemnity × Days claimable per year"),
  ] },
  { title: "Premium", fields: [
    U("uw", "LoH Leading Underwriter"), P("rate", "LoH rate %"),
    C("prem", "LoH premium p.a.", (c) => c.v("sum") * c.v("rate") / 100, "= LoH sum insured × LoH rate"),
    P("taxRate", "Tax rate"),
    C("tax", "Tax", (c) => c.v("prem") * c.v("taxRate") / 100, "= LoH premium p.a. × Tax rate"),
    C("total", "Total gross premium incl Tax", (c) => c.v("prem") + c.v("tax"), "= LoH premium p.a. + Tax"),
  ] },
];

const WAR: Section[] = [
  { title: "Sums Insured", fields: [
    A("warHm", "War H&M"), A("warIv", "War IV"),
    C("warTsi", "War TSI", (c) => c.v("warHm") + c.v("warIv"), "= War H&M + War IV"),
  ] },
  { title: "Premium", fields: [
    U("uw", "War Leading Underwriter"), P("warRate", "War rate %"), A("warLohDaily", "War LoH daily"),
    { k: "warLohBasis", label: "War LoH basis", t: "days", parts: ["Days deductible", "Max. days per incident", "Days claimable per year", "Additional days"] },
    A("warLohTsi", "War LoH TSI"),
  ] },
];

const EWRI: Section[] = [
  { title: "Sums Insured (from the War Risk insurance of the same vessel)", fields: [
    RO("ewHm", "War H&M", "warHm"), RO("ewIv", "War IV", "warIv"),
    C("ewTsi", "War TSI", (c) => c.v("ewHm") + c.v("ewIv"), "= War H&M + War IV"),
    RO("ewLoh", "War LoH TSI", "warLohTsi"),
  ] },
  { title: "Premium", fields: [
    P("hmApRate", "War H&M AP rate in %"),
    C("hmAp", "War H&M AP", (c) => c.v("ewHm") * c.v("hmApRate") / 100, "= War H&M × War H&M AP rate"),
    P("ivApRate", "War IV AP rate in %"),
    C("ivAp", "War IV AP", (c) => c.v("ewIv") * c.v("ivApRate") / 100, "= War IV × War IV AP rate"),
    P("lohApRate", "War LOH AP rate in %"),
    C("lohAp", "War LoH AP", (c) => c.v("ewLoh") * c.v("lohApRate") / 100, "= War LoH TSI × War LOH AP rate"),
    C("totalGross", "Total Gross Premium EWRI", (c) => c.v("hmAp") + c.v("ivAp") + c.v("lohAp"), "= War H&M AP + War IV AP + War LoH AP"),
  ] },
  { title: "Further fields", fields: [
    { k: "locs", label: "Location(s)", t: "loc" }, I("daysCovered", "Days covered"), I("dedDays", "Deductible (days)"),
    P("ncbPct", "No Claims Bonus (NCB) in %"),
    C("ncbAmt", "NCB Amount", (c) => c.v("totalGross") * c.v("ncbPct") / 100, "= Total Gross Premium EWRI × NCB in %"),
    C("addPrem", "Additional Premium (excl. NCB)", (c) => c.v("totalGross") - c.v("ncbAmt"), "= Total Gross Premium EWRI − NCB Amount"),
    P("taxRate", "Tax rate"),
    C("taxes", "Taxes", (c) => (c.v("totalGross") - c.v("ncbAmt")) * c.v("taxRate") / 100, "= (Total Gross Premium EWRI − NCB Amount) × Tax rate"),
  ] },
];

const PI: Section[] = [
  { title: "Premium", fields: [
    A("premEx", "Premium P&I (excl. R/I increase)"), A("riInc", "R/I increase"),
    C("premIncl", "Premium incl. R/I", (c) => c.v("premEx") + c.v("riInc"), "= Premium P&I (excl. R/I increase) + R/I increase"),
    A("riRate", "Rate R/I per GT"),
    C("riPrem", "R/I premium", (c) => (c.gt ? c.gt * c.v("riRate") : null), "= GT × Rate R/I per GT (GT from the vessel)"),
    C("ratePerGt", "Rate P&I per GT incl. R/I", (c) => (c.gt ? c.v("premIncl") / c.gt : null), "= Premium incl. R/I ÷ GT (GT from the vessel)"),
    PN("ogd", "OGD / PB in %"),
    C("net", "Net Premium P&I (excl. OGD/PB)", (c) => c.v("premIncl") * (100 - c.v("ogd")) / 100, "= Premium incl. R/I × (100% − OGD/PB in %)"),
    C("ogdAmt", "OGD / PB Amount", (c) => c.v("premIncl") - c.v("net"), "= Premium incl. R/I − Net Premium P&I (excl. OGD/PB)"),
    P("taxRate", "Tax rate %"),
    C("tax", "Tax", (c) => (c.insurer === "London P&I" ? c.v("premIncl") : c.v("net")) * c.v("taxRate") / 100,
      "London P&I: Premium incl. R/I × Tax rate %. Every other insurer, Gard included: Net Premium × Tax rate %"),
    C("total", "Total premium incl. Tax", (c) => c.v("net") + c.v("tax"), "= Net Premium P&I (excl. OGD/PB) + Tax"),
  ] },
];

const PREM4: Section[] = [{ title: "Premium", fields: premTaxTotal() }];

const SD: Section[] = [
  { title: "Premium", fields: [
    A("dailySum", "Daily entered Sum"),
    { k: "rate", label: "Rate", t: "rate4" },
    C("prem", "Premium", (c) => c.v("dailySum") * c.v("rate"), "= Daily entered Sum × Rate"),
    P("ncbPct", "Upfront NCB (No Claim Bonus) %"),
    C("ncbAmt", "Upfront NCB Amount", (c) => c.v("prem") * c.v("ncbPct") / 100, "= Premium × Upfront NCB %"),
    C("net", "Premium net of NCB", (c) => c.v("prem") - c.v("ncbAmt"), "= Premium − Upfront NCB Amount"),
    P("taxRate", "Tax rate %"),
    C("tax", "Tax", (c) => c.v("net") * c.v("taxRate") / 100, "= Premium net of NCB × Tax rate %"),
    C("incl", "Premium incl. Tax", (c) => c.v("net") + c.v("tax"), "= Premium net of NCB + Tax"),
    C("cha", "CHA only", (c) => c.v("prem") * 1.19, "= Premium × 1.19"),
  ] },
];

const CCC: Section[] = [
  { title: "Terms", fields: [
    I("declIncl", "Declarations included"),
    I("shipIncl", "Shipments included for delivery of cargo without B/L (section 17 A 5.2)"),
    A("premium", "Premium"), T("terms", "Terms"), A("limit", "Limit"),
  ] },
];

const ECL: Section[] = [
  { title: "Premium", fields: [
    I("declIncl", "Declarations included per year"), A("premium", "Premium"),
    A("extraRate", "Extra premium per declaration above the included declarations"),
    I("declUsed", "Declarations used"),
    C("declAbove", "Declarations above the included number", (c) => Math.max(0, c.v("declUsed") - c.v("declIncl")), "= the larger of 0 and (Declarations used − Declarations included per year)"),
    C("extra", "Extra premium", (c) => c.v("declAbove") * c.v("extraRate"), "= Declarations above the included number × Extra premium per declaration"),
    C("total", "Total premium", (c) => c.v("premium") + c.v("extra"), "= Premium + Extra premium"),
  ] },
];

const TRANSPORT: Section[] = [{ title: "Cover", fields: [A("limit", "Limit"), A("premium", "Premium")] }];
const PROF: Section[] = [{ title: "Cover", fields: [A("limit", "Limit"), T("risk", "Insured Risk"), T("activity", "Insured Activity"), A("premium", "Premium")] }];

export function configFor(cover: string): Section[] | null {
  if (cover === COVER_HMIV) return HMIV;
  if (cover === "Loss of Hire (LOH)") return LOH;
  if (cover === "War Risk") return WAR;
  if (cover === "Extra War Risk insurance (EWRI)") return EWRI;
  if (cover === "Protection & Indemnity (P&I)") return PI;
  if (["FD&D (UHL as owner)", "Charterer's Liability (CL)", "War Buy Back", "FD&D (UHL as charterer)"].includes(cover)) return PREM4;
  if (cover === "Strike and Delay") return SD;
  if (cover === "Comprehensive Carrier's Liability Cover (CCC)") return CCC;
  if (cover === "Extended Contractual Liability (ECL) / Extended Cargo Cover (ECC)") return ECL;
  if (cover === "Transport insurance") return TRANSPORT;
  if (cover === "Professional indemnity") return PROF;
  return null;
}

// Criteria 22 and 23: pre-filled values (and the Insurer / Club) when CCC or ECL / ECC is selected.
export function prefillFor(cover: string): { fin: Fin; insurer?: string } {
  if (cover === "Comprehensive Carrier's Liability Cover (CCC)")
    return { fin: { declIncl: 20, shipIncl: 5, premium: 35000, terms: "Per annum", limit: 50000000 }, insurer: "Gard" };
  if (cover === "Extended Contractual Liability (ECL) / Extended Cargo Cover (ECC)")
    return { fin: { declIncl: 20, premium: 35000, extraRate: 2333 }, insurer: "London P&I" };
  return { fin: {} };
}

/** Values entered by the user in the cover's own fields (pre-filled defaults do not count). */
export function finHasValues(cover: string, fin: Fin | undefined): boolean {
  const secs = configFor(cover);
  if (!secs || !fin) return false;
  const pre = prefillFor(cover).fin;
  const keys: string[] = [];
  secs.forEach((s) => s.fields.forEach((f) => {
    if (f.t === "calc" || f.t === "ro" || f.t === "pa") return;
    keys.push(f.k);
    if (f.t === "uw" || f.t === "pctNote") keys.push(f.k + "Pct");
    if (f.t === "amountNote" || f.t === "pctNote") keys.push(f.k + "Note");
    if (f.t === "days") f.parts.forEach((_, i) => keys.push(f.k + i));
  }));
  return keys.some((k) => {
    const x = fin[k];
    if (x === undefined || x === null || x === "" || x === 0 || (Array.isArray(x) && x.length === 0)) return false;
    return x !== pre[k];
  });
}

export function computeFin(cover: string, fin: Fin, env: { gt: number | null; insurer: string; deductible: number; ewri: Fin | null }) {
  const vals: Record<string, number | null> = {};
  const get = (k: string) => {
    const x = k in vals ? vals[k] : fin[k];
    return typeof x === "number" && isFinite(x) ? x : 0;
  };
  const ctx: Ctx = { v: get, gt: env.gt, insurer: env.insurer, deductible: env.deductible };
  (configFor(cover) ?? []).forEach((s) => s.fields.forEach((f) => {
    if (f.t === "calc") { const r = f.f(ctx); vals[f.k] = r === null ? null : Math.round(r * 100) / 100; }
    else if (f.t === "ro") vals[f.k] = Number(env.ewri?.[f.src] ?? 0);
  }));
  return vals;
}

// ─── UI ───────────────────────────────────────────────────────────────────────

const fmt = (n: number | null | undefined) =>
  n === null || n === undefined ? "" : n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function NumInput({ value, onChange, prefix, suffix, step }: {
  value: number | undefined; onChange: (v: number | undefined) => void; prefix?: string; suffix?: string; step?: string;
}) {
  return (
    <div className="relative">
      {prefix && <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-gray-400 pointer-events-none">{prefix}</span>}
      <Input
        type="number" inputMode="decimal" step={step ?? "any"}
        value={value === undefined || value === null ? "" : value}
        onChange={(e) => onChange(e.target.value === "" ? undefined : Number(e.target.value))}
        className={cn(prefix && "pl-12", suffix && "pr-8")}
      />
      {suffix && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400 pointer-events-none">{suffix}</span>}
    </div>
  );
}

function CalcBox({ value, prefix, empty }: { value: number | null | undefined; prefix?: string; empty?: boolean }) {
  return (
    <div className="flex h-10 w-full items-center rounded-md border border-input bg-gray-50 px-3 text-sm text-gray-900">
      {empty || value === null || value === undefined ? <span className="text-gray-400" /> : <><span className="text-xs text-gray-400 mr-2">{prefix}</span>{fmt(value)}</>}
    </div>
  );
}

function LocationSelect({ values, onChange, canAdd }: { values: string[]; onChange: (v: string[]) => void; canAdd: boolean }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const list = useLocations();
  const toggle = (l: string) => onChange(values.includes(l) ? values.filter((x) => x !== l) : [...values, l]);
  const trimmed = q.trim();
  const canCreate = canAdd && trimmed && !list.some((l) => l.toLowerCase() === trimmed.toLowerCase());
  return (
    <div className="space-y-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button type="button" className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 text-sm text-muted-foreground">
            <span>Select location(s)</span><ChevronsUpDown className="size-4 opacity-50" />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
          <Command>
            <CommandInput placeholder="Search or add..." value={q} onValueChange={setQ} />
            <CommandList>
              <CommandEmpty>{canCreate ? "" : "No location."}</CommandEmpty>
              {list.map((l) => (
                <CommandItem key={l} value={l} onSelect={() => toggle(l)}>
                  <Check className={cn("mr-2 size-4", values.includes(l) ? "opacity-100" : "opacity-0")} />{l}
                </CommandItem>
              ))}
              {canCreate && (
                <CommandItem value={`add-${trimmed}`} onSelect={() => { setLocations([...list, trimmed]); onChange([...values, trimmed]); setQ(""); }}>
                  <Plus className="mr-2 size-4" />Add "{trimmed}"
                </CommandItem>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {values.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {values.map((l) => (
            <span key={l} className="inline-flex items-center gap-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200 pl-2.5 pr-1 py-0.5 text-xs">
              {l}
              <button type="button" onClick={() => toggle(l)} className="rounded-full hover:bg-blue-100 p-0.5"><X className="size-3" /></button>
            </span>
          ))}
        </div>
      )}
      {!canAdd && <p className="text-[10px] text-gray-400">Only Admin and Super Admin users can add a location.</p>}
    </div>
  );
}

function Cell({ label, children, hint, span2 }: { label: string; children: React.ReactNode; hint?: string; span2?: boolean }) {
  return (
    <div className={cn("space-y-2", span2 && "col-span-2")}>
      <Label>{label}</Label>
      {children}
      {hint && <p className="text-[10px] text-gray-400">{hint}</p>}
    </div>
  );
}

const SubTitle = ({ children }: { children: React.ReactNode }) => (
  <h4 className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-3 mt-6 first:mt-0">{children}</h4>
);

export interface FinancialsV2Props {
  cover: string;
  fin: Fin;
  onFin: (fin: Fin) => void;
  currency: string;
  onCurrency: (c: string) => void;
  deductible: number;
  onDeductible: (d: number) => void;
  payment: string;
  onPayment: (p: string) => void;
  gt: number | null;
  insurer: string;
  ewri: Fin | null;
  hasEwriSource: boolean;
  canAddLocation: boolean;
  /** Today's generic Financials fields of CGL / Extended Crew Cover (criterion 26). */
  legacy?: React.ReactNode;
}

export function FinancialsV2(p: FinancialsV2Props) {
  const secs = configFor(p.cover);
  const isLegacy = LEGACY_COVERS.includes(p.cover);
  const vals = computeFin(p.cover, p.fin, { gt: p.gt, insurer: p.insurer, deductible: p.deductible, ewri: p.ewri });
  const set = (k: string, v: any) => p.onFin({ ...p.fin, [k]: v });
  const cur = p.currency;
  const isHmIv = p.cover === COVER_HMIV;

  const renderField = (f: F) => {
    switch (f.t) {
      case "amount": return <Cell key={f.k} label={f.label}><NumInput value={p.fin[f.k]} onChange={(v) => set(f.k, v)} prefix={cur} /></Cell>;
      case "pct": return <Cell key={f.k} label={f.label}><NumInput value={p.fin[f.k]} onChange={(v) => set(f.k, v)} suffix="%" step="0.0001" /></Cell>;
      case "int": return <Cell key={f.k} label={f.label}><NumInput value={p.fin[f.k]} onChange={(v) => set(f.k, v === undefined ? undefined : Math.round(v))} step="1" /></Cell>;
      case "rate4": return <Cell key={f.k} label={f.label} hint="Four decimals, for example 1,1684. It is not a percentage."><NumInput value={p.fin[f.k]} onChange={(v) => set(f.k, v)} step="0.0001" /></Cell>;
      case "text": return <Cell key={f.k} label={f.label}><Input value={p.fin[f.k] ?? ""} onChange={(e) => set(f.k, e.target.value)} /></Cell>;
      case "pa": return <Cell key={f.k} label={f.label} hint="The Deductible of this insurance"><NumInput value={p.deductible || undefined} onChange={(v) => p.onDeductible(v ?? 0)} prefix={cur} /></Cell>;
      case "calc": return <Cell key={f.k} label={f.label} hint={f.hint}><CalcBox value={vals[f.k]} prefix={cur} empty={(f.k === "riPrem" || f.k === "ratePerGt") && !p.gt} /></Cell>;
      case "ro": return <Cell key={f.k} label={f.label} hint={p.hasEwriSource ? "From the War Risk insurance of this vessel" : "No War Risk insurance for this vessel in this period"}><CalcBox value={vals[f.k]} prefix={cur} empty={!p.hasEwriSource} /></Cell>;
      case "uw":
        return (
          <Cell key={f.k} label={f.label} hint="Same list as Insurer / Club, and the share in %">
            <div className="flex gap-2">
              <Select value={p.fin[f.k] || "none"} onValueChange={(v) => set(f.k, v === "none" ? "" : v)}>
                <SelectTrigger className="flex-1"><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Select</SelectItem>
                  {INSURERS_V2.map((i) => <SelectItem key={i} value={i}>{i}</SelectItem>)}
                </SelectContent>
              </Select>
              <div className="w-24"><NumInput value={p.fin[f.k + "Pct"]} onChange={(v) => set(f.k + "Pct", v === undefined ? undefined : Math.min(100, Math.max(0, v)))} suffix="%" step="0.01" /></div>
            </div>
          </Cell>
        );
      case "amountNote":
        return (
          <Cell key={f.k} label={f.label} hint="Amount, and a free-text note next to it">
            <div className="flex gap-2">
              <div className="flex-1"><NumInput value={p.fin[f.k]} onChange={(v) => set(f.k, v)} prefix={cur} /></div>
              <Input className="flex-1" placeholder="Note" value={p.fin[f.k + "Note"] ?? ""} onChange={(e) => set(f.k + "Note", e.target.value)} />
            </div>
          </Cell>
        );
      case "pctNote":
        return (
          <Cell key={f.k} label={f.label} hint="Percentage, and a free-text note next to it">
            <div className="flex gap-2">
              <div className="w-32"><NumInput value={p.fin[f.k]} onChange={(v) => set(f.k, v)} suffix="%" step="0.0001" /></div>
              <Input className="flex-1" placeholder="Note" value={p.fin[f.k + "Note"] ?? ""} onChange={(e) => set(f.k + "Note", e.target.value)} />
            </div>
          </Cell>
        );
      case "days":
        return (
          <Cell key={f.k} label={f.label} span2 hint={f.parts.join(" / ")}>
            <div className="flex gap-2">
              {f.parts.map((part, i) => (
                <div key={part} className="flex-1">
                  <NumInput value={p.fin[f.k + i]} onChange={(v) => set(f.k + i, v === undefined ? undefined : Math.round(v))} step="1" />
                  <p className="text-[10px] text-gray-400 mt-1 truncate" title={part}>{part}</p>
                </div>
              ))}
            </div>
          </Cell>
        );
      case "loc":
        return <Cell key={f.k} label={f.label} span2><LocationSelect values={p.fin[f.k] ?? []} onChange={(v) => set(f.k, v)} canAdd={p.canAddLocation} /></Cell>;
    }
  };

  // Keys read by "calc" fields as "basis2" etc. live in fin as basis0..2, so nothing else to map.
  return (
    <div className="space-y-2">
      {/* Fields every insurance has: Currency and Deductible (criterion 3). CGL and Extended Crew Cover
          show today's fields, which have their own Currency and Deductible. */}
      {!isLegacy && <div className="grid grid-cols-2 gap-4">
        <Cell label="Currency">
          <Select value={cur || "none"} onValueChange={(v) => p.onCurrency(v === "none" ? "" : v)}>
            <SelectTrigger><SelectValue placeholder="Select currency" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Select currency</SelectItem>
              <SelectItem value="EUR">Euro</SelectItem>
              <SelectItem value="USD">US Dollar</SelectItem>
            </SelectContent>
          </Select>
        </Cell>
        {!isHmIv && !isLegacy && (
          <Cell label="Deductible"><NumInput value={p.deductible || undefined} onChange={(v) => p.onDeductible(v ?? 0)} prefix={cur} /></Cell>
        )}
      </div>}

      {/* The fields of the Type of Cover, in Lena's order */}
      {secs && secs.map((s) => (
        <div key={s.title}>
          <SubTitle>{s.title}</SubTitle>
          <div className="grid grid-cols-2 gap-4">{s.fields.map(renderField)}</div>
        </div>
      ))}
      {isLegacy && (
        <div>
          <SubTitle>Fields as today (Lena has not sent the new ones yet)</SubTitle>
          {p.legacy}
        </div>
      )}
      {!secs && !isLegacy && (
        <p className="text-xs text-gray-400 pt-2">Select a Type of Cover to see its Financials fields.</p>
      )}

      {/* The field every insurance has at the bottom: Payment (criterion 6) */}
      <div className="pt-6">
        <div className="grid grid-cols-2 gap-4">
          <Cell label="Payment">
            <Select value={p.payment || "none"} onValueChange={(v) => p.onPayment(v === "none" ? "" : v)}>
              <SelectTrigger><SelectValue placeholder="Select payment" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Select payment</SelectItem>
                <SelectItem value="Yearly">Yearly</SelectItem>
                <SelectItem value="Quarterly">Quarterly</SelectItem>
                <SelectItem value="Bi-annual">Bi-annual</SelectItem>
                <SelectItem value="On demand">On demand</SelectItem>
              </SelectContent>
            </Select>
          </Cell>
        </div>
      </div>
    </div>
  );
}
