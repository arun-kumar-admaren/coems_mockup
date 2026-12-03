import React, { useEffect, useRef, useState } from "react";
import { X, Plus, Trash2, ChevronUp, ChevronDown, CalendarDays } from "lucide-react";
import { SAMPLE_PORTS, VESSEL_TYPES, type Operation, type SuggestionRow } from "./port-expense-suggestion";
import {
  PortExpenseSuggestionLines,
  PortExpenseSuggestionToggle,
  type PickedSuggestion,
} from "./port-expense-suggestion-list";
import { usePortExpenseSuggestion } from "./use-port-expense-suggestion";

// "New Inquiry from Email" overlay of the Inquiry module, laid out like the UAT add overlay. Only the parts needed to
// show "Suggested Port Expenses" are interactive (ports, planned port days, intended vessel type, the Rate cell of the
// Port Expenses line); the rest is a static copy of the UAT form so the feature is seen in its real place.

interface Line {
  id: number;
  head: string;
  rate: string;
  qty: string;
  picked?: PickedSuggestion; // the suggestion line selected last on the Port Expenses line ("Current selection")
}

interface PortCard {
  id: number;
  port: string;
  plannedDays: string;
  lines: Line[];
}

const DEFAULT_HEADS = ["Stevedoring expenses", "Lashing/welding gang expenses", "Port Expenses"];

let nextId = 1;
const newId = () => nextId++;
const newCard = (): PortCard => ({ id: newId(), port: "", plannedDays: "", lines: [] });
const defaultLines = (): Line[] => DEFAULT_HEADS.map((head) => ({ id: newId(), head, rate: "", qty: "1" }));

const money = (value: number) => `$ ${Math.round(value).toLocaleString("en-US")}`;

function Field({ label, children, className = "" }: { label: string; children?: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <div className="text-[11px] text-gray-500 mb-0.5">{label}</div>
      {children}
    </div>
  );
}

function UnderlineInput({
  value,
  onChange,
  placeholder,
  suffix,
  required,
  type = "text",
  className = "",
}: {
  value?: string;
  onChange?: (v: string) => void;
  placeholder?: string;
  suffix?: string;
  required?: boolean;
  type?: string;
  className?: string;
}) {
  return (
    <div className={`flex items-baseline border-b ${required ? "border-red-400" : "border-gray-300"} ${className}`}>
      <input
        type={type}
        value={value ?? ""}
        onChange={(e) => onChange?.(e.target.value)}
        placeholder={placeholder}
        className={`flex-1 min-w-0 bg-transparent py-1 text-[13px] outline-none ${
          required ? "placeholder:text-red-500" : "placeholder:text-gray-400"
        }`}
      />
      {suffix && <span className="text-[12px] text-gray-500 pl-1">{suffix}</span>}
    </div>
  );
}

function UnderlineSelect({
  value,
  onChange,
  placeholder,
  options,
  required,
}: {
  value: string;
  onChange?: (v: string) => void;
  placeholder: string;
  options: string[];
  required?: boolean;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange?.(e.target.value)}
      className={`w-full bg-transparent border-b ${required ? "border-red-400" : "border-gray-300"} py-1 text-[13px] outline-none ${
        value ? "text-gray-900" : required ? "text-red-500" : "text-gray-400"
      }`}
    >
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
    </select>
  );
}

function SectionTitle({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between mt-6 mb-2">
      <h3 className="text-[13px] font-semibold text-gray-900">{children}</h3>
      {action}
    </div>
  );
}

interface PortCardViewProps {
  title: string;
  op: Operation;
  card: PortCard;
  vesselType: string;
  inquiryRef: string;
  onChange: (next: PortCard) => void;
  onRemove: () => void;
}

function PortCardView({ title, op, card, vesselType, inquiryRef, onChange, onRemove }: PortCardViewProps) {
  const [open, setOpen] = useState(true);
  const portLabel = SAMPLE_PORTS.find((p) => p.name === card.port);
  const days = card.plannedDays.trim() === "" ? null : Number(card.plannedDays);
  const plannedDays = days !== null && Number.isFinite(days) && days > 0 ? days : null;

  // The 3 suggestion lines sit under the Port Expenses line. They are shown by default as soon as a suggestion exists,
  // hidden once the user selects one, and shown again whenever the yellow info icon is clicked.
  const { suggestion, expanded, setExpanded, iconRef, toggle: toggleSuggestions, used } = usePortExpenseSuggestion({
    port: card.port,
    op,
    vesselType,
    plannedDays,
    inquiryRef,
  });

  const selectPort = (name: string) => {
    onChange({ ...card, port: name, lines: name ? (card.lines.length ? card.lines : defaultLines()) : [] });
    // A new port is a new decision: the 3 lines of that port are shown.
    if (name) setExpanded(true);
  };

  const setLine = (id: number, patch: Partial<Line>) =>
    onChange({ ...card, lines: card.lines.map((l) => (l.id === id ? { ...l, ...patch } : l)) });

  const removeLine = (id: number) => onChange({ ...card, lines: card.lines.filter((l) => l.id !== id) });

  const applyRow = (line: Line, row: SuggestionRow) => {
    // Only Select on a line fills the Rate. Qty stays 1 and the Amount follows from Rate x Qty. The 3 lines then close.
    setLine(line.id, { rate: String(row.amount), qty: "1", picked: { key: row.key, amount: row.amount } });
    used(row);
  };

  const timeText = plannedDays === null ? "None" : `${Math.floor(plannedDays)}d ${Math.round((plannedDays % 1) * 24)}h 0m`;
  const daysWord = op === "L" ? "Loading Days" : op === "D" ? "Discharge Days" : "Bunkering Days";

  return (
    <div className="border border-gray-200 rounded mb-3">
      <div className="flex items-center justify-between bg-gray-100 px-3 py-2">
        <button type="button" onClick={() => setOpen((v) => !v)} className="flex items-center gap-2 text-[13px] text-gray-700">
          {open ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
          {card.port ? `${card.port}${portLabel ? ` (${portLabel.country})` : ""}` : ""}
        </button>
        <button type="button" onClick={onRemove} aria-label={`Remove ${title}`} className="text-gray-500 hover:text-red-600">
          <Trash2 className="size-4" />
        </button>
      </div>

      {open && (
        <div className="px-3 pb-3 pt-2">
          <div className="grid grid-cols-2 gap-x-6 gap-y-4">
            <Field label="Search Ports">
              <UnderlineSelect
                value={card.port}
                onChange={selectPort}
                placeholder="Search Ports"
                options={SAMPLE_PORTS.map((p) => p.name)}
                required={!card.port}
              />
            </Field>
            <Field label={op === "L" ? "Loading Terms" : op === "D" ? "Discharge Term" : "Bunkering Terms"}>
              <UnderlineSelect value="" placeholder={op === "L" ? "Loading Terms" : op === "D" ? "Discharge Term" : "Bunkering Terms"} options={["FIOS", "FILO", "Liner terms"]} />
            </Field>
          </div>

          {op !== "B" && (
            <div className="grid grid-cols-4 gap-x-6 mt-4">
              <UnderlineInput placeholder="Unit/Number" suffix="nos" />
              <UnderlineInput placeholder="Total Volume" suffix="cbm" required={op === "L"} />
              <UnderlineInput placeholder="Total Weight" suffix="mts" required={op === "L"} />
              <UnderlineInput placeholder="Freight Ton" suffix="frts" />
            </div>
          )}

          {card.port && (
            <>
              {/* Days table: "Port working days" is the planned stay used by the suggestion. */}
              <div className="text-[12px] text-gray-600 mt-5 mb-1">{daysWord}</div>
              <table className="w-full text-[12px]">
                <thead>
                  <tr className="bg-gray-100 text-gray-600 text-left">
                    <th className="py-1.5 px-2 font-semibold">Type</th>
                    <th className="py-1.5 px-2 font-semibold">Unit</th>
                    <th className="py-1.5 px-2 font-semibold text-right">Rate</th>
                    <th className="py-1.5 px-2 font-semibold w-28">Qty</th>
                    <th className="py-1.5 px-2 font-semibold text-right">Time</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-gray-100">
                    <td className="py-1.5 px-2 text-gray-800">Port working days</td>
                    <td className="py-1.5 px-2 text-gray-800">Number of Days</td>
                    <td className="py-1.5 px-2 text-right text-gray-400">1</td>
                    <td className="py-1.5 px-2">
                      <input
                        aria-label="Port working days quantity"
                        value={card.plannedDays}
                        onChange={(e) => onChange({ ...card, plannedDays: e.target.value.replace(/[^0-9.]/g, "") })}
                        placeholder="Add quantity"
                        className="w-full bg-transparent outline-none placeholder:text-gray-400 text-[12px]"
                      />
                    </td>
                    <td className="py-1.5 px-2 text-right text-gray-800">{timeText}</td>
                  </tr>
                </tbody>
              </table>

              <div className="text-[12px] text-gray-600 mt-4 mb-1">Income/Expense</div>
              <table className="w-full text-[12px]">
                <thead>
                  <tr className="bg-gray-100 text-gray-600 text-left">
                    <th className="py-1.5 px-2 font-semibold">Account Head</th>
                    <th className="py-1.5 px-2 font-semibold">Particulars</th>
                    <th className="py-1.5 px-2 font-semibold">Terms</th>
                    <th className="py-1.5 px-2 font-semibold text-right w-44">Rate</th>
                    <th className="py-1.5 px-2 font-semibold text-right w-14">Qty</th>
                    <th className="py-1.5 px-2 font-semibold text-right w-28">Amount</th>
                    <th className="w-6" />
                  </tr>
                </thead>
                <tbody>
                  {card.lines.map((line) => {
                    const rate = Number(line.rate) || 0;
                    const qty = Number(line.qty) || 0;
                    const isPortExpenses = line.head === "Port Expenses";
                    return (
                      <React.Fragment key={line.id}>
                      <tr className="border-b border-gray-100">
                        <td className="py-1.5 px-2 text-gray-800">{line.head}</td>
                        <td className="py-1.5 px-2 text-gray-800">{line.head}</td>
                        <td className="py-1.5 px-2 text-gray-800">Lumpsum</td>
                        <td className="py-1.5 px-2">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* The yellow icon is only on the Port Expenses line, and only when a suggestion exists. */}
                            {isPortExpenses && suggestion && (
                              <PortExpenseSuggestionToggle ref={iconRef} expanded={expanded} onToggle={toggleSuggestions} />
                            )}
                            <input
                              aria-label={`${line.head} rate`}
                              value={line.rate}
                              // Typing a Rate by hand means it is no longer one of the 3 suggestion lines.
                              onChange={(e) => setLine(line.id, { rate: e.target.value.replace(/[^0-9.]/g, ""), picked: undefined })}
                              placeholder="0"
                              className="w-24 text-right bg-transparent outline-none placeholder:text-gray-800 text-gray-800"
                            />
                          </div>
                        </td>
                        <td className="py-1.5 px-2 text-right">
                          <input
                            aria-label={`${line.head} quantity`}
                            value={line.qty}
                            onChange={(e) => setLine(line.id, { qty: e.target.value.replace(/[^0-9.]/g, "") })}
                            className="w-10 text-right bg-transparent outline-none text-gray-800"
                          />
                        </td>
                        <td className="py-1.5 px-2 text-right text-gray-800">{money(rate * qty)}</td>
                        <td className="py-1.5 text-gray-400">
                          <button type="button" onClick={() => removeLine(line.id)} aria-label={`Remove ${line.head}`} className="hover:text-red-600">
                            <X className="size-3.5" />
                          </button>
                        </td>
                      </tr>
                      {/* The 3 suggestion lines, directly under the Port Expenses line. */}
                      {isPortExpenses && suggestion && expanded && (
                        <PortExpenseSuggestionLines
                          suggestion={suggestion}
                          picked={line.picked}
                          onSelect={(row) => applyRow(line, row)}
                        />
                      )}
                      </React.Fragment>
                    );
                  })}
                  <tr>
                    <td className="py-1.5 px-2 text-gray-400">Account Head</td>
                    <td className="py-1.5 px-2"><span className="bg-gray-100 text-gray-400 px-1.5 rounded">particulars</span></td>
                    <td className="py-1.5 px-2 text-gray-800">Lumpsum</td>
                    <td className="py-1.5 px-2 text-right text-gray-400">rate</td>
                    <td className="py-1.5 px-2 text-right text-gray-800">1</td>
                    <td className="py-1.5 px-2 text-right text-gray-400">$</td>
                    <td />
                  </tr>
                </tbody>
              </table>
            </>
          )}
        </div>
      )}
    </div>
  );
}

// The optional fields of the Add Fields list. Intended Vessel Type is NOT in this list any more (v2.0): it is always
// shown, as the first field of the Chartering section, because the Suggested Port Expenses depend on it.
const OPTIONAL_FIELDS = ["Commission", "Cargo Description", "Cargo Dimensions", "Intended Vessel", "Port of Loading", "Port of Discharge"];
// Port of Loading / Discharge are already on the form; choosing them adds one more port card (shown red, as in UAT).
const ALWAYS_LISTED = ["Port of Loading", "Port of Discharge"];

export function InquiryAddOverlay({ onClose }: { onClose: () => void }) {
  const [email, setEmail] = useState("");
  const [vesselType, setVesselType] = useState("");
  const [loading, setLoading] = useState<PortCard[]>([newCard()]);
  const [discharge, setDischarge] = useState<PortCard[]>([newCard()]);
  const [bunkering, setBunkering] = useState<PortCard[]>([]);
  const [addedFields, setAddedFields] = useState<string[]>([]);
  const [fieldsMenuOpen, setFieldsMenuOpen] = useState(false);
  const fieldsMenuRef = useRef<HTMLDivElement>(null);
  const inquiryRef = "New inquiry (unsaved)";

  useEffect(() => {
    if (!fieldsMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!fieldsMenuRef.current?.contains(e.target as Node)) setFieldsMenuOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [fieldsMenuOpen]);

  const pickField = (name: string) => {
    if (name === "Port of Loading") setLoading((list) => [...list, newCard()]);
    else if (name === "Port of Discharge") setDischarge((list) => [...list, newCard()]);
    else setAddedFields((list) => (list.includes(name) ? list : [...list, name]));
    setFieldsMenuOpen(false);
  };
  const has = (name: string) => addedFields.includes(name);
  const listedFields = OPTIONAL_FIELDS.filter((f) => ALWAYS_LISTED.includes(f) || !has(f));

  const update = (list: PortCard[], set: (v: PortCard[]) => void, card: PortCard) =>
    set(list.map((c) => (c.id === card.id ? card : c)));

  const section = (
    title: string,
    op: Operation,
    list: PortCard[],
    set: (v: PortCard[]) => void,
    note?: string,
  ) => (
    <>
      <SectionTitle
        action={
          <button type="button" onClick={() => set([...list, newCard()])} aria-label={`Add ${title}`} className="text-gray-500 hover:text-gray-900">
            <Plus className="size-4" />
          </button>
        }
      >
        {title}
        {note && <span className="ml-2 text-[10px] font-normal text-gray-400">{note}</span>}
      </SectionTitle>
      {list.length === 0 && <div className="text-[12px] text-gray-400 mb-2">No bunkering stop added.</div>}
      {list.map((card) => (
        <PortCardView
          key={card.id}
          title={title}
          op={op}
          card={card}
          vesselType={vesselType}
          inquiryRef={inquiryRef}
          onChange={(next) => update(list, set, next)}
          onRemove={() => set(list.filter((c) => c.id !== card.id))}
        />
      ))}
    </>
  );

  return (
    <div className="fixed inset-y-0 right-0 w-[82%] min-w-[900px] max-w-full bg-white shadow-[-10px_0_30px_rgba(0,0,0,0.15)] z-50 flex flex-col font-sans animate-in slide-in-from-right duration-300 border-l border-gray-200">
      {/* Title bar */}
      <div className="flex items-center justify-between px-4 h-11 border-b border-gray-200 shrink-0">
        <span className="text-[13px] text-gray-800">New Inquiry from Email</span>
        <button onClick={onClose} aria-label="Close" className="text-gray-500 hover:text-gray-900 hover:bg-gray-100 p-1 rounded">
          <X className="size-5" />
        </button>
      </div>

      <div className="flex flex-1 min-h-0">
        {/* Left: pasted email */}
        <div className="w-[290px] shrink-0 flex flex-col border-r border-gray-200 bg-white">
          <div className="px-3 pt-3 text-[12px] text-gray-400">Paste your email below</div>
          <textarea
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="flex-1 m-3 mt-1 border border-dashed border-gray-300 rounded p-2 text-[12px] outline-none resize-none"
          />
          <div className="flex items-center justify-between px-3 py-2 border-t border-gray-200">
            <button disabled className="px-3 py-1.5 text-[12px] rounded bg-gray-200 text-gray-400">Extract Details</button>
            <label className="flex items-center gap-1.5 text-[12px] text-gray-700">
              <input type="checkbox" /> Create Estimate
            </label>
            <button disabled className="px-3 py-1.5 text-[12px] rounded bg-gray-200 text-gray-400">Save</button>
          </div>
        </div>

        {/* Right: form */}
        <div className="flex-1 min-w-0 flex flex-col bg-white">
          <div className="flex justify-end px-4 py-2 border-b border-gray-100 shrink-0">
            <div className="relative" ref={fieldsMenuRef}>
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={fieldsMenuOpen}
                onClick={() => setFieldsMenuOpen((v) => !v)}
                className="flex items-center gap-1.5 bg-[#fde047] hover:bg-[#facc15] text-gray-900 px-3 py-1.5 rounded text-[12px] font-medium"
              >
                <Plus className="size-3.5" /> Add Fields
              </button>
              {fieldsMenuOpen && (
                <ul role="menu" aria-label="Add Fields" className="absolute right-0 top-full mt-2 w-56 bg-white rounded shadow-[0_4px_20px_rgba(0,0,0,0.18)] py-2 z-30">
                  {listedFields.map((f) => (
                    <li key={f} role="none">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => pickField(f)}
                        className={`w-full text-left px-4 py-1.5 text-[12px] hover:bg-gray-100 ${ALWAYS_LISTED.includes(f) ? "text-red-600" : "text-gray-600"}`}
                      >
                        {f}
                      </button>
                    </li>
                  ))}
                  {listedFields.length === 0 && <li className="px-4 py-1.5 text-[12px] text-gray-400">All fields added</li>}
                </ul>
              )}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-4 pb-16">
            <SectionTitle>Cargo Details</SectionTitle>
            <div className="grid grid-cols-2 gap-x-8 gap-y-4">
              <UnderlineSelect value="" placeholder="Indication Type" options={["GENCON", "HEAVYCON 2007", "HEAVYLIFTVOY"]} required />
              <UnderlineSelect value="" placeholder="Cargo Category" options={["Project cargo", "Breakbulk", "Bulk"]} required />
              <UnderlineSelect value="" placeholder="Cargo Subcategory" options={["Wind energy", "Oil and gas"]} />
              <UnderlineInput placeholder="Cargo Name *" required />
              {has("Cargo Description") && <UnderlineInput placeholder="Cargo Description" />}
              <Field label="Base Currency"><UnderlineSelect value="US Dollar" placeholder="" options={["US Dollar", "Euro"]} /></Field>
              <Field label="Conversion Rate As On">
                <div className="flex items-center border-b border-gray-300 py-1 text-[13px] text-gray-800 justify-between">
                  01/12/2026 <CalendarDays className="size-4 text-gray-500" />
                </div>
              </Field>
            </div>

            <SectionTitle>Client</SectionTitle>
            <div className="space-y-4">
              <UnderlineSelect value="" placeholder="Related Scope" options={[]} />
              <UnderlineSelect value="" placeholder="Account" options={[]} />
              <UnderlineSelect value="" placeholder="Broker" options={[]} />
            </div>

            {has("Commission") && (
              <>
                <SectionTitle>Commissions</SectionTitle>
                <div className="grid grid-cols-3 gap-x-6 border border-gray-200 rounded p-3">
                  <Field label="Choose Type"><UnderlineSelect value="HQ" placeholder="" options={["HQ", "Broker"]} /></Field>
                  <Field label="Choose Name"><UnderlineSelect value="Management Fee" placeholder="" options={["Management Fee", "Address Commission"]} /></Field>
                  <Field label="Add Rate *"><UnderlineInput value="5" suffix="%" /></Field>
                </div>
              </>
            )}

            {section("Port of Loading", "L", loading, setLoading)}
            {section("Port of Discharge", "D", discharge, setDischarge)}
            {section("Bunkering Stops", "B", bunkering, setBunkering, "new in v2.0 (assumed)")}

            <SectionTitle>Cargo Measurement Summary</SectionTitle>
            <div className="text-[12px] text-gray-400 border-b border-gray-300 pb-6">Cargo Description</div>
            <div className="grid grid-cols-4 gap-x-6 mt-4">
              <UnderlineInput placeholder="Unit/Number" suffix="nos." />
              <UnderlineInput placeholder="Total Volume" suffix="cbm" />
              <UnderlineInput placeholder="Total Weight" suffix="mts" />
              <UnderlineInput placeholder="Freight Ton" suffix="frts" />
            </div>

            {has("Cargo Dimensions") && (
              <>
                <SectionTitle>Cargo Dimensions</SectionTitle>
                <button type="button" className="w-full py-2 bg-gray-100 hover:bg-gray-200 text-[12px] text-gray-800 font-medium rounded">
                  Add Cargo Dimensions
                </button>
              </>
            )}

            <SectionTitle>
              Chartering
              <span className="ml-2 text-[10px] font-normal text-gray-400">Intended Vessel Type is always shown (no longer in Add Fields) - v2.0</span>
            </SectionTitle>
            <div className="space-y-4">
              {/* Always shown, first field of Chartering: the intended vessel type decides which past calls the suggestion uses. */}
              <UnderlineSelect value={vesselType} onChange={setVesselType} placeholder="Intended Vessel Type" options={VESSEL_TYPES} />
              {has("Intended Vessel") && (
                <UnderlineSelect value="" placeholder="Intended Vessel" options={["ADM ATLAS", "ADM BOREAS", "ADM GALENA"]} />
              )}
              <Field label="Assigned Office"><div className="border-b border-gray-300 py-1 text-[13px] text-gray-800">Demo Shipping GmbH – Headquarters</div></Field>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
