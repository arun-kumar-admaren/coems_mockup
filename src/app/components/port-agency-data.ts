import { useSyncExternalStore } from "react";

// Version 2.0 only: data + rules of the Port Agency module (Port Agency - Updates stories).
// All agency names are made up. The store is module-level, so the Port Agency listing, the agency overlay and
// the Port Agent dropdowns (Fixture, Voyage, Voyage Estimate) always show the same data.

export type AgentType = "Preferred Agent" | "Charterer's Agent";
export const AGENT_TYPES: AgentType[] = ["Preferred Agent", "Charterer's Agent"];

export interface CountryBlock {
  id: string;
  country: string;
  allPorts: boolean;
  ports: string[];
  preferredForCountry: boolean; // "Preferred agent for this country" (one agency per country)
  primary: boolean; // "Primary country" (one block per agency)
}

export interface Agency {
  id: string;
  name: string;
  agentType: AgentType;
  rating: number | null;
  blocks: CountryBlock[];
}

export interface PortRec {
  name: string;
  country: string;
  preferredAgentId: string | null; // "Preferred Port Agent" of Settings > Ports
}

export interface AgencyState {
  agencies: Agency[];
  ports: PortRec[];
}

// ─── Seed data ───────────────────────────────────────────────────────────────

let seq = 100;
export const newId = (p: string) => `${p}${++seq}`;

const blk = (
  country: string,
  ports: string[] | "all",
  o: { pref?: boolean; primary?: boolean } = {}
): CountryBlock => ({
  id: newId("b"),
  country,
  allPorts: ports === "all",
  ports: ports === "all" ? [] : ports,
  preferredForCountry: !!o.pref,
  primary: !!o.primary,
});

const SEED_PORTS: PortRec[] = [
  { name: "Durban", country: "South Africa", preferredAgentId: "a2" },
  { name: "Cape Town", country: "South Africa", preferredAgentId: null },
  { name: "Richards Bay", country: "South Africa", preferredAgentId: null },
  { name: "Luanda", country: "Angola", preferredAgentId: null },
  { name: "Lisboa", country: "Portugal", preferredAgentId: "a6" },
  { name: "Sines", country: "Portugal", preferredAgentId: null },
  { name: "Syros Island", country: "Greece", preferredAgentId: null },
  { name: "Piraeus", country: "Greece", preferredAgentId: null },
  { name: "Jeddah", country: "Saudi Arabia", preferredAgentId: null },
  { name: "Dammam", country: "Saudi Arabia", preferredAgentId: null },
  { name: "Mogadishu", country: "Somalia", preferredAgentId: null },
  { name: "Aalesund", country: "Norway", preferredAgentId: null },
  { name: "Hamburg", country: "Germany", preferredAgentId: "a12" },
  { name: "Cuxhaven", country: "Germany", preferredAgentId: null },
  { name: "Emden", country: "Germany", preferredAgentId: null },
  { name: "Rotterdam", country: "Netherlands", preferredAgentId: null },
  { name: "Singapore", country: "Singapore", preferredAgentId: null },
  { name: "Jakarta", country: "Indonesia", preferredAgentId: null },
  { name: "Houston", country: "USA", preferredAgentId: null },
  { name: "Monrovia", country: "Liberia", preferredAgentId: null },
  { name: "Tuticorin", country: "India", preferredAgentId: null },
  { name: "Cherbourg", country: "France", preferredAgentId: null },
  { name: "Gdynia", country: "Poland", preferredAgentId: null },
  { name: "Osaka", country: "Japan", preferredAgentId: null },
];

const P: AgentType = "Preferred Agent";
const C: AgentType = "Charterer's Agent";

const SEED_AGENCIES: Agency[] = [
  { id: "a1", name: "Atlantic Port Services", agentType: P, rating: 4.5, blocks: [blk("South Africa", "all", { pref: true, primary: true }), blk("Angola", ["Luanda"])] },
  { id: "a2", name: "Cape Maritime Agencies", agentType: P, rating: 4.0, blocks: [blk("South Africa", ["Durban", "Cape Town"], { primary: true })] },
  { id: "a3", name: "Southern Cross Shipping Agency", agentType: C, rating: null, blocks: [blk("South Africa", "all", { primary: true })] },
  { id: "a4", name: "Luanda Gateway Agency", agentType: P, rating: 3.5, blocks: [blk("Angola", "all", { pref: true, primary: true })] },
  { id: "a5", name: "Iberia Marine Agents", agentType: P, rating: 4.2, blocks: [blk("Portugal", "all", { pref: true, primary: true })] },
  { id: "a6", name: "Delta Port Services", agentType: P, rating: 3.8, blocks: [blk("Portugal", ["Lisboa"], { primary: true }), blk("Greece", "all")] },
  { id: "a7", name: "Aegean Ship Services", agentType: P, rating: 4.1, blocks: [blk("Greece", "all", { pref: true, primary: true })] },
  { id: "a8", name: "Red Sea Agency Co", agentType: P, rating: 4.3, blocks: [blk("Saudi Arabia", ["Jeddah"], { pref: true, primary: true })] },
  { id: "a9", name: "Gulf Shipping Agency", agentType: P, rating: 3.2, blocks: [blk("Saudi Arabia", ["Dammam", "Jeddah"], { primary: true })] },
  { id: "a10", name: "Horn Shipping Agents", agentType: P, rating: null, blocks: [blk("Somalia", "all", { pref: true, primary: true })] },
  { id: "a11", name: "Nordic Port Agency", agentType: P, rating: 4.7, blocks: [blk("Norway", "all", { pref: true, primary: true }), blk("Germany", ["Hamburg"])] },
  { id: "a12", name: "Elbe Ship Agency", agentType: P, rating: 4.4, blocks: [blk("Germany", "all", { pref: true, primary: true })] },
  { id: "a13", name: "Maas Harbour Agents", agentType: P, rating: 4.0, blocks: [blk("Netherlands", "all", { pref: true, primary: true })] },
  { id: "a14", name: "Lion City Maritime", agentType: P, rating: 4.6, blocks: [blk("Singapore", "all", { pref: true, primary: true }), blk("Indonesia", ["Jakarta"])] },
  { id: "a15", name: "Gulf Coast Marine Agency", agentType: P, rating: 3.9, blocks: [blk("USA", ["Houston"], { pref: true, primary: true })] },
  { id: "a16", name: "Monrovia Ship Agents", agentType: P, rating: null, blocks: [blk("Liberia", "all", { primary: true })] },
  { id: "a17", name: "North Sea Charter Agents", agentType: C, rating: 3.6, blocks: [blk("Norway", "all", { primary: true }), blk("Germany", "all"), blk("Netherlands", "all")] },
  { id: "a18", name: "Coromandel Port Services", agentType: P, rating: 4.1, blocks: [blk("India", "all", { pref: true, primary: true })] },
  { id: "a19", name: "Normandie Marine Agency", agentType: P, rating: 3.7, blocks: [blk("France", "all", { pref: true, primary: true })] },
  { id: "a20", name: "Baltic Ship Agency", agentType: P, rating: 4.0, blocks: [blk("Poland", "all", { pref: true, primary: true })] },
  { id: "a21", name: "Pacific Rim Agents", agentType: P, rating: 4.8, blocks: [blk("Japan", "all", { pref: true, primary: true })] },
  { id: "a22", name: "Emden Harbour Services", agentType: P, rating: 3.4, blocks: [blk("Germany", ["Emden", "Cuxhaven"], { primary: true })] },
];

// ─── Store ───────────────────────────────────────────────────────────────────

let state: AgencyState = { agencies: SEED_AGENCIES, ports: SEED_PORTS };
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const emit = () => {
  state = { ...state };
  listeners.forEach((l) => l());
};

export const useAgencyStore = (): AgencyState => useSyncExternalStore(subscribe, () => state);

export const cloneAgency = (a: Agency): Agency => ({ ...a, blocks: a.blocks.map((b) => ({ ...b, ports: [...b.ports] })) });

// One primary country per agency: the first block when none is marked, the first marked one otherwise.
export function normalizeBlocks(blocks: CountryBlock[]): CountryBlock[] {
  const firstPrimary = blocks.findIndex((b) => b.primary);
  const keep = firstPrimary >= 0 ? firstPrimary : 0;
  return blocks.map((b, i) => ({ ...b, primary: i === keep }));
}

// Saves an agency. A country has at most one preferred agent: the setting is removed from any other agency.
export function upsertAgency(agency: Agency) {
  const next: Agency = { ...agency, blocks: normalizeBlocks(agency.blocks) };
  const preferredCountries = new Set(next.blocks.filter((b) => b.preferredForCountry).map((b) => b.country));
  const others = state.agencies
    .filter((a) => a.id !== next.id)
    .map((a) =>
      a.blocks.some((b) => b.preferredForCountry && preferredCountries.has(b.country))
        ? { ...a, blocks: a.blocks.map((b) => (preferredCountries.has(b.country) ? { ...b, preferredForCountry: false } : b)) }
        : a
    );
  const exists = state.agencies.some((a) => a.id === next.id);
  const agencies = exists
    ? state.agencies.map((a) => (a.id === next.id ? next : others.find((o) => o.id === a.id)!))
    : [...others, next];
  state = { ...state, agencies };
  emit();
}

export function deleteAgency(id: string) {
  state = {
    agencies: state.agencies.filter((a) => a.id !== id),
    ports: state.ports.map((p) => (p.preferredAgentId === id ? { ...p, preferredAgentId: null } : p)),
  };
  emit();
}

// ─── Rules ───────────────────────────────────────────────────────────────────

export const byName = (a: Agency, b: Agency) => a.name.localeCompare(b.name);

export const allCountries = (s: AgencyState) => Array.from(new Set(s.ports.map((p) => p.country))).sort();
export const portsOfCountry = (s: AgencyState, country: string) => s.ports.filter((p) => p.country === country).map((p) => p.name);

export const blockPorts = (s: AgencyState, b: CountryBlock) => (b.allPorts ? portsOfCountry(s, b.country) : b.ports);
export const agencyPorts = (s: AgencyState, a: Agency) => a.blocks.flatMap((b) => blockPorts(s, b));
export const agencyCountries = (a: Agency) => a.blocks.map((b) => b.country);
export const primaryCountry = (a: Agency) => a.blocks.find((b) => b.primary)?.country ?? "";

export const servesPort = (a: Agency, port: PortRec) =>
  a.blocks.some((b) => b.country === port.country && (b.allPorts || b.ports.includes(port.name)));
export const servesCountry = (a: Agency, country: string) => a.blocks.some((b) => b.country === country);

export const countryPreferredAgency = (s: AgencyState, country: string, exceptId?: string) =>
  s.agencies.find((a) => a.id !== exceptId && a.blocks.some((b) => b.country === country && b.preferredForCountry));

// The agents that are preferred for one port, in order: the Port's own Preferred Port Agent first, then the
// country's preferred agent when it has the Port among its Serviceable Ports. The same agency is listed once.
export function preferredIdsForPort(s: AgencyState, portName: string): string[] {
  const port = s.ports.find((p) => p.name === portName);
  if (!port) return [];
  const ids: string[] = [];
  if (port.preferredAgentId && s.agencies.some((a) => a.id === port.preferredAgentId)) ids.push(port.preferredAgentId);
  const c = countryPreferredAgency(s, port.country);
  if (c && servesPort(c, port) && !ids.includes(c.id)) ids.push(c.id);
  return ids;
}

export type PortAgentVariant = "fixture" | "voyage" | "estimate";
export interface AgentGroup {
  heading: string | null;
  items: Agency[];
}

// Groups of the Port Agent / Port Agency dropdown of one port.
//   fixture:  Preferred, Related
//   voyage:   Preferred, Agencies in the port, Agencies in the country
//   estimate: Preferred, then one list without headings (agencies in the port, then in the country)
export function portAgentGroups(s: AgencyState, portName: string, variant: PortAgentVariant): AgentGroup[] {
  const port = s.ports.find((p) => p.name === portName);
  if (!port) return [];
  const prefIds = preferredIdsForPort(s, portName);
  const preferred = prefIds.map((id) => s.agencies.find((a) => a.id === id)!).filter(Boolean);
  const rest = s.agencies.filter((a) => !prefIds.includes(a.id));
  const inPort = rest.filter((a) => servesPort(a, port)).sort(byName);
  const inCountry = rest.filter((a) => !servesPort(a, port) && servesCountry(a, port.country)).sort(byName);
  const groups: AgentGroup[] = [];
  if (preferred.length) groups.push({ heading: "Preferred", items: preferred });
  if (variant === "fixture") groups.push({ heading: "Related", items: inPort });
  else if (variant === "voyage") groups.push({ heading: "Agencies in the port", items: inPort }, { heading: "Agencies in the country", items: inCountry });
  else groups.push({ heading: null, items: [...inPort, ...inCountry] });
  return groups.filter((g) => g.items.length > 0);
}
