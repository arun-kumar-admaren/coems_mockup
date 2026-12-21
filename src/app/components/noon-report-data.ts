// Noon Reports (Voyage header, v2.0): sample data, the voyage-window rule and the one-line Summary.
// Mockup only — the real reports come from the Coach and Navis feeds (UN/LOCODE -> COEMS port name lookup, etc.).

export type NoonSource = "Coach" | "Navis";

export interface NoonReport {
  id: string;
  source: NoonSource;
  /** ship local time, "YYYY-MM-DDTHH:mm" (always 12:00) */
  at: string;
  /** ship time zone, hours from UTC */
  utcOffset: number;
  /** headline state: only "At sea" or "In port" (anchorage, drifting, drydock … are In port + Activity) */
  atSea: boolean;
  /** Coach activity / Navis state, shown in the detail pop-up only */
  activity: string | null;
  lat: number | null;
  lon: number | null;
  /** next port when at sea, current port when in port */
  portName: string;
  portCode: string;
  periodH: number;
  distSailed: number | null;
  avgSpeed: number | null;
  instrSpeed: number | null;
  distToGo: number | null;
  draftFwd: number | null;
  draftAft: number | null;
  cargo: number | null;
  fuelConsumed: number;
  fuelRob: number;
  wind: number | null;
  wave: number | null;
}

interface Pt { name: string; code: string; lat: number; lon: number }
const PORTS: Record<string, Pt> = {
  Mogadishu: { name: "Mogadishu", code: "SOMGQ", lat: 2.04, lon: 45.34 },
  Durban: { name: "Durban", code: "ZADUR", lat: -29.87, lon: 31.03 },
  Luanda: { name: "Luanda", code: "AOLAD", lat: -8.8, lon: 13.24 },
  Singapore: { name: "Singapore", code: "SGSIN", lat: 1.27, lon: 103.83 },
  Rotterdam: { name: "Rotterdam", code: "NLRTM", lat: 51.95, lon: 4.14 },
  Eemshaven: { name: "Eemshaven", code: "NLEEM", lat: 53.45, lon: 6.83 },
  Dafeng: { name: "Dafeng", code: "CNDFG", lat: 33.2, lon: 120.8 },
  Aalborg: { name: "Aalborg", code: "DKAAL", lat: 57.05, lon: 9.92 },
  Lisboa: { name: "Lisboa", code: "PTLIS", lat: 38.7, lon: -9.14 },
  Shanghai: { name: "Shanghai", code: "CNSHA", lat: 31.23, lon: 121.47 },
};
const PAIRS: [string, string][] = [
  ["Dafeng", "Aalborg"],
  ["Singapore", "Rotterdam"],
  ["Shanghai", "Eemshaven"],
  ["Lisboa", "Durban"],
];
const PAIR_BY_VOYAGE: Record<string, [string, string]> = { "HLG 2605": ["Mogadishu", "Durban"] };
const SOURCE_BY_VESSEL: Record<string, NoonSource> = { HELGE: "Coach", "HLS DIAMOND": "Navis" };

const pad = (n: number) => String(n).padStart(2, "0");
const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};
const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const r1 = (n: number) => Math.round(n * 10) / 10;

/** "13-12-26" or "13/12/2026" -> "2026-12-13" */
export function parseVoyageDate(s: string): string | null {
  const a = s.match(/^(\d{2})-(\d{2})-(\d{2})$/);
  if (a) return `20${a[3]}-${a[2]}-${a[1]}`;
  const b = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (b) return `${b[3]}-${b[2]}-${b[1]}`;
  return null;
}

const dayIso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const nowLocalIso = () => {
  const d = new Date();
  return `${dayIso(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

/** All the noon reports the (sample) feeds hold for this vessel around the voyage, including a few after the last port was left. */
function generateAll(voyageNumber: string, vessel: string, startDay: string, endDay: string): NoonReport[] {
  const rand = rng(hash(voyageNumber));
  const source: NoonSource = SOURCE_BY_VESSEL[vessel] ?? (hash(vessel) % 2 ? "Coach" : "Navis");
  const utcOffset = [8, 2, 0, -5, 1][hash(vessel) % 5];
  const [fromName, toName] = PAIR_BY_VOYAGE[voyageNumber] ?? PAIRS[hash(voyageNumber) % PAIRS.length];
  const A = PORTS[fromName];
  const B = PORTS[toName];

  const start = new Date(`${startDay}T12:00:00`);
  const end = new Date(`${endDay}T12:00:00`);
  const totalDays = Math.max(0, Math.round((end.getTime() - start.getTime()) / 86400000));
  const portDays = Math.min(2, Math.floor(totalDays / 2));
  const seaEnd = totalDays - portDays; // days >= seaEnd (up to the last port's ATS) are in the last port
  const AFTER = 3; // days after the last port's ATS: they belong to the next voyage and must not be listed

  const reports: NoonReport[] = [];
  let rob = 880;
  for (let i = 0; i <= totalDays + AFTER; i++) {
    const day = new Date(start.getTime() + i * 86400000);
    const after = i > totalDays;
    const atPortA = !after && i < portDays;
    const atPortB = !after && i >= seaEnd;
    const atSea = !atPortA && !atPortB;
    const speed = r1(12.5 + rand() * 3.5);
    const fuel = r1(atSea ? 17.5 + rand() * 5 : 2.4 + rand() * 1.6);
    rob = r1(Math.max(120, rob - fuel));

    let lat: number | null;
    let lon: number | null;
    let portName: string;
    let portCode: string;
    let activity: string | null;
    let cargo = 3456;
    if (atPortA) {
      lat = A.lat; lon = A.lon; portName = A.name; portCode = A.code;
      activity = i === 0 && rand() < 0.35 ? "Anchored - Outside Port Limits" : "Loading";
      cargo = Math.round((3456 * (i + 1)) / (portDays + 1));
    } else if (atPortB) {
      lat = B.lat; lon = B.lon; portName = B.name; portCode = B.code;
      const k = i - seaEnd;
      activity = k === 0 && rand() < 0.4 ? "Anchored - Outside Port Limits" : "Discharging";
      cargo = Math.round(3456 * (1 - (k + 1) / (portDays + 1)));
    } else {
      const frac = Math.min(1, (i - portDays + 0.5) / Math.max(1, seaEnd - portDays));
      lat = A.lat + (B.lat - A.lat) * frac;
      lon = A.lon + (B.lon - A.lon) * frac;
      portName = after ? "Singapore" : B.name;
      portCode = after ? "SGSIN" : B.code;
      activity = null;
    }
    if (after) { portName = "Singapore"; portCode = "SGSIN"; }

    const laden = cargo > 0;
    const anchored = activity?.startsWith("Anchored") ?? false;
    const base: NoonReport = {
      id: `${voyageNumber}-${dayIso(day)}`,
      source,
      at: `${dayIso(day)}T12:00`,
      utcOffset,
      atSea,
      activity: null,
      lat, lon, portName, portCode,
      periodH: 24,
      distSailed: atSea ? Math.round(speed * 24 * (0.97 + rand() * 0.06)) : null,
      avgSpeed: atSea ? speed : null,
      instrSpeed: atSea ? 15 : null,
      distToGo: atSea ? Math.round(Math.max(20, (seaEnd - i) * 330 + rand() * 20)) : null,
      draftFwd: laden ? r1(7 + rand() * 0.3) : r1(5.3 + rand() * 0.2),
      draftAft: laden ? r1(7.4 + rand() * 0.3) : r1(5.6 + rand() * 0.2),
      cargo,
      fuelConsumed: fuel,
      fuelRob: rob,
      wind: Math.round(2 + rand() * 4),
      wave: r1(0.4 + rand() * 1.8),
    };
    if (source === "Coach") {
      if (atSea) {
        base.activity = null; // Coach sends no activity on Position rows
        if (rand() < 0.14) base.instrSpeed = null; // Coach has an instructed speed on ~86% of at-sea rows
      } else {
        base.activity = activity;
        // Coach Port rows: mostly no position, no speed, draft or weather
        base.lat = null; base.lon = null;
        base.avgSpeed = null; base.draftFwd = null; base.draftAft = null;
        base.wind = null; base.wave = null;
      }
    } else {
      base.activity = atSea ? "At sea" : anchored ? "At anchor" : "In port";
    }
    reports.push(base);
  }
  return reports;
}

export interface VoyageNoonReports {
  reports: NoonReport[]; // newest first
  startIso: string;
  /** ATS of the voyage's last port; null while the vessel has not left it yet (voyage running) */
  atsIso: string | null;
}

/** The noon reports listed under a voyage: date-time from the voyage start to the ATS of its last port (or now while it is running). */
export function noonReportsForVoyage(voyageNumber: string, vessel: string, startDate: string, endDate: string): VoyageNoonReports {
  const startDay = parseVoyageDate(startDate);
  const endDay = parseVoyageDate(endDate);
  if (!startDay || !endDay) return { reports: [], startIso: "", atsIso: null };
  const startIso = `${startDay}T06:00`;
  const now = nowLocalIso();
  const ats = `${endDay}T14:00`;
  const atsIso = ats <= now ? ats : null;
  const limit = atsIso ?? now;
  const reports = generateAll(voyageNumber, vessel, startDay, endDay)
    .filter((r) => r.at >= startIso && r.at <= limit)
    .sort((a, b) => (a.at < b.at ? 1 : -1));
  return { reports, startIso, atsIso };
}

// ─── Formatting ───────────────────────────────────────────────────────────────

const n = (x: number, dec = 0) => x.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec });
const dm = (v: number, pos: string, neg: string, deg: number) => {
  const abs = Math.abs(v);
  const d = Math.floor(abs);
  const m = (abs - d) * 60;
  return `${String(d).padStart(deg, "0")}°${m.toFixed(1).padStart(4, "0")}′ ${v >= 0 ? pos : neg}`;
};

export const fmtReportDate = (at: string) => `${at.slice(8, 10)}/${at.slice(5, 7)}/${at.slice(0, 4)} ${at.slice(11, 16)}`;
export const fmtUtc = (offset: number) => `UTC${offset >= 0 ? "+" : "-"}${Math.abs(offset)}`;
export const fmtPositionDM = (r: NoonReport) => (r.lat == null || r.lon == null ? null : `${dm(r.lat, "N", "S", 2)}  ${dm(r.lon, "E", "W", 3)}`);
const fmtPositionShort = (r: NoonReport) =>
  r.lat == null || r.lon == null ? null : `${Math.abs(r.lat).toFixed(2)}°${r.lat >= 0 ? "N" : "S"} ${Math.abs(r.lon).toFixed(2)}°${r.lon >= 0 ? "E" : "W"}`;

/**
 * The one-line Summary (all 15 columns besides Date and Source). Pieces the feed does not send are left out;
 * in port the distance, speed, ordered speed and distance to go are dropped.
 */
export function noonSummary(r: NoonReport): string {
  const parts: (string | null)[] = [
    r.atSea ? `At sea → ${r.portName}` : `In port: ${r.portName}`,
    fmtPositionShort(r),
    `${n(r.periodH)} h`,
  ];
  if (r.atSea) {
    let sp: string | null = null;
    if (r.distSailed != null && r.avgSpeed != null) sp = `${n(r.distSailed)} nm at ${n(r.avgSpeed, 1)} kn`;
    else if (r.distSailed != null) sp = `${n(r.distSailed)} nm`;
    else if (r.avgSpeed != null) sp = `${n(r.avgSpeed, 1)} kn`;
    if (sp && r.instrSpeed != null) sp += ` (ordered ${n(r.instrSpeed, 1)} kn)`;
    parts.push(sp, r.distToGo != null ? `${n(r.distToGo)} nm to go` : null);
  }
  parts.push(
    r.draftFwd != null && r.draftAft != null ? `Draft ${n(r.draftFwd, 2)}/${n(r.draftAft, 2)} m` : null,
    r.cargo != null ? `Cargo ${n(r.cargo)} MT` : null,
    `Fuel ${n(r.fuelConsumed, 1)} MT`,
    `ROB ${n(r.fuelRob, 1)} MT`,
    r.wind != null ? `Wind ${r.wind} Bft` : null,
    r.wave != null ? `Waves ${n(r.wave, 1)} m` : null
  );
  return parts.filter(Boolean).join(" · ");
}

export const fmtNum = (x: number | null, dec = 0, unit = "") => (x == null ? null : `${n(x, dec)}${unit ? ` ${unit}` : ""}`);
