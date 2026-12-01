// v2.0 only: sample data for DA Desk inside the Voyage Estimate (Port tab).
// All names, agencies and amounts are made up for the mockup.

export type DaStatus = "Not started" | "Agent appointed" | "PDA requested" | "PDA received" | "PDA approved";

/** appoint = "Appointment with PDA Request" (one agent); pda = "PDA Request" (up to 3 agents) */
export type DaMode = "appoint" | "pda";

export interface DaPortCall {
  id: string;
  port: string;
  operation: string;
  eta: string;
  created: boolean;
  status: DaStatus;
  mode?: DaMode;
  agentIds: string[];
  requestedOn?: string;
  receivedOn?: string;
  approvedAgentId?: string;
  approvedOn?: string;
}

export const DA_LEGAL_ENTITY = "Northwind Shipping GmbH & Co. KG";
export const DA_OPERATOR = "Alex Morgan";

export const DA_AGENTS: { id: string; name: string }[] = [
  { id: "alpha", name: "Agency Alpha" },
  { id: "bravo", name: "Agency Bravo" },
  { id: "charlie", name: "Agency Charlie" },
  { id: "delta", name: "Agency Delta" },
  { id: "echo", name: "Agency Echo" },
];

export const agentName = (id?: string) => DA_AGENTS.find((a) => a.id === id)?.name ?? "";

/** [account head, [particular, amount][]] */
type PdaGroup = [string, [string, number][]];

export const PDA_QUOTES: Record<string, PdaGroup[]> = {
  alpha: [
    ["Agency remuneration", [["Agency fee", 2400]]],
    ["Port cost", [["Port dues", 2686.68], ["Pilotage", 10572], ["Line handling – inward", 660], ["Line handling – outward", 660], ["Ship reporting service", 115], ["ISPS – Inspection", 2342.06], ["Garbage removal – compulsory", 1133.85]]],
    ["Cargo cost", [["Cargo dues", 3250], ["Stevedoring supervision", 1800]]],
    ["Owner cost", [["Fresh water supply", 640], ["Cash to Master", 1500]]],
  ],
  bravo: [
    ["Agency remuneration", [["Agency fee", 2100]]],
    ["Port cost", [["Port dues", 2598.2], ["Pilotage", 10240], ["Line handling – inward", 640], ["Line handling – outward", 640], ["Ship reporting service", 115], ["ISPS – Inspection", 2342.06], ["Garbage removal – compulsory", 1245.14]]],
    ["Cargo cost", [["Cargo dues", 3200], ["Stevedoring supervision", 1780]]],
    ["Owner cost", [["Fresh water supply", 612], ["Cash to Master", 1400]]],
  ],
  charlie: [
    ["Agency remuneration", [["Agency fee", 2750]]],
    ["Port cost", [["Port dues", 2750], ["Pilotage", 10890], ["Line handling – inward", 690], ["Line handling – outward", 690], ["Ship reporting service", 120], ["ISPS – Inspection", 2450], ["Garbage removal – compulsory", 1314.75]]],
    ["Cargo cost", [["Cargo dues", 3400], ["Stevedoring supervision", 1930]]],
    ["Owner cost", [["Fresh water supply", 700], ["Cash to Master", 1500]]],
  ],
  delta: [
    ["Agency remuneration", [["Agency fee", 2300]]],
    ["Port cost", [["Port dues", 2640], ["Pilotage", 10480], ["Line handling – inward", 650], ["Line handling – outward", 650], ["Ship reporting service", 115], ["ISPS – Inspection", 2380], ["Garbage removal – compulsory", 1190]]],
    ["Cargo cost", [["Cargo dues", 3300], ["Stevedoring supervision", 1820]]],
    ["Owner cost", [["Fresh water supply", 630], ["Cash to Master", 1450]]],
  ],
  echo: [
    ["Agency remuneration", [["Agency fee", 2250]]],
    ["Port cost", [["Port dues", 2620], ["Pilotage", 10390], ["Line handling – inward", 645], ["Line handling – outward", 645], ["Ship reporting service", 115], ["ISPS – Inspection", 2360], ["Garbage removal – compulsory", 1210]]],
    ["Cargo cost", [["Cargo dues", 3280], ["Stevedoring supervision", 1800]]],
    ["Owner cost", [["Fresh water supply", 625], ["Cash to Master", 1500]]],
  ],
};

export const groupTotal = (g: PdaGroup) => g[1].reduce((s, [, v]) => s + v, 0);
export const pdaTotal = (agentId: string) => (PDA_QUOTES[agentId] ?? []).reduce((s, g) => s + groupTotal(g), 0);
export const fmtUsd = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const todayLabel = () =>
  new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

/** Port calls of the sample estimate (same route as the Voyage Estimate mockup). */
export const INITIAL_DA_CALLS: DaPortCall[] = [
  { id: "lisboa-load", port: "Lisboa", operation: "Cargo loading", eta: "23 May 2027", created: true, status: "Not started", agentIds: [] },
  { id: "syros-load", port: "Syros Island", operation: "Cargo loading", eta: "05 Jun 2027", created: true, status: "PDA requested", mode: "pda", agentIds: ["alpha", "bravo"], requestedOn: "10 May 2027" },
  { id: "suez", port: "Suez Canal", operation: "Canal transit", eta: "14 Jun 2027", created: true, status: "Agent appointed", mode: "appoint", agentIds: ["delta"], requestedOn: "10 May 2027" },
  { id: "jeddah-disch", port: "Jeddah", operation: "Cargo discharging", eta: "17 Jun 2027", created: true, status: "PDA received", mode: "pda", agentIds: ["alpha", "bravo", "charlie"], requestedOn: "08 May 2027", receivedOn: "12 May 2027" },
  { id: "jeddah-bunk", port: "Jeddah", operation: "Bunkering", eta: "17 Jun 2027", created: false, status: "Not started", agentIds: [] },
  { id: "mogadishu-disch", port: "Mogadishu", operation: "Cargo discharging", eta: "30 Jun 2027", created: false, status: "Not started", agentIds: [] },
  { id: "durban-load", port: "Durban", operation: "Cargo loading", eta: "12 Jul 2027", created: true, status: "PDA approved", mode: "pda", agentIds: ["alpha", "bravo"], requestedOn: "05 May 2027", receivedOn: "07 May 2027", approvedAgentId: "bravo", approvedOn: "09 May 2027" },
  { id: "capetown-disch", port: "Cape Town", operation: "Cargo discharging", eta: "02 Aug 2027", created: false, status: "Not started", agentIds: [] },
];

export const STATUS_CHIP: Record<DaStatus, string> = {
  "Not started": "bg-gray-100 text-gray-700",
  "Agent appointed": "bg-violet-100 text-violet-800",
  "PDA requested": "bg-amber-100 text-amber-800",
  "PDA received": "bg-blue-100 text-blue-800",
  "PDA approved": "bg-emerald-100 text-emerald-800",
};

export const DA_STATUSES: DaStatus[] = ["Not started", "Agent appointed", "PDA requested", "PDA received", "PDA approved"];
