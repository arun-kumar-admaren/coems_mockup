// Suggested Port Expenses for the Inquiry add overlay (v2.0 mockup).
//
// This mirrors the user story "Inquiry - Suggested Port Expenses": a port, an operation (Loading / Discharge /
// Bunkering), the inquiry's intended vessel type and the planned port days go in; a list of options (Typical,
// High, Last call) with details comes out, or null when no suggestion is available (no icon is shown then).
//
// The numbers below are SAMPLE data shaped like the production suggestion table (one row per port + operation +
// vessel scope with pre-computed statistics). They are not a live calculation.

export type Operation = "L" | "D" | "B";
export type Confidence = "High" | "Medium" | "Low";

export const OPERATION_LABEL: Record<Operation, string> = { L: "Loading", D: "Discharge", B: "Bunkering" };
const OPERATION_WORD: Record<Operation, string> = { L: "loading", D: "discharge", B: "bunkering" };

export const UHL_GROUP_SCOPE = "UHL F900 Ecolifter vessels (all types)";
// Point 28: these four types are treated as one group, the UHL F900 Ecolifter.
export const UHL_GROUP_TYPES = ["UHL 900 ECO MG", "UHL 900 ECO MG 4,5m", "UHL 900 ECO TTS", "UHL 900 ECO TTS 6m"];

export const VESSEL_TYPES = [
  ...UHL_GROUP_TYPES,
  "UHL 800",
  "UHL 160",
  "Panamax",
  "Handy Bulker",
  "F300",
  "Peak B-Type",
  "Deckcarrier",
];

// "Today" is fixed so that the 18-month "older data" rule behaves the same on every demo day.
const REFERENCE_DATE = new Date(2026, 11, 1);
const LONG_STAY_DAYS = 8;

interface PastCall {
  voyage: string;
  vessel: string;
  dateISO: string; // yyyy-mm-dd
  days: number | null;
  amount: number;
}

interface Band {
  n: number;
  typical: number;
  low: number; // P20
  high: number; // P80
  daysMin: number | null;
  daysMax: number | null;
  periodFrom: string;
  periodTo: string;
  confidence: Confidence;
}

interface Curve {
  refDays: number;
  refAmount: number;
  exponent: number;
  lowFactor: number;
  highFactor: number;
  minDays: number;
  maxDays: number;
}

interface Entry {
  port: string;
  op: Operation;
  scope: "group" | string; // "group" = all four UHL 900 ECO types, otherwise one vessel type
  normal: Band;
  long?: Band; // stays of 8 days or more, kept apart where they clearly cost more
  normalMaxDays?: number; // longest stay among the "normal" calls
  curve?: Curve; // ports where the bill clearly rises with the stay
  last: PastCall;
}

const ENTRIES: Entry[] = [
  {
    port: "Rostock",
    op: "L",
    scope: "group",
    normal: { n: 9, typical: 24134, low: 22712, high: 25779, daysMin: 1, daysMax: 5, periodFrom: "Jun 2024", periodTo: "Jul 2026", confidence: "High" },
    long: { n: 4, typical: 34900, low: 32473, high: 41468, daysMin: 8, daysMax: 11, periodFrom: "Mar 2024", periodTo: "Apr 2025", confidence: "High" },
    normalMaxDays: 5,
    last: { voyage: "ATL 2603", vessel: "ADM ATLAS", dateISO: "2026-07-13", days: 5, amount: 24600 },
  },
  {
    port: "Rostock",
    op: "D",
    scope: "group",
    normal: { n: 8, typical: 18998, low: 18786, high: 19554, daysMin: 1, daysMax: 3, periodFrom: "Jan 2024", periodTo: "Jun 2026", confidence: "High" },
    last: { voyage: "BOR 2604", vessel: "ADM BOREAS", dateISO: "2026-06-09", days: 2, amount: 19000 },
  },
  {
    port: "Las Palmas",
    op: "B",
    scope: "group",
    normal: { n: 6, typical: 4400, low: 3900, high: 4750, daysMin: 0.5, daysMax: 1.5, periodFrom: "Feb 2025", periodTo: "Aug 2026", confidence: "Medium" },
    last: { voyage: "CAS 2605", vessel: "ADM CASTOR", dateISO: "2026-08-22", days: 0.8, amount: 890 },
  },
  {
    port: "Singapore",
    op: "B",
    scope: "group",
    normal: { n: 34, typical: 2050, low: 1750, high: 2300, daysMin: 0.3, daysMax: 2, periodFrom: "Jan 2024", periodTo: "Nov 2026", confidence: "High" },
    last: { voyage: "DEL 2605", vessel: "ADM DELPHI", dateISO: "2026-11-03", days: 0.7, amount: 2100 },
  },
  {
    port: "Able Seaton",
    op: "L",
    scope: "group",
    // Only one past call: always Low confidence and "rough guide" (point 39).
    normal: { n: 1, typical: 41200, low: 41200, high: 51100, daysMin: 4, daysMax: 4, periodFrom: "Aug 2025", periodTo: "Aug 2025", confidence: "Low" },
    last: { voyage: "EOS 2506", vessel: "ADM EOS", dateISO: "2025-08-04", days: 4, amount: 41200 },
  },
  {
    port: "Cuxhaven",
    op: "L",
    scope: "group",
    // Last call older than 18 months: the explanation says "Based on older data" (point 41).
    normal: { n: 5, typical: 33800, low: 29900, high: 36400, daysMin: 1, daysMax: 4, periodFrom: "Jan 2024", periodTo: "Feb 2025", confidence: "Medium" },
    last: { voyage: "DEL 2501", vessel: "ADM DELPHI", dateISO: "2025-02-11", days: 3, amount: 34200 },
  },
  {
    port: "Rotterdam",
    op: "L",
    scope: "group",
    normal: { n: 11, typical: 23400, low: 20100, high: 27800, daysMin: 1.5, daysMax: 6, periodFrom: "Feb 2024", periodTo: "Oct 2026", confidence: "High" },
    last: { voyage: "FAL 2604", vessel: "ADM FALCO", dateISO: "2026-10-06", days: 4, amount: 25900 },
  },
  {
    port: "Rotterdam",
    op: "D",
    scope: "group",
    normal: { n: 14, typical: 24500, low: 21800, high: 28200, daysMin: 1, daysMax: 5, periodFrom: "Jan 2024", periodTo: "Sep 2026", confidence: "High" },
    last: { voyage: "CAS 2603", vessel: "ADM CASTOR", dateISO: "2026-09-14", days: 3, amount: 22600 },
  },
  {
    // A port where the bill clearly rises with the length of the stay (point 34).
    port: "Taichung",
    op: "D",
    scope: "group",
    normal: { n: 22, typical: 15700, low: 13300, high: 20400, daysMin: 1.5, daysMax: 9, periodFrom: "Jan 2024", periodTo: "Oct 2026", confidence: "High" },
    curve: { refDays: 3, refAmount: 15700, exponent: 0.45, lowFactor: 0.85, highFactor: 1.3, minDays: 1.5, maxDays: 9 },
    last: { voyage: "ATL 2602", vessel: "ADM ATLAS", dateISO: "2026-10-04", days: 4.5, amount: 16200 },
  },
  {
    // One vessel type with its own suggestion because its own calls predicted its bills clearly better (point 29).
    port: "Taichung",
    op: "D",
    scope: "UHL 900 ECO MG",
    normal: { n: 9, typical: 17800, low: 16100, high: 19900, daysMin: 2, daysMax: 6, periodFrom: "Mar 2024", periodTo: "Sep 2026", confidence: "High" },
    last: { voyage: "GAL 2604", vessel: "ADM GALENA", dateISO: "2026-09-08", days: 3.5, amount: 18400 },
  },
];

export const SAMPLE_PORTS: { name: string; country: string }[] = [
  { name: "Rostock", country: "Germany" },
  { name: "Las Palmas", country: "Spain" },
  { name: "Able Seaton", country: "United Kingdom" },
  { name: "Aabenraa", country: "Denmark" },
  { name: "Cuxhaven", country: "Germany" },
  { name: "Rotterdam", country: "Netherlands" },
  { name: "Singapore", country: "Singapore" },
  { name: "Taichung", country: "Taiwan" },
  { name: "Gdynia", country: "Poland" },
  { name: "Valencia", country: "Spain" },
];

export type SuggestionMode = "normal" | "long" | "gap" | "curve";

export interface SuggestionRow {
  key: "typical" | "high" | "last";
  name: string; // "Port Expense - Typical (Median)"
  amount: number;
  justification: string[]; // how this figure was worked out, one short sentence each (shown behind the info icon)
}

export interface Suggestion {
  title: string;
  mode: SuggestionMode;
  confidence: Confidence;
  rangeText: string;
  basis: string; // "9 past calls · 1.0-5.0 days · Jun 2024 - Jul 2026 · UHL F900 Ecolifter vessels (all types)"
  rows: SuggestionRow[]; // always the 3 lines: Typical (median), High (P80), Last call
  warning?: string;
  suggestedAmounts: { typical: number; high: number; last: number };
  calls: number;
  scopeLabel: string;
}

export interface SuggestionRequest {
  port: string;
  op: Operation;
  vesselType: string; // "" = no intended vessel type
  plannedDays: number | null;
}

// Point 17: nearest 100 from 10,000, nearest 50 from 1,000, nearest 10 below that.
export function roundSuggested(value: number): number {
  if (value >= 10000) return Math.round(value / 100) * 100;
  if (value >= 1000) return Math.round(value / 50) * 50;
  return Math.round(value / 10) * 10;
}

const money = (value: number) => `$${value.toLocaleString("en-US")}`;
const dayText = (value: number) => value.toFixed(1);

function monthsBetween(fromISO: string, to: Date): number {
  const from = new Date(fromISO);
  return (to.getFullYear() - from.getFullYear()) * 12 + (to.getMonth() - from.getMonth());
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Dates are built from the ISO string by hand so every browser prints the same short month ("Sep", never "Sept").
function monthLabel(iso: string): string {
  const [y, m] = iso.split("-");
  return `${MONTHS[Number(m) - 1]} ${y}`;
}

function dayLabel(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${Number(d)} ${MONTHS[Number(m) - 1]} ${y}`;
}

function findEntry(port: string, op: Operation, vesselType: string): { entry: Entry; scopeLabel: string } | null {
  // Point 30: every vessel type outside the UHL 900 ECO group gets no suggestion.
  if (vesselType && !UHL_GROUP_TYPES.includes(vesselType)) return null;
  // Point 29: a type gets its own suggestion only where one exists; otherwise the group (points 28 and 31).
  const own = vesselType ? ENTRIES.find((e) => e.port === port && e.op === op && e.scope === vesselType) : undefined;
  if (own) return { entry: own, scopeLabel: `${vesselType} vessels` };
  const group = ENTRIES.find((e) => e.port === port && e.op === op && e.scope === "group");
  return group ? { entry: group, scopeLabel: UHL_GROUP_SCOPE } : null;
}

export function getSuggestion(req: SuggestionRequest): Suggestion | null {
  const found = findEntry(req.port, req.op, req.vesselType);
  if (!found) return null;
  const { entry, scopeLabel } = found;
  const days = req.plannedDays !== null && req.plannedDays > 0 ? req.plannedDays : null;
  const opWord = OPERATION_WORD[req.op];

  let mode: SuggestionMode = "normal";
  let typical = entry.normal.typical;
  let low = entry.normal.low;
  let high = entry.normal.high;
  let n = entry.normal.n;
  let daysMin = entry.normal.daysMin;
  let daysMax = entry.normal.daysMax;
  let periodFrom = entry.normal.periodFrom;
  let periodTo = entry.normal.periodTo;
  let confidence = entry.normal.confidence;
  let extraSentence = "";

  if (entry.long && days !== null && days >= LONG_STAY_DAYS) {
    // Point 33: a long planned stay uses only the long-stay calls.
    mode = "long";
    ({ n, typical, low, high, daysMin, daysMax, periodFrom, periodTo, confidence } = entry.long);
  } else if (entry.long && days !== null && entry.normalMaxDays !== undefined && days > entry.normalMaxDays) {
    // Point 35: no past call had a stay in between, so halfway between the two groups, Low confidence.
    mode = "gap";
    typical = (entry.normal.typical + entry.long.typical) / 2;
    low = entry.normal.low;
    high = entry.long.high;
    n = entry.normal.n + entry.long.n;
    daysMin = entry.normal.daysMin;
    daysMax = entry.long.daysMax;
    periodFrom = entry.long.periodFrom;
    periodTo = entry.normal.periodTo;
    confidence = "Low";
  } else if (entry.long) {
    extraSentence = `Based on calls with stays under ${LONG_STAY_DAYS} days.`;
  } else if (entry.curve) {
    // Point 34: the amounts follow the planned days, never beyond the stays seen in past calls.
    mode = "curve";
    const c = entry.curve;
    const used = Math.min(Math.max(days ?? c.refDays, c.minDays), c.maxDays);
    typical = c.refAmount * Math.pow(used / c.refDays, c.exponent);
    low = typical * c.lowFactor;
    high = typical * c.highFactor;
    if (days !== null) {
      extraSentence = `Adjusted for the planned stay of ${Number.isInteger(days) ? days : dayText(days)} days.`;
    }
  }

  // Point 39: 1 or 2 past calls are always Low confidence.
  if (n <= 2) confidence = "Low";

  const typicalR = roundSuggested(typical);
  const highR = roundSuggested(high);
  const lowR = roundSuggested(low);
  const lastR = roundSuggested(entry.last.amount);

  // Point 36: planned stay outside the stays seen in any past call.
  const seenMin = Math.min(...[entry.normal.daysMin, entry.long?.daysMin, entry.curve?.minDays].filter((v): v is number => v != null));
  const seenMax = Math.max(...[entry.normal.daysMax, entry.long?.daysMax, entry.curve?.maxDays].filter((v): v is number => v != null));
  const warning =
    days !== null && (days < seenMin || days > seenMax) ? "Planned stay is outside the stays seen in past calls" : undefined;

  const stale = monthsBetween(entry.last.dateISO, REFERENCE_DATE) > 18;
  const lastMonth = monthLabel(entry.last.dateISO);

  const daysText =
    daysMin === null || daysMax === null
      ? "port days not recorded"
      : daysMin === daysMax
        ? `${dayText(daysMin)} days`
        : `${dayText(daysMin)}-${dayText(daysMax)} days`;
  const periodText = periodFrom === periodTo ? periodFrom : `${periodFrom} - ${periodTo}`;
  const basis = `${n} past call${n === 1 ? "" : "s"} · ${daysText} · ${periodText} · ${scopeLabel}`;

  // The justification of each of the 3 lines is built from fixed text (the info icon on the line shows it).
  const callWord = `${n} past ${opWord} call${n === 1 ? "" : "s"}`;
  const olderNote = stale ? `Based on older data (last call ${lastMonth}).` : null;
  const roundNote = (value: number) =>
    `Rounded to the nearest ${value >= 10000 ? "$100" : value >= 1000 ? "$50" : "$10"}.`;

  const typicalWhy: string[] = [];
  if (n <= 2) {
    typicalWhy.push(`Based on only ${callWord} at ${req.port} by ${scopeLabel} (last bill ${money(lastR)}). Treat this as a rough guide.`);
  } else if (mode === "gap") {
    typicalWhy.push(
      `No past calls at ${req.port} had a stay between ${entry.normalMaxDays} and ${LONG_STAY_DAYS} days, so this is halfway between the normal-stay and long-stay calls. Low confidence.`,
    );
  } else if (mode === "long") {
    typicalWhy.push(`Median (middle value) of the ${callWord} at ${req.port} with stays of ${LONG_STAY_DAYS} days or more, by ${scopeLabel}.`);
  } else {
    typicalWhy.push(`Median (middle value) of ${callWord} at ${req.port} by ${scopeLabel}; recent calls count more.`);
    if (extraSentence) typicalWhy.push(extraSentence);
  }
  if (olderNote) typicalWhy.push(olderNote);
  typicalWhy.push(roundNote(typical));

  const highWhy: string[] = [];
  if (mode === "gap") {
    highWhy.push(`Upper end of the long-stay calls at ${req.port}: 8 in 10 of them cost this or less (80th percentile, P80).`);
  } else if (mode === "long") {
    highWhy.push(`80th percentile (P80) of the ${callWord} with stays of ${LONG_STAY_DAYS} days or more: 8 in 10 of them cost this or less.`);
  } else {
    highWhy.push(`80th percentile (P80) of the same ${callWord}: 8 in 10 of them cost this or less. Use it for a cautious estimate.`);
    if (extraSentence) highWhy.push(extraSentence);
  }
  if (n <= 2) highWhy.push(`Only ${n} past call${n === 1 ? "" : "s"} to go on, so treat this as a rough guide.`);
  if (olderNote) highWhy.push(olderNote);
  highWhy.push(roundNote(high));

  const lastDays = entry.last.days !== null ? `${dayText(entry.last.days)} days` : "port days not recorded";
  const lastWhy: string[] = [
    `Final bill of the most recent ${opWord} call at ${req.port} by ${scopeLabel}: ${entry.last.vessel}, voyage ${entry.last.voyage}, ${dayLabel(entry.last.dateISO)}, ${lastDays}.`,
    "It is the actual amount of that one call and is not adjusted for the planned stay.",
  ];
  if (olderNote) lastWhy.push(olderNote);
  lastWhy.push(roundNote(entry.last.amount));

  // The 3 lines are always shown, in this order (the Last call line is kept even when it equals the Typical amount).
  const rows: SuggestionRow[] = [
    { key: "typical", name: "Port Expense - Typical (Median)", amount: typicalR, justification: typicalWhy },
    { key: "high", name: "Port Expense - High (P80)", amount: highR, justification: highWhy },
    { key: "last", name: "Port Expense - Last Call", amount: lastR, justification: lastWhy },
  ];

  return {
    title: `${req.port} - ${OPERATION_LABEL[req.op]}`,
    mode,
    confidence,
    rangeText: `Typical range ${money(lowR)} - ${money(highR)}`,
    basis,
    rows,
    warning,
    suggestedAmounts: { typical: typicalR, high: highR, last: lastR },
    calls: n,
    scopeLabel,
  };
}

// Point 47: the list being opened and a row being used are recorded. In this mockup the events are kept in memory
// (window.__portExpenseSuggestionLog) and printed to the console so the shape can be checked.
export interface SuggestionEvent {
  event: "list_opened" | "row_used";
  inquiry: string;
  port: string;
  operation: Operation;
  vesselType: string;
  plannedDays: number | null;
  option?: "Typical" | "High" | "Last call";
  suggestedAmount?: number;
  rateEntered?: number;
}

export function trackSuggestion(event: SuggestionEvent) {
  const w = window as unknown as { __portExpenseSuggestionLog?: SuggestionEvent[] };
  (w.__portExpenseSuggestionLog ||= []).push(event);
  console.debug("[port-expense-suggestion]", event);
}
