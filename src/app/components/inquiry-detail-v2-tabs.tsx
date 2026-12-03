import React, { useEffect, useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { SAMPLE_PORTS, VESSEL_TYPES, type SuggestionRow } from "./port-expense-suggestion";
import {
  PortExpenseSuggestionLines,
  PortExpenseSuggestionToggle,
  type PickedSuggestion,
} from "./port-expense-suggestion-list";
import { usePortExpenseSuggestion } from "./use-port-expense-suggestion";

// v2.0: the "Chartering", "Port Calls" and "Accounting" tabs of the Inquiry edit overlay, laid out like UAT, so that
// "Suggested Port Expenses" is seen where it really lives in the edit overlay:
//   Chartering tab  -> Intended Vessel Type (the vessel type of the suggestion)
//   Port Calls tab  -> ports and the "Loading/Discharging Days" table (the planned port days of the suggestion)
//   Accounting tab  -> "Accounting Details" table, one group per port, with the Port Expenses line, the yellow icon
//                      and the 3 suggestion lines under it.
// The three tabs share one small model (EditApi), kept per Cargo number while the page is open, so a change in one tab
// is seen in the others and a Rate that was selected is still there when the Inquiry is opened again.

export interface AcctLine {
  id: number;
  head: string;
  particulars: string;
  terms: string;
  qty: string;
  rate: string;
  picked?: PickedSuggestion; // the suggestion line selected last on the Port Expenses line ("Current selection")
}

export interface PortCall {
  id: number;
  op: "L" | "D";
  port: string; // "" = no port chosen yet
  days: string | null; // "Port working days" quantity; null = no row in the Loading/Discharging Days table
  lines: AcctLine[];
}

interface EditModel {
  vesselType: string;
  calls: PortCall[];
}

let nextId = 5000;
const newId = () => nextId++;

const DEFAULT_HEADS = ["Port Expenses", "Stevedoring expenses", "Lashing/welding gang expenses"];
const makeLine = (head: string, rate = "", picked?: PickedSuggestion): AcctLine => ({
  id: newId(),
  head,
  particulars: head,
  terms: "Lumpsum",
  qty: "1",
  rate,
  picked,
});
const defaultLines = (): AcctLine[] => DEFAULT_HEADS.map((h) => makeLine(h));

// Sample inquiry: loading at Rostock (Port Expenses not filled yet) and discharge at Rotterdam (Port Expenses already
// filled by selecting Typical, and it is the LAST line of its port, to show the 3 lines sit under it wherever it is).
function initialModel(): EditModel {
  return {
    vesselType: "UHL 900 ECO MG",
    calls: [
      { id: newId(), op: "L", port: "Rostock", days: "3", lines: defaultLines() },
      {
        id: newId(),
        op: "D",
        port: "Rotterdam",
        days: "2",
        lines: [
          makeLine("Stevedoring expenses", "9000"),
          makeLine("Lashing/welding gang expenses", "5500"),
          makeLine("Port Expenses", "24500", { key: "typical", amount: 24500 }),
        ],
      },
    ],
  };
}

const SAVED = new Map<string, EditModel>();

export function useInquiryEditModel(key: string) {
  const [model, setModel] = useState<EditModel>(() => SAVED.get(key) ?? initialModel());
  useEffect(() => {
    SAVED.set(key, model);
  }, [key, model]);
  const setVesselType = (vesselType: string) => setModel((m) => ({ ...m, vesselType }));
  const setCalls = (change: (calls: PortCall[]) => PortCall[]) => setModel((m) => ({ ...m, calls: change(m.calls) }));
  return { model, setVesselType, setCalls };
}
export type EditApi = ReturnType<typeof useInquiryEditModel>;

const FREIGHT = 120000;
const fmt = (n: number) => Math.abs(Math.round(n)).toLocaleString("en-US");
const money = (n: number) => (n === 0 ? "$ 0" : `$ ${n < 0 ? "-" : ""}${fmt(n)}`);
const parseDays = (s: string | null): number | null => {
  const n = Number(s);
  return s !== null && s.trim() !== "" && Number.isFinite(n) && n > 0 ? n : null;
};
const portLabel = (name: string) => {
  const p = SAMPLE_PORTS.find((x) => x.name === name);
  return p ? `${p.name} (${p.country})` : name;
};
const lineAmount = (l: AcctLine) => -((Number(l.rate) || 0) * (Number(l.qty) || 0));

function Field({ label, children, className = "" }: { label: string; children?: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <div className="text-gray-400 mb-1 text-[12px]">{label}</div>
      <div className="text-gray-900 font-medium">{children}</div>
    </div>
  );
}

function SectionHead({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between mb-3">
      <h3 className="font-bold text-gray-900 text-sm">{children}</h3>
      {action}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------------------------------
// Chartering tab
// ---------------------------------------------------------------------------------------------------------------------

export function CharteringTabV2({ api }: { api: EditApi }) {
  const { model, setVesselType } = api;
  return (
    <div className="p-6 space-y-8 text-[13px]">
      <div>
        <SectionHead>Scope Details</SectionHead>
        <Field label="Related Scope">None</Field>
        <div className="grid grid-cols-4 gap-x-6 gap-y-5 mt-5">
          <Field label="Assigned Office">Demo Shipping GmbH - HQ Chartering</Field>
          <Field label="Person In Charge">
            <span className="bg-gray-200 px-2 py-0.5 rounded text-gray-700 text-[12px]">Nikhil Mathew</span>
          </Field>
          {/* The vessel type of the Suggested Port Expenses. Always shown, never an optional field. */}
          <div>
            <label htmlFor="edit-intended-vessel-type" className="block text-gray-400 mb-1 text-[12px]">
              Intended Vessel Type
            </label>
            <select
              id="edit-intended-vessel-type"
              value={model.vesselType}
              onChange={(e) => setVesselType(e.target.value)}
              className={`w-full bg-transparent border-b border-gray-300 py-0.5 text-[13px] font-medium outline-none ${
                model.vesselType ? "text-gray-900" : "text-gray-500"
              }`}
            >
              <option value="">None</option>
              {VESSEL_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <Field label="Intended Vessel">CARNIVAL LUMINOSA</Field>
        </div>
        <Field label="Legal Entity" className="mt-5">None</Field>
      </div>

      <div>
        <SectionHead>Demurrage</SectionHead>
        <div className="grid grid-cols-3 gap-x-6">
          <Field label="Demurrage Rate">None</Field>
          <Field label="Demurrage Unit">Day</Field>
          <Field label="Demurrage Duration">0</Field>
        </div>
        <Field label="Demurrage Remarks" className="mt-5">None</Field>
      </div>

      <div>
        <SectionHead>Additional Insurance Details</SectionHead>
        <div className="grid grid-cols-2 gap-x-6">
          <label className="flex items-center gap-2 text-gray-700"><input type="checkbox" readOnly /> Additional insurance required</label>
          <label className="flex items-center gap-2 text-gray-700"><input type="checkbox" readOnly /> Due Diligence Completed</label>
        </div>
        <div className="grid grid-cols-2 gap-x-6 mt-5">
          <Field label="Insurance details">None</Field>
          <Field label="Special NDA Terms">None</Field>
        </div>
      </div>

      <div>
        <SectionHead>Legal</SectionHead>
        <Field label="Charter Party Type">None</Field>
        <Field label="Red Flag" className="mt-5">None</Field>
      </div>

      <button type="button" className="w-full py-2.5 bg-gray-100 hover:bg-gray-200 transition-colors text-gray-800 font-medium rounded-md">
        Add Bunker Details
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------------------------------
// Port Calls tab
// ---------------------------------------------------------------------------------------------------------------------

export function PortCallsTabV2({ api }: { api: EditApi }) {
  const { model, setCalls } = api;

  const addCall = (op: "L" | "D") => setCalls((cs) => [...cs, { id: newId(), op, port: "", days: null, lines: [] }]);
  const removeCall = (id: number) => setCalls((cs) => cs.filter((c) => c.id !== id));
  const patchCall = (id: number, patch: Partial<PortCall>) => setCalls((cs) => cs.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  // Choosing a port creates its three default lines (Port Expenses, Stevedoring, Lashing) in the Accounting tab.
  const choosePort = (call: PortCall, name: string) =>
    patchCall(call.id, {
      port: name,
      lines: name ? (call.lines.length ? call.lines : defaultLines()) : [],
      days: name ? (call.days ?? "") : null,
    });

  const withPort = model.calls.filter((c) => c.port);
  const totalDays = withPort.reduce((sum, c) => sum + (parseDays(c.days) ?? 0), 0);
  const addDaysRow = () => {
    const target = withPort.find((c) => c.days === null);
    if (target) patchCall(target.id, { days: "1" });
  };

  const portSection = (title: string, op: "L" | "D") => (
    <div>
      <div className="font-semibold text-gray-900 mb-2">{title}</div>
      <button
        type="button"
        onClick={() => addCall(op)}
        className="w-full py-2 bg-gray-100 hover:bg-gray-200 transition-colors text-gray-800 rounded-md mb-3"
      >
        Add Port Of {op === "L" ? "Loading" : "Discharge"}
      </button>
      <div className="space-y-3">
        {model.calls
          .filter((c) => c.op === op)
          .map((call) => (
            <div key={call.id} className="border border-gray-200 rounded p-4 relative">
              <button
                type="button"
                onClick={() => removeCall(call.id)}
                aria-label={`Remove ${title} ${call.port || ""}`.trim()}
                className="absolute right-3 top-1/2 text-gray-500 hover:text-red-600"
              >
                <Trash2 className="size-4" />
              </button>
              <div className="grid grid-cols-3 gap-x-6 pr-8">
                <div>
                  <label className="block text-gray-400 mb-1 text-[12px]">Port</label>
                  <select
                    aria-label={`${title} port`}
                    value={call.port}
                    onChange={(e) => choosePort(call, e.target.value)}
                    className={`w-full bg-transparent border-b border-gray-300 py-0.5 text-[13px] font-medium outline-none ${
                      call.port ? "text-gray-900" : "text-red-500"
                    }`}
                  >
                    <option value="">Search Ports</option>
                    {SAMPLE_PORTS.map((p) => (
                      <option key={p.name} value={p.name}>
                        {p.name} ({p.country})
                      </option>
                    ))}
                  </select>
                </div>
                {op === "L" && <Field label="LAY/CAN">None - None</Field>}
                <Field label={op === "L" ? "Loading Terms" : "Discharge Terms"}>FIOS</Field>
              </div>
              <div className="grid grid-cols-4 gap-x-6 mt-4 pr-8">
                <Field label="Unit/Number">16 nos</Field>
                <Field label="Total Volume">46,455 cbm</Field>
                <Field label="Total Weight">451 mts</Field>
                <Field label="Freight Ton">46,522 frts</Field>
              </div>
              {op === "D" && <Field label="Voyage Requirements" className="mt-4">None</Field>}
              <Field label={op === "L" ? "Loading Terms Remarks" : "Discharge Term Remarks"} className="mt-4">None</Field>
            </div>
          ))}
      </div>
    </div>
  );

  return (
    <div className="p-6 space-y-8 text-[13px]">
      {portSection("Port of Loading", "L")}
      {portSection("Port of Discharge", "D")}

      {/* The "Port working days" quantity of a port is the planned port days of its Suggested Port Expenses. */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <div className="font-semibold text-gray-900">Loading/Discharging Days</div>
          <button type="button" onClick={addDaysRow} aria-label="Add port working days" className="text-gray-600 hover:text-gray-900">
            <Plus className="size-4" />
          </button>
        </div>
        <table className="w-full text-[12px]">
          <thead>
            <tr className="bg-gray-100 text-gray-600 text-left">
              <th className="py-1.5 px-2 font-semibold">Port</th>
              <th className="py-1.5 px-2 font-semibold">Type</th>
              <th className="py-1.5 px-2 font-semibold text-right">Rate</th>
              <th className="py-1.5 px-2 font-semibold">Unit</th>
              <th className="py-1.5 px-2 font-semibold w-32">Quantity</th>
              <th className="py-1.5 px-2 font-semibold text-right">Time</th>
              <th className="w-6" />
            </tr>
          </thead>
          <tbody>
            {withPort
              .filter((c) => c.days !== null)
              .map((c) => (
                <React.Fragment key={c.id}>
                  <tr className="border-b border-gray-100">
                    <td className="py-1.5 px-2 text-gray-800">{portLabel(c.port)}({c.op})</td>
                    <td className="py-1.5 px-2 text-gray-800">Port working days</td>
                    <td className="py-1.5 px-2 text-right text-gray-500">1</td>
                    <td className="py-1.5 px-2 text-gray-800">Number of Days</td>
                    <td className="py-1.5 px-2">
                      <input
                        aria-label={`${c.port} port working days quantity`}
                        value={c.days ?? ""}
                        onChange={(e) => patchCall(c.id, { days: e.target.value.replace(/[^0-9.]/g, "") })}
                        placeholder="Add quantity"
                        className="w-full bg-transparent outline-none placeholder:text-gray-400"
                      />
                    </td>
                    <td className="py-1.5 px-2 text-right text-gray-800">{parseDays(c.days) ?? 0}</td>
                    <td className="py-1.5 text-gray-400">
                      <button type="button" onClick={() => patchCall(c.id, { days: null })} aria-label={`Remove ${c.port} port working days`} className="hover:text-red-600">
                        <X className="size-3.5" />
                      </button>
                    </td>
                  </tr>
                  <tr className="border-b border-gray-100">
                    <td colSpan={5} className="py-1 px-2 text-right font-semibold text-gray-700">Subtotal</td>
                    <td className="py-1 px-2 text-right text-gray-800">{parseDays(c.days) ?? 0}</td>
                    <td />
                  </tr>
                </React.Fragment>
              ))}
            <tr className="bg-gray-100">
              <td colSpan={5} className="py-1.5 px-2 text-right font-semibold text-gray-700">Total Days</td>
              <td className="py-1.5 px-2 text-right font-semibold text-gray-800">{totalDays}</td>
              <td />
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------------------------------
// Accounting tab
// ---------------------------------------------------------------------------------------------------------------------

interface GroupProps {
  call: PortCall;
  vesselType: string;
  inquiryRef: string;
  api: EditApi;
}

// One port of the Accounting Details table: its lines, the Subtotal and - under the Port Expenses line - the yellow
// icon and the 3 suggestion lines.
function AccountingGroup({ call, vesselType, inquiryRef, api }: GroupProps) {
  const planned = parseDays(call.days);
  // A suggestion is for the total Port Expenses of one port call, so it belongs to the FIRST Port Expenses line of a port.
  const peIndex = call.lines.findIndex((l) => l.head === "Port Expenses");
  const pe = peIndex >= 0 ? call.lines[peIndex] : undefined;

  // The 3 lines are shown when the overlay opens only while the Port Expenses line has no Rate yet.
  const { suggestion, expanded, iconRef, toggle, used } = usePortExpenseSuggestion({
    port: call.port,
    op: call.op,
    vesselType,
    plannedDays: planned,
    inquiryRef,
    defaultExpanded: !(pe && Number(pe.rate) > 0),
  });
  const showLines = !!pe && !!suggestion && expanded;

  const setLine = (id: number, patch: Partial<AcctLine>) =>
    api.setCalls((cs) =>
      cs.map((c) => (c.id === call.id ? { ...c, lines: c.lines.map((l) => (l.id === id ? { ...l, ...patch } : l)) } : c)),
    );
  const removeLine = (id: number) =>
    api.setCalls((cs) => cs.map((c) => (c.id === call.id ? { ...c, lines: c.lines.filter((l) => l.id !== id) } : c)));

  const applyRow = (line: AcctLine, row: SuggestionRow) => {
    // Only Select fills the Rate; Qty stays 1; the Amount follows from Rate x Qty; the 3 lines close.
    setLine(line.id, { rate: String(row.amount), qty: "1", picked: { key: row.key, amount: row.amount } });
    used(row);
  };

  if (call.lines.length === 0) return null;
  const rowCount = call.lines.length + (showLines ? 4 : 0); // the 3 lines and their heading are inside the port's merged cell
  const subtotal = call.lines.reduce((s, l) => s + lineAmount(l), 0);

  return (
    <>
      {call.lines.map((line, i) => {
        const isPe = i === peIndex;
        return (
          <React.Fragment key={line.id}>
            <tr className="border-b border-gray-100">
              {i === 0 && (
                <td rowSpan={rowCount} className="py-1.5 px-2 text-gray-800 align-middle border-b border-gray-100">
                  {portLabel(call.port)}
                </td>
              )}
              <td className="py-1.5 px-2 text-gray-800"><div className="max-w-[120px] truncate" title={line.head}>{line.head}</div></td>
              <td className="py-1.5 px-2 text-gray-800"><div className="max-w-[120px] truncate" title={line.particulars}>{line.particulars}</div></td>
              <td className="py-1.5 px-2 text-gray-800">{line.terms}</td>
              <td className="py-1.5 px-2">
                <input
                  aria-label={`${call.port} ${line.head} quantity`}
                  value={line.qty}
                  onChange={(e) => setLine(line.id, { qty: e.target.value.replace(/[^0-9.]/g, "") })}
                  className="w-8 text-right bg-transparent outline-none text-gray-800"
                />
              </td>
              <td className="py-1.5 px-2">
                <div className="flex items-center justify-end gap-1.5">
                  {isPe && suggestion && <PortExpenseSuggestionToggle ref={iconRef} expanded={expanded} onToggle={toggle} />}
                  <input
                    aria-label={`${call.port} ${line.head} rate`}
                    value={line.rate}
                    // Typing a Rate by hand means it is no longer one of the 3 suggestion lines.
                    onChange={(e) => setLine(line.id, { rate: e.target.value.replace(/[^0-9.]/g, ""), picked: undefined })}
                    placeholder="0"
                    className="w-20 text-right bg-transparent outline-none placeholder:text-gray-800 text-gray-800"
                  />
                </div>
              </td>
              <td className="py-1.5 px-2 text-right text-gray-800">{money(lineAmount(line))}</td>
              <td className="py-1.5 text-gray-400">
                <button type="button" onClick={() => removeLine(line.id)} aria-label={`Remove ${call.port} ${line.head}`} className="hover:text-red-600">
                  <X className="size-3.5" />
                </button>
              </td>
            </tr>
            {/* The 3 suggestion lines, directly under the Port Expenses line wherever it is in the port's lines. */}
            {isPe && showLines && suggestion && (
              <PortExpenseSuggestionLines
                layout="accounting"
                suggestion={suggestion}
                picked={line.picked}
                onSelect={(row) => applyRow(line, row)}
              />
            )}
          </React.Fragment>
        );
      })}
      <tr className="border-b border-gray-200">
        <td colSpan={6} className="py-1 px-2 text-right font-semibold text-gray-700">Subtotal</td>
        <td className="py-1 px-2 text-right font-semibold text-gray-800">{money(subtotal)}</td>
        <td />
      </tr>
    </>
  );
}

export function AccountingTabV2({ api, inquiryRef }: { api: EditApi; inquiryRef: string }) {
  const { model } = api;
  const groups = model.calls.filter((c) => c.port && c.lines.length > 0);
  const total = FREIGHT + groups.reduce((s, c) => s + c.lines.reduce((x, l) => x + lineAmount(l), 0), 0);

  return (
    <div className="p-6 space-y-8 text-[13px]">
      <div>
        <SectionHead>Freight Details</SectionHead>
        <Field label="Cargo Relet">Not Checked</Field>
        <div className="mt-4 text-gray-400 text-[12px] mb-2">Freight Calc Type</div>
        <div className="flex items-center gap-6 text-gray-700">
          {["Lumpsum", "Units", "Volume", "Weight", "Freight Ton"].map((t) => (
            <span key={t} className="flex items-center gap-2">
              <span className={`size-4 rounded-full border flex items-center justify-center ${t === "Lumpsum" ? "border-[#facc15]" : "border-gray-400"}`}>
                {t === "Lumpsum" && <span className="size-2 rounded-full bg-[#facc15]" />}
              </span>
              {t}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-x-8 mt-4">
          <Field label="Freight Currency">US Dollar</Field>
          <Field label="Freight Rate">$ 120,000</Field>
        </div>
        <div className="mt-4"><span className="text-gray-700">Gross Amount: </span><span className="text-gray-900 font-medium">$ 120,000</span></div>
      </div>

      <div>
        <SectionHead>Accounting Details</SectionHead>
        <div className="grid grid-cols-2 gap-x-8 mb-4">
          <Field label="Base Currency">US Dollar</Field>
          <Field label="Conversion Date">01/12/2026</Field>
        </div>

        <table className="w-full text-[12px] border-collapse">
          <thead>
            <tr className="bg-gray-100 text-gray-600 text-left">
              <th className="py-1.5 px-2 font-semibold">Cost Category</th>
              <th className="py-1.5 px-2 font-semibold">Account Head</th>
              <th className="py-1.5 px-2 font-semibold">Particulars</th>
              <th className="py-1.5 px-2 font-semibold">Terms</th>
              <th className="py-1.5 px-2 font-semibold">Qty</th>
              <th className="py-1.5 px-2 font-semibold text-right">Rate</th>
              <th className="py-1.5 px-2 font-semibold text-right">Amount</th>
              <th className="w-6" />
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-gray-100">
              <td className="py-1.5 px-2 text-gray-800">Freight Charge</td>
              <td className="py-1.5 px-2 text-gray-800">Freight</td>
              <td className="py-1.5 px-2 text-gray-800">Freight</td>
              <td className="py-1.5 px-2 text-gray-800">Lumpsum</td>
              <td className="py-1.5 px-2 text-gray-800">1</td>
              <td className="py-1.5 px-2 text-right text-gray-800">{fmt(FREIGHT)}</td>
              <td className="py-1.5 px-2 text-right text-gray-800">{money(FREIGHT)}</td>
              <td />
            </tr>
            <tr className="border-b border-gray-200">
              <td colSpan={6} className="py-1 px-2 text-right font-semibold text-gray-700">Subtotal</td>
              <td className="py-1 px-2 text-right font-semibold text-gray-800">{money(FREIGHT)}</td>
              <td />
            </tr>
            {groups.map((call) => (
              <AccountingGroup key={call.id} call={call} vesselType={model.vesselType} inquiryRef={inquiryRef} api={api} />
            ))}
          </tbody>
        </table>

        <div className="mt-3 text-[12px] text-gray-400 border-b border-gray-200 pb-1 w-44">Choose cost category</div>
        <div className="flex justify-end mt-3 text-[12px]">
          <span className="font-semibold text-gray-700 mr-6">Total Income Expense</span>
          <span className={`font-semibold ${total < 0 ? "text-red-600" : "text-gray-900"}`}>{money(total)}</span>
        </div>
      </div>
    </div>
  );
}
