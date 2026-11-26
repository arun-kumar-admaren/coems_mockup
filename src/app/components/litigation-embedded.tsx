import { useState } from "react";
import { Plus, X } from "lucide-react";
import { Label } from "./ui/label";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { CUSTOMERS } from "./eta-notice-store";
import { OFFICES } from "./claims-types";

// Claims → Litigation tab (Version 2.0 only, Lena Pickenpack 16.11.2026 / final field list 26.11.2026).
// One litigation case per claim; every field is always shown and optional.
// Company dropdowns use the COEMS Customers list for now (M-Files integration comes later);
// "Respondent UNITED Company" uses the COEMS Offices list.

const CASE_STATUSES = ["Arbitration", "Litigation (court)", "Mediation", "Pre-litigation"];
const INSTITUTIONS = ["Ad-hoc arbitration", "HKIAC", "ICC", "LCIA", "LMAA", "National Court", "SIAC"];
const CUSTOMER_NAMES = CUSTOMERS.map((c) => c.name);

interface CounterpartyRow {
  id: string;
  counterparty: string;
  counsel: string;
}

interface LitigationState {
  caseStatus: string;
  respondentCompany: string;
  legalCounsel: string;
  legalCounselNotified: string;
  timeExtensionGiven: string;
  timeExtensionReceived: string;
  timeExtensionNotes: string;
  claimFiledWithCourt: string;
  claimIssued: string;
  claimServed: string;
  counterpartyResponseDeadline: string;
  ourResponseDeadline: string;
  counterparties: CounterpartyRow[];
  institution: string;
  courtAppearanceDate: string;
  courtAppearanceLocation: string;
}

let _rowId = 1;
const newRow = (counterparty = "", counsel = ""): CounterpartyRow => ({
  id: `cp-${Date.now()}-${_rowId++}`,
  counterparty,
  counsel,
});

function buildSeed(claimId: string): LitigationState {
  const empty: LitigationState = {
    caseStatus: "",
    respondentCompany: "",
    legalCounsel: "",
    legalCounselNotified: "",
    timeExtensionGiven: "",
    timeExtensionReceived: "",
    timeExtensionNotes: "",
    claimFiledWithCourt: "",
    claimIssued: "",
    claimServed: "",
    counterpartyResponseDeadline: "",
    ourResponseDeadline: "",
    counterparties: [newRow()], // the tab starts with one counterparty row
    institution: "",
    courtAppearanceDate: "",
    courtAppearanceLocation: "",
  };
  // A sample case on the first claim so the tab can be shown filled
  if (claimId === "1") {
    return {
      ...empty,
      caseStatus: "Arbitration",
      respondentCompany: OFFICES[0],
      legalCounsel: CUSTOMER_NAMES[0] ?? "",
      legalCounselNotified: "2026-10-20",
      timeExtensionGiven: "2026-11-02",
      timeExtensionReceived: "2026-11-09",
      timeExtensionNotes: "Counterparty granted 30 days to file the statement of defence.",
      claimFiledWithCourt: "2026-10-28",
      claimIssued: "2026-10-30",
      claimServed: "2026-11-05",
      counterpartyResponseDeadline: "2026-12-05",
      ourResponseDeadline: "",
      counterparties: [
        newRow(CUSTOMER_NAMES[1] ?? "", CUSTOMER_NAMES[2] ?? ""),
        newRow(CUSTOMER_NAMES[3] ?? "", ""),
      ],
      institution: "LMAA",
      courtAppearanceDate: "2027-02-16",
      courtAppearanceLocation: "London",
    };
  }
  return empty;
}

function DropdownField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-medium text-gray-600">{label}</Label>
      <Select value={value || "none"} onValueChange={(v) => onChange(v === "none" ? "" : v)}>
        <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Select" /></SelectTrigger>
        <SelectContent className="z-[300]">
          <SelectItem value="none">Select</SelectItem>
          {options.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  );
}

function DateField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-medium text-gray-600">{label}</Label>
      <Input type="date" value={value} onChange={(e) => onChange(e.target.value)} className="h-9 text-sm" />
    </div>
  );
}

export function LitigationEmbedded({ claimId }: { claimId: string }) {
  const [state, setState] = useState<LitigationState>(() => buildSeed(claimId));
  const set = <K extends keyof LitigationState>(field: K, value: LitigationState[K]) =>
    setState((prev) => ({ ...prev, [field]: value }));

  const updateRow = (id: string, field: "counterparty" | "counsel", value: string) =>
    setState((prev) => ({
      ...prev,
      counterparties: prev.counterparties.map((r) => (r.id === id ? { ...r, [field]: value } : r)),
    }));

  const addRow = () => setState((prev) => ({ ...prev, counterparties: [...prev.counterparties, newRow()] }));

  // The first row cannot be removed; any other row asks for confirmation when it holds a value
  const removeRow = (row: CounterpartyRow) => {
    if ((row.counterparty || row.counsel) && !window.confirm("Remove this counterparty?")) return;
    setState((prev) => ({ ...prev, counterparties: prev.counterparties.filter((r) => r.id !== row.id) }));
  };

  return (
    <div className="p-6">
      <div className="grid grid-cols-2 gap-x-6 gap-y-4">
        <DropdownField label="Litigation case status" value={state.caseStatus} options={CASE_STATUSES} onChange={(v) => set("caseStatus", v)} />
        <DropdownField label="Respondent UNITED Company" value={state.respondentCompany} options={OFFICES} onChange={(v) => set("respondentCompany", v)} />

        <DropdownField label="Our legal counsel" value={state.legalCounsel} options={CUSTOMER_NAMES} onChange={(v) => set("legalCounsel", v)} />
        <DateField label="Our legal counsel notified" value={state.legalCounselNotified} onChange={(v) => set("legalCounselNotified", v)} />

        <DateField label="Time extension given" value={state.timeExtensionGiven} onChange={(v) => set("timeExtensionGiven", v)} />
        <DateField label="Time extension received" value={state.timeExtensionReceived} onChange={(v) => set("timeExtensionReceived", v)} />

        <div className="col-span-2 space-y-1.5">
          <Label className="text-xs font-medium text-gray-600">Notes on time extension</Label>
          <Textarea
            value={state.timeExtensionNotes}
            onChange={(e) => set("timeExtensionNotes", e.target.value)}
            maxLength={10000}
            placeholder="Notes on the time extension..."
            className="resize-none min-h-[72px] text-sm"
          />
        </div>

        <DateField label="Claim filed with court" value={state.claimFiledWithCourt} onChange={(v) => set("claimFiledWithCourt", v)} />
        <DateField label="Claim issued" value={state.claimIssued} onChange={(v) => set("claimIssued", v)} />

        <DateField label="Claim served on counterparty" value={state.claimServed} onChange={(v) => set("claimServed", v)} />
        <DateField label="Counterparty response deadline" value={state.counterpartyResponseDeadline} onChange={(v) => set("counterpartyResponseDeadline", v)} />

        <DateField label="Our response deadline" value={state.ourResponseDeadline} onChange={(v) => set("ourResponseDeadline", v)} />
        <div />

        {/* Counterparty no. 1 … n — starts with one row, "+ Counterparty" adds more, no maximum */}
        <div className="col-span-2 space-y-3">
          {state.counterparties.map((row, i) => (
            <div key={row.id} className="grid grid-cols-2 gap-x-6 items-end relative">
              <DropdownField label={`Counterparty no. ${i + 1}`} value={row.counterparty} options={CUSTOMER_NAMES} onChange={(v) => updateRow(row.id, "counterparty", v)} />
              <div className="relative">
                <DropdownField label={`Counterparty counsel no. ${i + 1}`} value={row.counsel} options={CUSTOMER_NAMES} onChange={(v) => updateRow(row.id, "counsel", v)} />
                {i > 0 && (
                  <button
                    type="button"
                    onClick={() => removeRow(row)}
                    title="Remove counterparty"
                    className="absolute -right-5 bottom-2 p-0.5 text-gray-300 hover:text-red-500 rounded transition-colors"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={addRow}
            className="flex items-center gap-1.5 text-xs font-medium text-blue-600 border border-blue-200 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-md transition-colors"
          >
            <Plus className="size-3.5" />
            Counterparty
          </button>
        </div>

        <DropdownField label="Dispute resolution institution" value={state.institution} options={INSTITUTIONS} onChange={(v) => set("institution", v)} />
        <DateField label="Court appearance date" value={state.courtAppearanceDate} onChange={(v) => set("courtAppearanceDate", v)} />

        <div className="col-span-2 space-y-1.5">
          <Label className="text-xs font-medium text-gray-600">Court appearance location</Label>
          <Input
            value={state.courtAppearanceLocation}
            onChange={(e) => set("courtAppearanceLocation", e.target.value)}
            maxLength={220}
            placeholder="e.g. High Court, London"
            className="h-9 text-sm"
          />
        </div>
      </div>
    </div>
  );
}
