import { useState, useMemo, useEffect } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import {
  Search, SlidersHorizontal, Menu, Bell, Plus, MoreVertical,
  Shield, Check, X, History as HistoryIcon, Copy,
} from "lucide-react";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "./ui/dialog";
import {
  CURRENT_USER, INSURERS_V2, DOCUMENT_OWNERS, coversFor, FIXTURE_SCOPE_OPTIONS, isScope,
  relatedToOf, hasVoyage, effDates, vesselOf, fmtDate, coverV2, COVER_HMIV,
  ReadOnlyDate, ReadOnlyText, DateText, SearchableSelect, MultiVesselSelect, NotesTab, HistoryDialog,
  type InsNote, type InsHistory,
} from "./insurance-v2";
import {
  FinancialsV2, LEGACY_COVERS, VESSEL_GT, finHasValues, prefillFor, setUsedLocations, type Fin,
} from "./insurance-financials-v2";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "./ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import { Checkbox } from "./ui/checkbox";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "./ui/popover";
import { cn } from "./ui/utils";
import { LegalReviewEmbedded } from "./legal-review-embedded";
import { useVersion } from "../version-context";
import { TYPE_OF_COVER_V2, formatInsuranceNo, TYPE_OF_COVER_TO_FINANCIALS_GROUP } from "./insurance-constants";

// ─── Constants ────────────────────────────────────────────────────────────────

const INSURANCE_STATUSES_V1 = ["Active", "Expired", "Cancelled", "Closed"];
// Version 2.0 — "Closed" removed, "Foreseen" added as a new pre-Active status (confirmed 2026-07-28)
const INSURANCE_STATUSES_V2 = ["Foreseen", "Active", "Expired", "Cancelled"];
const INSURANCE_CATEGORIES = ["Fixture", "Vessel", "Crew"];


const TYPE_OF_COVER_BY_CATEGORY: Record<string, string[]> = {
  Fixture: [
    "Charterers' P&I",
    "FD&D / Defence",
    "Cargo Liability",
    "Additional Contractual Insurance",
    "Bunkers Cover",
    "Container / Equipment Cover",
  ],
  Vessel: [
    "Hull & Machinery",
    "Owners' P&I",
    "War Risks",
    "Loss of Hire",
    "Pollution Liability",
    "Wreck Removal",
    "Marine Liability / Property Damage",
  ],
  Crew: [
    "Crew Liability",
    "Medical Expenses",
    "Repatriation",
    "Death & Disability",
    "Crew Wages",
    "Personal Effects",
  ],
};

const CLAUSE_TYPES = [
  "Institute Cargo Clauses A",
  "Institute Cargo Clauses B",
  "Institute Cargo Clauses C",
  "Institute Time Clauses Hull",
  "Institute Voyage Clauses Hull",
  "Institute War Clauses (Ship)",
  "P&I Rules",
  "Bespoke / Other",
];

const USERS = [
  "Nikhil Mathew", "John Doe", "Tester Adminren",
  "Aiswaryaa Adminren", "Jacson Tom", "Safna Basheer",
];

const BROKERS = [
  "Maritime Insurance Brokers", "Global Marine Insurance",
  "Seaborne Insurance Group", "International Marine Brokers",
];

const INSURERS_CLUBS = [
  "Gard P&I", "NorthStandard", "UK P&I Club", "UK Defence Club",
  "Skuld", "West of England", "American Club", "Britannia",
  "Swedish Club", "London P&I Club",
];

const VESSELS = [
  "MV OCEAN STAR", "MV PACIFIC VOYAGER", "MV ATLANTIC PRIDE", "MV NORTHERN LIGHT",
];

const FIXTURES = [
  "AEW-F-2026-407", "AEW-F-2026-405", "AEW-F-2026-401", "AEW-F-2026-398",
];

const STATUS_STYLES: Record<string, string> = {
  Foreseen:  "bg-cyan-100 text-cyan-700",
  Active:    "bg-green-100 text-green-800",
  Expired:   "bg-gray-100 text-gray-700",
  Cancelled:        "bg-red-100 text-red-700",
  Closed:           "bg-slate-100 text-slate-600",
};

const CATEGORY_STYLES: Record<string, string> = {
  Fixture: "bg-violet-100 text-violet-700",
  Vessel:  "bg-sky-100 text-sky-700",
  Crew:    "bg-orange-100 text-orange-700",
};

// ─── Types ────────────────────────────────────────────────────────────────────

interface InsuranceRecord {
  id: string;
  policyNo: string;
  createdAt: string;
  // Basic Info
  additionalInsuranceRequired: boolean;
  insuranceStatus: string;
  insuranceOwner: string;
  assignedTo: string;
  nextActionDate: string;
  nextActionNote: string;
  // Cover Details
  insuranceCategory: string;
  fixture: string;
  vessel: string;
  crew: string;
  typeOfCover: string;
  insuranceTypeClauseType: string;
  policyNumber: string;
  policyCoverReference: string;
  intendedVessel: string; // Version 2.0 — standalone, no relation to insuranceCategory/fixture/vessel
  biannualDeclarationToBroker: boolean; // Version 2.0
  // Financials — Coverage Values
  currency: string;
  sumInsured: number;
  totalSumInsured: number;
  deductible: number;
  dailyIndemnity: number;
  basisTerms: string;
  // Financials — Premium Details
  premiumRate: number;
  annualPremium: number;
  taxRate: number;
  taxAmount: number;
  totalPremiumInclTax: number;
  // Version 2.0 — per-cover-type field groups (COEMS-21212), all optional, all always present
  hmDisbursements?: number;
  hmFreightTotalLoss?: number;
  hmEquipment?: number;
  hmFreightAllRisks?: number;
  hmIvTotal?: number;
  hmAmd?: number;
  hmLeadingHmUnderwriter?: string;
  hmLeadingIvUnderwriter?: string;
  hmRate?: number;
  hmIvRate?: number;
  hmPremium?: number;
  hmUpfrontPerformanceBonus?: number;
  hmPremiumNetOfUpb?: number;
  hmIvPremium?: number;
  hmTax?: number;
  hmIvTax?: number;
  hmTotalNetPremium?: number;
  hmTotalGrossPremiumInclTax?: number;
  lohSumInsuredNew?: number;
  lohLeadingUnderwriter?: string;
  lohRateNew?: number;
  lohPremiumNew?: number;
  lohTax?: number;
  lohTotalGrossPremiumInclTax?: number;
  warHm?: number;
  warIv?: number;
  warTsi?: number;
  warLeadingUnderwriter?: string;
  warRate?: number;
  warLohDaily?: number;
  warLohBasis?: number;
  warLohTsi?: number;
  piClub?: string;
  piGrossPremiumInclRi?: number;
  piRatePerGtInclRi?: number;
  piRiAlone?: number;
  piOgdPb?: number;
  piNetPremium?: number;
  piTax?: number;
  piTotalPremiumInclTax?: number;
  fdd?: number;
  fddPremium?: number;
  fddTax?: number;
  fddTotalGrossPremiumInclTax?: number;
  clPi?: number;
  clPiPremium?: number;
  clFdd?: number;
  clFddPremium?: number;
  sdInsurer?: string;
  sdDailyEnteredSum?: number;
  sdRate?: number;
  sdPremium?: number;
  sdUpfrontNcb?: number;
  sdPremiumNetOfNcb?: number;
  sdTax?: number;
  sdPremiumInclTax?: number;
  costExtendedCoversExclTax?: number;
  costExtendedCoversInclTax?: number;
  // Parties
  broker: string;
  brokerReferenceNumber: string;
  brokerContact: string;
  insurerClub: string;
  leadingUnderwriter: string;
  insurerContact: string;
  // Workflow & Dates
  dateOfNotificationToBroker: string;
  policyStartDate: string;
  policyEndDate: string;
  renewalTerms: string;
  // Workflow approval
  reviewedBy: string;
  reviewedDate: string;
  approvedBy: string;
  approvedDate: string;
  signedOffBy: string;
  signedOffDate: string;
  // Linkage
  sourceModule: string;
  inquiryReference: string;
  fixtureReference: string;
  claimReference: string;
  vesselLookup: string;
  voyageFixtureContext: string;
  linkedClaimExists: boolean;
  linkedClaimNumbers: string[];
  // Version 2.0 (COEMS-26472 / 26473 / 26475 / 26471)
  seq?: number;                 // ID column of the listing
  v2Only?: boolean;             // demo records that only exist in v2.0
  documentOwner?: string;       // "Legal Entity" renamed Document Owner
  plannedStartDate?: string;    // Fixture insurances only
  plannedEndDate?: string;
  notes?: InsNote[];
  history?: InsHistory[];
  fin?: Fin;                    // COEMS-26474: the values of the Financials tab (per Type of Cover)
  payment?: string;             // Yearly / Quarterly / Bi-annual / On demand
}

// ─── Empty form ───────────────────────────────────────────────────────────────

const EMPTY_FORM: Omit<InsuranceRecord, "id" | "createdAt"> = {
  policyNo: "",
  additionalInsuranceRequired: false,
  insuranceStatus: "none",
  insuranceOwner: "none",
  assignedTo: "none",
  nextActionDate: "",
  nextActionNote: "",
  insuranceCategory: "none",
  fixture: "none",
  vessel: "none",
  crew: "",
  typeOfCover: "none",
  insuranceTypeClauseType: "none",
  policyNumber: "",
  policyCoverReference: "",
  intendedVessel: "none",
  biannualDeclarationToBroker: false,
  currency: "USD",
  sumInsured: 0,
  totalSumInsured: 0,
  deductible: 0,
  dailyIndemnity: 0,
  basisTerms: "",
  premiumRate: 0,
  annualPremium: 0,
  taxRate: 0,
  taxAmount: 0,
  totalPremiumInclTax: 0,
  hmDisbursements: 0, hmFreightTotalLoss: 0, hmEquipment: 0, hmFreightAllRisks: 0, hmIvTotal: 0,
  hmAmd: 0, hmLeadingHmUnderwriter: "", hmLeadingIvUnderwriter: "",
  hmRate: 0, hmIvRate: 0, hmPremium: 0, hmUpfrontPerformanceBonus: 0, hmPremiumNetOfUpb: 0, hmIvPremium: 0,
  hmTax: 0, hmIvTax: 0, hmTotalNetPremium: 0, hmTotalGrossPremiumInclTax: 0,
  lohSumInsuredNew: 0, lohLeadingUnderwriter: "", lohRateNew: 0, lohPremiumNew: 0, lohTax: 0, lohTotalGrossPremiumInclTax: 0,
  warHm: 0, warIv: 0, warTsi: 0, warLeadingUnderwriter: "", warRate: 0, warLohDaily: 0, warLohBasis: 0, warLohTsi: 0,
  piClub: "", piGrossPremiumInclRi: 0, piRatePerGtInclRi: 0, piRiAlone: 0, piOgdPb: 0, piNetPremium: 0, piTax: 0, piTotalPremiumInclTax: 0,
  fdd: 0, fddPremium: 0, fddTax: 0, fddTotalGrossPremiumInclTax: 0, clPi: 0, clPiPremium: 0, clFdd: 0, clFddPremium: 0,
  sdInsurer: "", sdDailyEnteredSum: 0, sdRate: 0, sdPremium: 0, sdUpfrontNcb: 0, sdPremiumNetOfNcb: 0, sdTax: 0, sdPremiumInclTax: 0,
  costExtendedCoversExclTax: 0, costExtendedCoversInclTax: 0,
  broker: "none",
  brokerReferenceNumber: "",
  brokerContact: "",
  insurerClub: "none",
  leadingUnderwriter: "",
  insurerContact: "",
  dateOfNotificationToBroker: "",
  policyStartDate: "",
  policyEndDate: "",
  renewalTerms: "",
  reviewedBy: "none",
  reviewedDate: "",
  approvedBy: "none",
  approvedDate: "",
  signedOffBy: "none",
  signedOffDate: "",
  sourceModule: "none",
  inquiryReference: "",
  fixtureReference: "",
  claimReference: "",
  vesselLookup: "",
  voyageFixtureContext: "",
  linkedClaimExists: false,
  linkedClaimNumbers: [],
  documentOwner: "UHL HQ Chartering",
  plannedStartDate: "",
  plannedEndDate: "",
  fin: {},
  payment: "",
};

// Version 2.0 — reset applied to every Financials field belonging to any of the 6
// cover-type groups (plus the common TSI/Tax Amount/Total Premium Incl. Tax fallback
// fields, which are conceptually "this cover's premium/tax" too) whenever the user
// changes Type of Cover, so a previous selection's numbers never linger unseen behind
// the newly-shown dynamic fields (client follow-up: dynamic fields, no grouping UI).
const FINANCIALS_GROUP_FIELD_RESET: Partial<Omit<InsuranceRecord, "id" | "createdAt">> = {
  totalSumInsured: 0, taxAmount: 0, totalPremiumInclTax: 0,
  hmDisbursements: 0, hmFreightTotalLoss: 0, hmEquipment: 0, hmFreightAllRisks: 0, hmIvTotal: 0,
  hmAmd: 0, hmLeadingHmUnderwriter: "", hmLeadingIvUnderwriter: "",
  hmRate: 0, hmIvRate: 0, hmPremium: 0, hmUpfrontPerformanceBonus: 0, hmPremiumNetOfUpb: 0, hmIvPremium: 0,
  hmTax: 0, hmIvTax: 0, hmTotalNetPremium: 0, hmTotalGrossPremiumInclTax: 0,
  lohSumInsuredNew: 0, lohLeadingUnderwriter: "", lohRateNew: 0, lohPremiumNew: 0, lohTax: 0, lohTotalGrossPremiumInclTax: 0,
  warHm: 0, warIv: 0, warTsi: 0, warLeadingUnderwriter: "", warRate: 0, warLohDaily: 0, warLohBasis: 0, warLohTsi: 0,
  piClub: "", piGrossPremiumInclRi: 0, piRatePerGtInclRi: 0, piRiAlone: 0, piOgdPb: 0, piNetPremium: 0, piTax: 0, piTotalPremiumInclTax: 0,
  fdd: 0, fddPremium: 0, fddTax: 0, fddTotalGrossPremiumInclTax: 0, clPi: 0, clPiPremium: 0, clFdd: 0, clFddPremium: 0,
  sdInsurer: "", sdDailyEnteredSum: 0, sdRate: 0, sdPremium: 0, sdUpfrontNcb: 0, sdPremiumNetOfNcb: 0, sdTax: 0, sdPremiumInclTax: 0,
  costExtendedCoversExclTax: 0, costExtendedCoversInclTax: 0,
};

// ─── Seed data ────────────────────────────────────────────────────────────────

const INITIAL_DATA: InsuranceRecord[] = [
  {
    id: "ins-1", policyNo: "INS-2026-001", createdAt: "2026-01-10",
    additionalInsuranceRequired: false, insuranceStatus: "Active",
    insuranceOwner: "Nikhil Mathew", assignedTo: "John Doe",
    nextActionDate: "2026-07-01", nextActionNote: "Renew policy before expiry.",
    insuranceCategory: "Vessel", fixture: "", vessel: "MV OCEAN STAR", crew: "",
    typeOfCover: "Hull and Machinery (H&M)", insuranceTypeClauseType: "Institute Time Clauses Hull",

    policyNumber: "POL-2026-HM-001", policyCoverReference: "REF-HM-001",
    intendedVessel: "MV OCEAN STAR", biannualDeclarationToBroker: true,
    currency: "USD", sumInsured: 40312500, totalSumInsured: 53750000,
    deductible: 63975, dailyIndemnity: 0, basisTerms: "",
    premiumRate: 0.181992, annualPremium: 73366, taxRate: 3, taxAmount: 2201, totalPremiumInclTax: 75567,
    broker: "Maritime Insurance Brokers", brokerReferenceNumber: "MIB-2026-001",
    brokerContact: "James Wilson", insurerClub: "Gard P&I",
    leadingUnderwriter: "Gard M&E", insurerContact: "Sarah Lee",
    reviewedBy: "Tester Adminren", reviewedDate: "2026-01-15",
    approvedBy: "Aiswaryaa Adminren", approvedDate: "2026-01-20",
    signedOffBy: "", signedOffDate: "", dateOfNotificationToBroker: "2026-01-10",
    policyStartDate: "2026-02-01", policyEndDate: "2027-01-31", renewalTerms: "as expiry",
    sourceModule: "Vessel", inquiryReference: "", fixtureReference: "",
    claimReference: "", vesselLookup: "MV OCEAN STAR", voyageFixtureContext: "",
    linkedClaimExists: false, linkedClaimNumbers: [],
  },
  {
    id: "ins-2", policyNo: "INS-2026-002", createdAt: "2026-02-01",
    additionalInsuranceRequired: true, insuranceStatus: "Active",
    insuranceOwner: "Jacson Tom", assignedTo: "Safna Basheer",
    nextActionDate: "", nextActionNote: "",
    insuranceCategory: "Fixture", fixture: "AEW-F-2026-407", vessel: "", crew: "",
    typeOfCover: "Charterer's Liability (CL)", insuranceTypeClauseType: "P&I Rules",

    policyNumber: "POL-2026-PI-002", policyCoverReference: "REF-PI-002",
    intendedVessel: "none", biannualDeclarationToBroker: false,
    currency: "USD", sumInsured: 10000000, totalSumInsured: 10000000,
    deductible: 15000, dailyIndemnity: 0, basisTerms: "",
    premiumRate: 0.8718, annualPremium: 87180, taxRate: 19, taxAmount: 16564, totalPremiumInclTax: 103744,
    broker: "Global Marine Insurance", brokerReferenceNumber: "GMI-2026-002",
    brokerContact: "Linda Kovacs", insurerClub: "UK P&I Club",
    leadingUnderwriter: "NHC", insurerContact: "Mark Spencer",
    reviewedBy: "Nikhil Mathew", reviewedDate: "2026-02-01",
    approvedBy: "", approvedDate: "", signedOffBy: "", signedOffDate: "",
    dateOfNotificationToBroker: "2026-02-05",
    policyStartDate: "2026-03-01", policyEndDate: "2026-08-31", renewalTerms: "+3%",
    sourceModule: "Fixture", inquiryReference: "", fixtureReference: "AEW-F-2026-407",
    claimReference: "", vesselLookup: "", voyageFixtureContext: "VOY-2026-045",
    linkedClaimExists: true, linkedClaimNumbers: ["CLM-2026-001"],
  },
  {
    id: "ins-3", policyNo: "INS-2026-003", createdAt: "2026-03-15",
    additionalInsuranceRequired: false, insuranceStatus: "Active",
    insuranceOwner: "Aiswaryaa Adminren", assignedTo: "Nikhil Mathew",
    nextActionDate: "2026-06-15", nextActionNote: "Awaiting approval from insurer.",
    insuranceCategory: "Crew", fixture: "", vessel: "", crew: "All crew — MV PACIFIC VOYAGER",
    typeOfCover: "Extended Crew Cover (P&I extension)", insuranceTypeClauseType: "Bespoke / Other",

    policyNumber: "", policyCoverReference: "",
    intendedVessel: "MV PACIFIC VOYAGER", biannualDeclarationToBroker: false,
    currency: "USD", sumInsured: 500000, totalSumInsured: 500000,
    deductible: 5000, dailyIndemnity: 22000, basisTerms: "14/180/180",
    premiumRate: 0, annualPremium: 0, taxRate: 0, taxAmount: 0, totalPremiumInclTax: 0,
    broker: "Seaborne Insurance Group", brokerReferenceNumber: "", brokerContact: "",
    insurerClub: "American Club", leadingUnderwriter: "", insurerContact: "",
    reviewedBy: "", reviewedDate: "", approvedBy: "", approvedDate: "",
    signedOffBy: "", signedOffDate: "", dateOfNotificationToBroker: "",
    policyStartDate: "2026-04-01", policyEndDate: "2026-09-30", renewalTerms: "",
    sourceModule: "Crew", inquiryReference: "", fixtureReference: "",
    claimReference: "", vesselLookup: "", voyageFixtureContext: "",
    linkedClaimExists: false, linkedClaimNumbers: [],
  },
];

// Version 2.0 demo records: one per kind (Fixture with expected / actual / no voyage dates,
// scope, Vessel, Entity) so the new listing group buttons and overlay rules can be seen.
const mkV2 = (id: string, createdAt: string, over: Partial<InsuranceRecord>): InsuranceRecord => ({
  id, createdAt, v2Only: true, ...EMPTY_FORM, fixture: "", vessel: "", currency: "USD", insuranceOwner: "Nikhil Mathew",
  ...over,
} as InsuranceRecord);

const V2_SEEDS: InsuranceRecord[] = [
  mkV2("ins-4", "2026-11-03", {
    policyNo: "INS-2026-004", insuranceCategory: "Entity", typeOfCover: "Transport insurance",
    insurerClub: "Gard", broker: "Global Marine Insurance", insuranceStatus: "Active",
    policyStartDate: "2026-01-01", policyEndDate: "2026-12-31", renewalTerms: "as expiry",
  }),
  mkV2("ins-5", "2026-11-05", {
    policyNo: "INS-2026-005", insuranceCategory: "Entity", typeOfCover: "Professional indemnity",
    insurerClub: "North Standard", broker: "Maritime Insurance Brokers", insuranceStatus: "Foreseen",
    policyStartDate: "2027-01-01", policyEndDate: "2027-12-31",
  }),
  mkV2("ins-6", "2026-11-10", {
    policyNo: "INS-2026-006", insuranceCategory: "Fixture", fixture: "AEW-F-2026-405", vessel: "MV NORTHERN LIGHT",
    typeOfCover: "Strike and Delay", insurerClub: "North Standard", broker: "Seaborne Insurance Group",
    insuranceStatus: "Foreseen", plannedStartDate: "2026-05-01", plannedEndDate: "2026-07-31",
  }),
  mkV2("ins-7", "2026-11-12", {
    policyNo: "INS-2026-007", insuranceCategory: "Fixture", fixture: "AEW-F-2026-401", vessel: "MV OCEAN STAR",
    typeOfCover: "Charterer's Liability (CL)", insurerClub: "UK Defence Club", broker: "Global Marine Insurance",
    insuranceStatus: "Expired",
  }),
  mkV2("ins-8", "2026-11-15", {
    policyNo: "INS-2026-008", insuranceCategory: "Vessel", vessel: "MV NORTHERN LIGHT", typeOfCover: "War Buy Back",
    insurerClub: "Gard M&E", broker: "Maritime Insurance Brokers", insuranceStatus: "Active",
    policyStartDate: "2026-03-01", policyEndDate: "2027-02-28", dateOfNotificationToBroker: "2026-02-10",
  }),
  mkV2("ins-9", "2026-11-20", {
    policyNo: "INS-2026-009", insuranceCategory: "Fixture", fixture: "SCOPE-2026-FLEET-PI", vessel: "MV PACIFIC VOYAGER",
    typeOfCover: "Protection & Indemnity (P&I)", insurerClub: "London P&I", broker: "Global Marine Insurance",
    insuranceStatus: "Active", policyStartDate: "2026-02-20", policyEndDate: "2027-02-19",
  }),
  // COEMS-26474 demo records: a War Risk insurance and the EWRI of the same vessel (the EWRI reads the
  // War Risk sums), an ECL / ECC, and an older Loss of Hire insurance without an Insurer / Club
  // (a Duplicate of it fails, COEMS-26471 criterion 1).
  mkV2("ins-10", "2026-11-21", {
    policyNo: "INS-2026-010", insuranceCategory: "Vessel", vessel: "MV OCEAN STAR", typeOfCover: "War Risk",
    insurerClub: "North Standard", broker: "Maritime Insurance Brokers", insuranceStatus: "Active",
    policyStartDate: "2026-01-01", policyEndDate: "2026-12-31", currency: "USD",
  }),
  mkV2("ins-11", "2026-11-22", {
    policyNo: "INS-2026-011", insuranceCategory: "Vessel", vessel: "MV OCEAN STAR", typeOfCover: "Extra War Risk insurance (EWRI)",
    insurerClub: "North Standard", broker: "Maritime Insurance Brokers", insuranceStatus: "Active",
    policyStartDate: "2026-03-01", policyEndDate: "2026-08-31", currency: "USD",
  }),
  mkV2("ins-12", "2026-11-23", {
    policyNo: "INS-2026-012", insuranceCategory: "Fixture", fixture: "AEW-F-2026-407", vessel: "MV ATLANTIC PRIDE",
    typeOfCover: "Extended Contractual Liability (ECL) / Extended Cargo Cover (ECC)", insurerClub: "London P&I",
    broker: "Global Marine Insurance", insuranceStatus: "Active", currency: "USD",
  }),
  mkV2("ins-13", "2026-11-24", {
    policyNo: "INS-2026-013", insuranceCategory: "Vessel", vessel: "MV ATLANTIC PRIDE", typeOfCover: "Loss of Hire (LOH)",
    insurerClub: "", insuranceStatus: "Active", policyStartDate: "2026-01-01", policyEndDate: "2026-12-31", currency: "USD",
  }),
];

// COEMS-26474: Financials values of the demo records, per Type of Cover.
const SEED_FIN: Record<string, { fin: Fin; payment?: string; deductible?: number }> = {
  "ins-1": { payment: "Yearly", deductible: 63975, fin: {
    hmSum: 40312500, disb: 0, ftl: 0, equip: 0, far: 0, ivTotal: 13437500, uwHm: "Gard", uwHmPct: 60, uwIv: "Gard", uwIvPct: 60,
    hmRate: 0.18, ivRate: 0.12, pbcc: 5000, pbccNote: "Continuity credit 2025", taxHmRate: 3, taxIvRate: 3 } },
  "ins-2": { payment: "Quarterly", fin: { premium: 23539, taxRate: 3 } },
  "ins-4": { payment: "Yearly", deductible: 10000, fin: { limit: 5000000, premium: 12000 } },
  "ins-5": { payment: "Yearly", deductible: 5000, fin: { limit: 2000000, risk: "Professional liability", activity: "Chartering and brokerage", premium: 8500 } },
  "ins-6": { payment: "On demand", deductible: 1000, fin: { dailySum: 5000, rate: 1.1684, ncbPct: 10, taxRate: 19 } },
  "ins-7": { payment: "Yearly", deductible: 63975, fin: { premium: 23539, taxRate: 3 } },
  "ins-8": { payment: "Yearly", deductible: 0, fin: { premium: 15000, taxRate: 0 } },
  "ins-9": { payment: "Yearly", deductible: 63975, fin: {
    premEx: 520000, riInc: 30000, riRate: 1.2, ogd: 10, ogdNote: "10% PB (London)", taxRate: 3 } },
  "ins-10": { payment: "Yearly", deductible: 0, fin: {
    warHm: 36000000, warIv: 4000000, uw: "North Standard", uwPct: 100, warRate: 0.03, warLohDaily: 25000,
    warLohBasis0: 1, warLohBasis1: 180, warLohBasis2: 180, warLohBasis3: 180, warLohTsi: 5000000 } },
  "ins-11": { payment: "On demand", deductible: 0, fin: {
    hmApRate: 0.05, ivApRate: 0.05, lohApRate: 0.04, locs: ["Gulf of Aden", "Red Sea"], daysCovered: 30, dedDays: 3, ncbPct: 10, taxRate: 5 } },
  "ins-12": { payment: "Yearly", deductible: 0, fin: { declIncl: 20, premium: 35000, extraRate: 2333, declUsed: 23 } },
  "ins-13": { payment: "Yearly", deductible: 63975, fin: {
    daily: 8877, basis0: 14, basis1: 270, basis2: 270, uw: "Gard", uwPct: 20, rate: 0.87, taxRate: 3 } },
};

const SEED_NOTES: Record<string, InsNote[]> = {
  "ins-1": [
    { id: "n1", author: "John Doe", date: "2026-02-03", text: "Broker confirmed the renewal terms by phone, written confirmation to follow." },
    { id: "n2", author: "Nikhil Mathew", date: "2026-02-10", text: "Written confirmation received and saved in M-Files." },
  ],
};

const SEED_ALL: InsuranceRecord[] = [...INITIAL_DATA, ...V2_SEEDS].map((p, i) => ({
  ...p,
  seq: i + 1,
  documentOwner: p.documentOwner ?? "UHL HQ Chartering",
  fin: SEED_FIN[p.id]?.fin ?? {},
  payment: SEED_FIN[p.id]?.payment ?? "",
  deductible: p.v2Only ? (SEED_FIN[p.id]?.deductible ?? p.deductible) : p.deductible,
  notes: SEED_NOTES[p.id] ?? [],
  history: [{ id: `h-${p.id}`, user: "System", at: `${p.createdAt}T09:00`, type: "Created" as const, field: "Insurance created" }],
}));
// Settings > EWRI Locations needs to know which locations are already selected in an EWRI insurance,
// also when the Insurance screen has not been opened yet.
setUsedLocations([...new Set(SEED_ALL.flatMap((p) => (p.typeOfCover === "Extra War Risk insurance (EWRI)" ? p.fin?.locs ?? [] : [])))].sort());

// ─── Helpers ──────────────────────────────────────────────────────────────────

function SectionHeader({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 mb-5">
      <h3 className="text-sm font-semibold text-gray-900 whitespace-nowrap">{children}</h3>
      <div className="flex-1 h-px bg-gray-200" />
    </div>
  );
}

function SubHeader({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-widest border-b border-gray-100 pb-1.5 mb-4">
      {children}
    </p>
  );
}

function CurrencyInput({
  label, value, onChange, currency, placeholder, mandatory,
}: {
  label: string; value: number; onChange: (v: number) => void;
  currency: string; placeholder?: string; mandatory?: boolean;
}) {
  return (
    <div className="space-y-2">
      <Label>{label}{mandatory && <span className="text-red-500 ml-0.5">*</span>}</Label>
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-gray-400 font-medium select-none">{currency}</span>
        <Input
          type="number" min={0}
          value={value || ""}
          onChange={(e) => onChange(Number(e.target.value))}
          className="pl-11"
          placeholder={placeholder ?? "0.00"}
        />
      </div>
    </div>
  );
}

function PercentInput({
  label, value, onChange, placeholder,
}: {
  label: string; value: number; onChange: (v: number) => void; placeholder?: string;
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <div className="relative">
        <Input
          type="number" min={0} step="0.000001"
          value={value || ""}
          onChange={(e) => onChange(Number(e.target.value))}
          className="pr-7"
          placeholder={placeholder ?? "0.000"}
        />
        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400 select-none">%</span>
      </div>
    </div>
  );
}

// Version 2.0 — read-only display for fields auto-computed from a formula (COEMS-21212
// Financials redesign). Visually distinct from CurrencyInput so users can tell at a
// glance which fields are derived vs. manually entered.
function CalculatedField({
  label, value, currency, suffix, formula,
}: {
  label: string; value: number; currency?: string; suffix?: string; formula?: string;
}) {
  return (
    <div className="space-y-2">
      <Label className="flex items-center gap-1">
        {label}
        <span className="text-[10px] font-normal text-gray-400">(calculated)</span>
      </Label>
      <div className="relative">
        {currency && (
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-gray-400 font-medium select-none">{currency}</span>
        )}
        <div className={cn(
          "flex h-10 w-full items-center rounded-md border border-input bg-gray-50 text-sm text-gray-700",
          currency ? "pl-11 pr-3" : "px-3"
        )}>
          {Number.isFinite(value) ? value.toLocaleString(undefined, { maximumFractionDigits: 2 }) : "0"}{suffix}
        </div>
      </div>
      {formula && <p className="text-[10px] text-gray-400">{formula}</p>}
    </div>
  );
}

// ─── Component ────────────────────────────────────────────────────────────────

export function Insurance() {
  const isV2 = useVersion() === "2.0";
  const [allPolicies, setPolicies] = useState<InsuranceRecord[]>(SEED_ALL);
  // The v2.0 demo records (Entity, scope, ...) do not exist in version 1.0.
  const policies = useMemo(() => allPolicies.filter((p) => isV2 || !p.v2Only), [allPolicies, isV2]);
  // v2.0 listing: group button, row selection, Duplicate, History, Create for Multiple Vessels
  const [group, setGroup] = useState<"All" | "Related to Fixture" | "Related to Vessel" | "Entity Related">("All");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [duplicateOpen, setDuplicateOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null); // COEMS-26471: all-or-nothing failure message
  const [pendingCover, setPendingCover] = useState<string | null>(null); // COEMS-26474 criterion 3: cover change pop-up
  const [multiVessels, setMultiVessels] = useState(false);
  const [vesselList, setVesselList] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [filters, setFilters] = useState({ category: "none", status: "none", vessel: "none", biannualDeclaration: [] as string[], intendedVessel: [] as string[] });
  const [intendedVesselFilterSearch, setIntendedVesselFilterSearch] = useState("");
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<Omit<InsuranceRecord, "id" | "createdAt">>(EMPTY_FORM);
  const [activeOverlayTab, setActiveOverlayTab] = useState("Overview");

  // ── Derived ────────────────────────────────────────────────────────────────

  const filtered = useMemo(() => {
    return policies.filter((p) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch = !q ||
        p.policyNo.toLowerCase().includes(q) ||
        formatInsuranceNo(p.policyNo, isV2).toLowerCase().includes(q) ||
        (!isV2 && p.insuranceCategory.toLowerCase().includes(q)) ||
        (isV2 ? coverV2(p.typeOfCover) : p.typeOfCover).toLowerCase().includes(q) ||
        p.insurerClub.toLowerCase().includes(q) ||
        p.broker.toLowerCase().includes(q) ||
        p.vessel.toLowerCase().includes(q) ||
        (isV2 && vesselOf(p).toLowerCase().includes(q)) ||
        p.fixture.toLowerCase().includes(q);

      const matchesGroup = !isV2 || group === "All" ||
        relatedToOf(p) === { "Related to Fixture": "Fixture", "Related to Vessel": "Vessel", "Entity Related": "Entity" }[group];
      const matchesCategory = filters.category === "none" ||
        (isV2 ? relatedToOf(p) : p.insuranceCategory) === filters.category;
      const matchesStatus   = filters.status   === "none" || p.insuranceStatus   === filters.status;
      const matchesBiannual = filters.biannualDeclaration.length === 0 ||
        filters.biannualDeclaration.includes(p.biannualDeclarationToBroker ? "Yes" : "No");
      const matchesIntendedVessel = isV2 || filters.intendedVessel.length === 0 ||
        filters.intendedVessel.includes(p.intendedVessel);

      return matchesSearch && matchesGroup && matchesCategory && matchesStatus && matchesBiannual && matchesIntendedVessel;
    });
  }, [policies, searchQuery, filters, group, isV2]);

  const activeFilterCount = Object.values(filters).filter((v) => Array.isArray(v) ? v.length > 0 : v !== "none").length;

  const linkedEntity = (p: InsuranceRecord) => {
    if (p.insuranceCategory === "Vessel") return p.vessel || "—";
    if (p.insuranceCategory === "Fixture") return p.fixture || "—";
    if (p.insuranceCategory === "Crew") return p.crew || "—";
    return "—";
  };

  // ── Handlers ───────────────────────────────────────────────────────────────

  const updateField = (field: string, value: unknown) =>
    setFormData((prev) => ({ ...prev, [field]: value }));

  // Criterion 5 (COEMS-26471): every new insurance gets the next free number; numbers are never
  // reused (the highest number ever used is kept, even if that insurance is later deleted).
  const numberFor = (n: number) =>
    `${isV2 ? "UHL-INS" : "INS"}-${new Date().getFullYear()}-${String(n).padStart(3, "0")}`;
  const highestNo = () =>
    allPolicies.reduce((m, p) => Math.max(m, Number(p.policyNo.match(/(\d+)$/)?.[1] ?? 0)), 0);
  const nextSeq = () => allPolicies.reduce((m, p) => Math.max(m, p.seq ?? 0), 0) + 1;
  const nowStamp = () => new Date().toISOString().slice(0, 16);

  const handleOpenAdd = () => {
    setFormData({ ...EMPTY_FORM, policyNo: numberFor(highestNo() + 1), ...(isV2 ? { fixture: "", vessel: "", insuranceCategory: "none" } : {}) });
    setEditingId(null);
    setMultiVessels(false);
    setVesselList([]);
    setActiveOverlayTab("Overview");
    setIsSheetOpen(true);
  };

  const handleOpenEdit = (p: InsuranceRecord) => {
    const { id: _id, createdAt: _c, ...rest } = p;
    // v2.0: Intended Vessel is removed, so an older record shows its former Intended Vessel as the Related Vessel.
    setFormData(isV2 ? {
      ...rest, typeOfCover: coverV2(rest.typeOfCover), fin: rest.fin ?? {}, payment: rest.payment ?? "",
      vessel: relatedToOf(p) === "Entity" ? "" : (rest.vessel && rest.vessel !== "none" ? rest.vessel : vesselOf({ ...p, insuranceCategory: relatedToOf(p) })),
    } : rest);
    setEditingId(p.id);
    setMultiVessels(false);
    setVesselList([]);
    setActiveOverlayTab("Overview");
    setIsSheetOpen(true);
  };

  // ── v2.0: Related To, Related Fixture / Scope, Related Vessel (COEMS-26472 criteria 4-6) ──
  const handleRelatedToChange = (v: string) => {
    setFormData((prev) => {
      const shown = effDates(prev);
      const next = { ...prev, insuranceCategory: v };
      // A Type of Cover that is not offered for the new value is cleared.
      // (COEMS-26474 criterion 3: its Financials values are cleared with it, without a question.)
      if (prev.typeOfCover !== "none" && !coversFor(v).includes(prev.typeOfCover)) {
        Object.assign(next, { typeOfCover: "none", fin: {}, ...FINANCIALS_GROUP_FIELD_RESET });
      }
      if (v === "Entity") {
        Object.assign(next, { fixture: "", vessel: "" });
      }
      if (v !== "Fixture") {
        // Planned dates exist only on Fixture insurances.
        Object.assign(next, { plannedStartDate: "", plannedEndDate: "" });
        // Leaving a fixture insurance: an actual date (black) becomes a typed date; a date that is only an
        // expected date (grey) is not kept, the field becomes empty (COEMS-26472 criterion 4, QA point 1).
        if (relatedToOf(prev) === "Fixture") Object.assign(next, {
          policyStartDate: shown.from.grey ? "" : shown.from.value,
          policyEndDate: shown.to.grey ? "" : shown.to.value,
        });
      } else {
        // Dates follow the voyage again: typed dates are discarded.
        Object.assign(next, { policyStartDate: "", policyEndDate: "" });
        if (prev.fixture && hasVoyage({ insuranceCategory: "Fixture", fixture: prev.fixture }) && vesselOf({ ...prev, insuranceCategory: "Fixture" })) {
          next.vessel = vesselOf({ ...prev, insuranceCategory: "Fixture" });
        } else if (!editingId && !prev.fixture) {
          // New overlay, no fixture or scope selected yet: on a Fixture the vessel is read-only and follows the
          // fixture, so it is empty until one is selected (COEMS-26472 criterion 4, QA point 3).
          next.vessel = "";
        }
      }
      if (relatedToOf(prev) === "Entity" && v !== "Entity") Object.assign(next, { fixture: "", vessel: "" });
      return next;
    });
    if (v !== "Vessel") { setMultiVessels(false); setVesselList([]); }
    if (v === "Vessel") { setMultiVessels(false); setVesselList([]); }
  };

  const handleFixtureChange = (f: string) => {
    setFormData((prev) => {
      const next = { ...prev, fixture: f };
      if (relatedToOf(prev) === "Fixture") {
        // Fixture: dates follow the voyage. Scope: dates are typed (start empty).
        next.policyStartDate = ""; next.policyEndDate = "";
        const newVessel = hasVoyage({ insuranceCategory: "Fixture", fixture: f })
          ? vesselOf({ insuranceCategory: "Fixture", fixture: f, vessel: "", policyStartDate: "", policyEndDate: "" })
          : "";
        if (newVessel) next.vessel = newVessel;
        // The previous fixture's vessel does not stay on a fixture or scope without a vessel.
        else if (prev.fixture && vesselOf({ insuranceCategory: "Fixture", fixture: prev.fixture, vessel: "", policyStartDate: "", policyEndDate: "" })) next.vessel = "";
      }
      return next;
    });
  };

  const toggleMultiVessels = (checked: boolean) => {
    if (checked) {
      setMultiVessels(true);
      setVesselList(formData.vessel && formData.vessel !== "none" ? [formData.vessel] : []);
      updateField("fixture", ""); // Related Fixture / Scope is hidden and cleared
    } else {
      setMultiVessels(false);
      updateField("vessel", vesselList[0] ?? "");
      setVesselList([]);
    }
  };

  // ── v2.0 mandatory fields (criterion 11) and the Create / Update button ──────
  const relNow = relatedToOf(formData);
  const vesselNow = vesselOf({ ...formData, insuranceCategory: relNow });
  const v2Missing: string[] = [];
  if (isV2) {
    if (relNow === "none" || !relNow) v2Missing.push("Related To");
    if (relNow === "Fixture" && !formData.fixture) v2Missing.push("Related Fixture / Scope");
    if (relNow === "Vessel" && !(multiVessels ? vesselList.length > 0 : !!formData.vessel && formData.vessel !== "none")) v2Missing.push("Related Vessel");
    if (relNow === "Fixture" && formData.fixture && !vesselNow) v2Missing.push("Related Vessel");
    if (formData.typeOfCover === "none" || !formData.typeOfCover) v2Missing.push("Type of Cover");
    else if (!coversFor(relNow).includes(formData.typeOfCover)) v2Missing.push("Type of Cover (not offered for " + relNow + ")");
    if (!formData.insurerClub || formData.insurerClub === "none") v2Missing.push("Insurer / Club");
    if (!formData.insuranceStatus || formData.insuranceStatus === "none") v2Missing.push("Insurance Status");
    if (!(formData.documentOwner ?? DOCUMENT_OWNERS[0])) v2Missing.push("Document Owner"); // QA point 5
  }
  const canSave = !isV2 || v2Missing.length === 0;

  // ── v2.0 Financials tab (COEMS-26474) ────────────────────────────────────────
  const isLegacyCover = LEGACY_COVERS.includes(formData.typeOfCover);
  const legacyHasValues = (f: typeof formData) =>
    [f.sumInsured, f.totalSumInsured, f.dailyIndemnity, f.premiumRate, f.annualPremium, f.taxRate, f.taxAmount, f.totalPremiumInclTax]
      .some((x) => Number(x) > 0) || !!f.basisTerms;
  const coverHasValues = (f: typeof formData) =>
    LEGACY_COVERS.includes(f.typeOfCover) ? legacyHasValues(f) : finHasValues(f.typeOfCover, f.fin);
  const applyCover = (v: string) => setFormData((prev) => {
    const pre = prefillFor(v);
    return {
      ...prev, typeOfCover: v, ...FINANCIALS_GROUP_FIELD_RESET, fin: { ...pre.fin },
      // CCC: Gard, ECL / ECC: London P&I (criteria 22 and 23)
      ...(pre.insurer ? { insurerClub: pre.insurer } : {}),
      ...(LEGACY_COVERS.includes(prev.typeOfCover) ? { sumInsured: 0, dailyIndemnity: 0, basisTerms: "", premiumRate: 0, annualPremium: 0, taxRate: 0 } : {}),
    };
  });
  const handleCoverChange = (v: string) => {
    if (!isV2) { updateField("typeOfCover", v); return; }
    if (v === formData.typeOfCover) return;
    if (coverHasValues(formData)) setPendingCover(v); // "The Financials values of the former cover will be removed. Continue?"
    else applyCover(v);
  };
  // The EWRI reads the sums of the War Risk insurance of the same vessel whose period contains its Effective From.
  const ewriSource: Fin | null = (() => {
    if (formData.typeOfCover !== "Extra War Risk insurance (EWRI)") return null;
    const from = effDates({ ...formData, insuranceCategory: relNow }).from.value;
    const ves = vesselNow;
    const hit = allPolicies.find((p) =>
      p.typeOfCover === "War Risk" && p.id !== editingId && !!ves && vesselOf(p) === ves &&
      !!from && p.policyStartDate <= from && from <= p.policyEndDate);
    return hit ? (hit.fin ?? {}) : null;
  })();
  const renderFinancials = () => isV2 ? (
    <FinancialsV2
      cover={formData.typeOfCover}
      fin={formData.fin ?? {}}
      onFin={(fin) => updateField("fin", fin)}
      currency={formData.currency}
      onCurrency={(c) => updateField("currency", c)}
      deductible={formData.deductible}
      onDeductible={(d) => updateField("deductible", d)}
      payment={formData.payment ?? ""}
      onPayment={(p) => updateField("payment", p)}
      gt={vesselNow ? (VESSEL_GT[vesselNow] ?? null) : null}
      insurer={formData.insurerClub}
      ewri={ewriSource}
      hasEwriSource={!!ewriSource}
      canAddLocation
      legacy={legacyFinancialsJsx}
    />
  ) : null;
  // Locations that are selected in an EWRI cannot be deleted in Settings (COEMS-26474 criterion 18).
  useEffect(() => {
    setUsedLocations([...new Set(allPolicies.flatMap((p) => (p.typeOfCover === "Extra War Risk insurance (EWRI)" ? p.fin?.locs ?? [] : [])))].sort());
  }, [allPolicies]);

  // ── v2.0 Notes tab (COEMS-26473) — saved straight to the insurance, with History entries ──
  const editingRecord = allPolicies.find((p) => p.id === editingId);
  const patchRecord = (id: string, fn: (p: InsuranceRecord) => InsuranceRecord) =>
    setPolicies((prev) => prev.map((p) => (p.id === id ? fn(p) : p)));
  const histEntry = (e: Omit<InsHistory, "id" | "user" | "at">): InsHistory =>
    ({ id: Math.random().toString(36).slice(2, 9), user: CURRENT_USER, at: nowStamp(), ...e });
  const addNote = (text: string) => editingId && patchRecord(editingId, (p) => ({
    ...p,
    notes: [...(p.notes ?? []), { id: Math.random().toString(36).slice(2, 9), author: CURRENT_USER, date: nowStamp().slice(0, 10), text }],
    history: [...(p.history ?? []), histEntry({ type: "Added", field: "Note", newValue: text })],
  }));
  const editNote = (noteId: string, text: string) => editingId && patchRecord(editingId, (p) => {
    const old = p.notes?.find((n) => n.id === noteId);
    if (!old || old.text === text) return p; // no change, no History entry
    return {
      ...p,
      notes: p.notes!.map((n) => (n.id === noteId ? { ...n, text } : n)),
      history: [...(p.history ?? []), histEntry({ type: "Updated", field: "Note", oldValue: old.text, newValue: text })],
    };
  });
  const deleteNote = (noteId: string) => editingId && patchRecord(editingId, (p) => {
    const old = p.notes?.find((n) => n.id === noteId);
    if (!old) return p;
    return {
      ...p,
      notes: p.notes!.filter((n) => n.id !== noteId),
      history: [...(p.history ?? []), histEntry({ type: "Removed", field: "Note", oldValue: old.text })],
    };
  });

  // ── v2.0 Duplicate Selected Insurance (COEMS-26471 criteria 1-2) ─────────────
  const toggleSelected = (id: string) =>
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  const selectedPolicies = policies.filter((p) => selectedIds.includes(p.id));

  // COEMS-26471 criterion 1: a copy must meet the mandatory fields of COEMS-26472 (criterion 11), otherwise
  // none of the copies is created (all or nothing).
  const missingFor = (p: InsuranceRecord) => {
    const rel = relatedToOf(p);
    const m: string[] = [];
    if (!rel || rel === "none") m.push("Related To");
    if (rel === "Fixture" && !p.fixture) m.push("Related Fixture / Scope");
    if ((rel === "Vessel" || rel === "Fixture") && !vesselOf({ ...p, insuranceCategory: rel })) m.push("Related Vessel");
    if (!p.typeOfCover || p.typeOfCover === "none") m.push("Type of Cover");
    if (!p.insurerClub || p.insurerClub === "none") m.push("Insurer / Club");
    if (!p.insuranceStatus || p.insuranceStatus === "none") m.push("Insurance Status");
    return m;
  };

  const handleDuplicate = () => {
    if (selectedPolicies.some((src) => missingFor(src).length > 0)) {
      setDuplicateOpen(false);
      setBanner(null);
      setBannerError("No insurance was created. The selected insurances could not be duplicated. Please try again.");
      return;
    }
    setBannerError(null);
    let n = highestNo();
    let seq = nextSeq();
    const today = new Date().toISOString().slice(0, 10);
    const copies = selectedPolicies.map((src): InsuranceRecord => {
      n += 1;
      return {
        ...src,
        id: Math.random().toString(36).substring(2, 9),
        seq: seq++,
        policyNo: numberFor(n),
        createdAt: today,
        insuranceStatus: "Foreseen",
        insuranceOwner: CURRENT_USER,
        notes: [], // notes, linked claims and History are not copied
        linkedClaimExists: false, linkedClaimNumbers: [],
        history: [{
          id: Math.random().toString(36).slice(2, 9), user: CURRENT_USER, at: nowStamp(), type: "Created",
          field: `Created by duplicating ${formatInsuranceNo(src.policyNo, true)}`,
        }],
      };
    });
    setPolicies((prev) => [...copies.reverse(), ...prev]);
    setSelectedIds([]);
    setDuplicateOpen(false);
    setBanner(`${copies.length} insurance${copies.length !== 1 ? "s" : ""} created: ${copies.slice().reverse().map((c) => formatInsuranceNo(c.policyNo, true)).join(", ")}`);
  };

  const handleSave = () => {
    // v2.0 — Create for Multiple Vessels (COEMS-26471 criterion 4): one independent insurance per
    // selected vessel, each with its own next free number; the Edit overlay opens for the first.
    if (isV2 && !editingId && multiVessels && relNow === "Vessel") {
      let n = highestNo();
      let seq = nextSeq();
      const today = new Date().toISOString().slice(0, 10);
      const created = vesselList.map((vsl): InsuranceRecord => {
        n += 1;
        return {
          id: Math.random().toString(36).substring(2, 9), createdAt: today, seq: seq++,
          ...formData,
          policyNo: numberFor(n),
          vessel: vsl, fixture: "",
          plannedStartDate: "", plannedEndDate: "",
          broker: formData.broker === "none" ? "" : formData.broker,
          insuranceOwner: formData.insuranceOwner === "none" || !formData.insuranceOwner ? CURRENT_USER : formData.insuranceOwner,
          assignedTo: formData.assignedTo === "none" ? "" : formData.assignedTo,
          reviewedBy: "", approvedBy: "", signedOffBy: "",
          notes: [],
          history: [{ id: Math.random().toString(36).slice(2, 9), user: CURRENT_USER, at: nowStamp(), type: "Created", field: "Created with Create for Multiple Vessels" }],
        };
      });
      setPolicies((prev) => [...created.slice().reverse(), ...prev]);
      setBanner(`${created.length} insurance${created.length !== 1 ? "s" : ""} created: ${created.map((c) => formatInsuranceNo(c.policyNo, true)).join(", ")}`);
      const { id: _i, createdAt: _c, ...first } = created[0];
      setFormData(first);
      setEditingId(created[0].id);
      setMultiVessels(false);
      setVesselList([]);
      setActiveOverlayTab("Overview");
      return;
    }
    const record: InsuranceRecord = {
      id: editingId || Math.random().toString(36).substring(2, 9),
      createdAt: editingId
        ? (policies.find((p) => p.id === editingId)?.createdAt ?? new Date().toISOString().slice(0, 10))
        : new Date().toISOString().slice(0, 10),
      ...formData,
      broker:         formData.broker         === "none" ? "" : formData.broker,
      insuranceOwner: formData.insuranceOwner === "none" ? "" : formData.insuranceOwner,
      assignedTo:     formData.assignedTo     === "none" ? "" : formData.assignedTo,
      reviewedBy:     formData.reviewedBy     === "none" ? "" : formData.reviewedBy,
      approvedBy:     formData.approvedBy     === "none" ? "" : formData.approvedBy,
      signedOffBy:    formData.signedOffBy    === "none" ? "" : formData.signedOffBy,
      insurerClub:    formData.insurerClub    === "none" ? "" : formData.insurerClub,
    };

    if (isV2) {
      const rel = relatedToOf(record);
      record.insuranceCategory = rel;
      // Related Vessel is always one filled field; Fixture insurances with a voyage take it (and the dates) from the voyage.
      record.vessel = vesselOf(record);
      if (hasVoyage(record)) { record.policyStartDate = ""; record.policyEndDate = ""; }
      if (rel !== "Fixture") { record.plannedStartDate = ""; record.plannedEndDate = ""; }
      if (!record.insuranceOwner) record.insuranceOwner = CURRENT_USER;
      // The Notes tab and the History are kept on the insurance itself.
      const existing = allPolicies.find((p) => p.id === record.id);
      record.notes = existing?.notes ?? [];
      record.history = existing?.history ?? [
        { id: Math.random().toString(36).slice(2, 9), user: CURRENT_USER, at: nowStamp(), type: "Created", field: "Insurance created" },
      ];
      record.seq = existing?.seq ?? nextSeq();
      if (existing?.v2Only) record.v2Only = true;
    }

    if (editingId) {
      setPolicies((prev) => prev.map((p) => (p.id === editingId ? record : p)));
    } else {
      setPolicies((prev) => [record, ...prev]);
    }
    setIsSheetOpen(false);
  };

  const coverTypes = isV2
    ? coversFor(relatedToOf(formData))
    : formData.insuranceCategory !== "none"
      ? TYPE_OF_COVER_BY_CATEGORY[formData.insuranceCategory] ?? []
      : [];

  const statusOptions = isV2 ? INSURANCE_STATUSES_V2 : INSURANCE_STATUSES_V1;

  const isLoH = formData.typeOfCover === "Loss of Hire" || formData.typeOfCover === "Loss of hire (LOH)";

  // Version 2.0 — Financials formulas (COEMS-21212 rebuild), sourced from the client's
  // "Vessel Insurance Overview" workbook. Mirrors that sheet's cell formulas 1:1.
  // H&M Sum Insured is the same value as the common Sum Insured field (client follow-up
  // reused the Deductible/PA Deductible precedent) — there's no separate hmSumInsured field.
  const hmSumInsured = formData.sumInsured;
  const hmIvTotal = formData.hmIvTotal ?? 0;
  const calcHmPremium = Math.round(hmSumInsured * (formData.hmRate ?? 0) / 100); // AM7 = ROUND(Q7*AK7,0)
  const calcHmPremiumNetOfUpb = calcHmPremium - (formData.hmUpfrontPerformanceBonus ?? 0); // AO7 = AM7-AN7
  const calcHmTax = Math.round(calcHmPremiumNetOfUpb * (formData.taxRate ?? 0) / 100 * 100) / 100; // AQ7 = ROUND(AO7*AP7,2)
  const calcIvPremium = Math.round(hmIvTotal * (formData.hmIvRate ?? 0) / 100); // AR7 = ROUND(V7*AL7,0)
  const calcIvTax = Math.round(calcIvPremium * (formData.taxRate ?? 0) / 100 * 100) / 100; // AT7 = ROUND(AR7*AS7,2)
  const calcHmTotalNetPremium = calcHmPremiumNetOfUpb + calcIvPremium; // AU7 = AO7+AR7
  const calcHmTotalGrossPremiumInclTax = calcHmTotalNetPremium + calcHmTax + calcIvTax; // AV7 = AU7+AQ7+AT7

  const calcLohSumInsured = 180 * (formData.dailyIndemnity ?? 0); // BS7 = 180*BQ7
  const calcLohPremium = Math.round(calcLohSumInsured * (formData.lohRateNew ?? 0) / 100); // CA7 = ROUND(BS7*BZ7,0)
  const calcLohTax = Math.round(calcLohPremium * (formData.taxRate ?? 0) / 100 * 100) / 100; // CC7 = ROUND(CA7*CB7,2)
  const calcLohTotalGrossPremiumInclTax = calcLohPremium + calcLohTax; // CD7 = CA7+CC7

  const calcWarHm = hmSumInsured; // CO7 = Q7 (mirror)
  const calcWarIv = hmIvTotal; // CP7 = V7 (mirror)
  // War TSI (= War H&M + War IV = Sum Insured + IV Total) is not displayed separately —
  // it's identical to the common Total Sum Insured (TSI) field whenever War Risk is the
  // active cover, same duplicate the source workbook itself has (CQ7 = CO7+CP7 = W7).

  const calcPiNetPremium = Math.round((formData.piGrossPremiumInclRi ?? 0) * 0.9); // DQ7 = ROUND(DM7*0.9,0)
  const calcPiOgdPb = (formData.piGrossPremiumInclRi ?? 0) - calcPiNetPremium; // DP7 = DM7-DQ7
  const calcPiTax = Math.round(calcPiNetPremium * (formData.taxRate ?? 0) / 100 * 100) / 100; // DS7 = ROUND(DQ7*DR7,2)
  const calcPiTotalPremiumInclTax = calcPiNetPremium + calcPiTax; // DU7 = DQ7+DS7 (+DT7 London variant, not modeled)

  const calcFddTax = Math.round((formData.fddPremium ?? 0) * (formData.taxRate ?? 0) / 100 * 100) / 100; // DY7 = ROUND(DW7*DX7,2)
  const calcFddTotalGrossPremiumInclTax = (formData.fddPremium ?? 0) + calcFddTax; // DZ7 = DW7+DY7

  const calcSdPremium = Math.round((formData.sdDailyEnteredSum ?? 0) * (formData.sdRate ?? 0) * 100) / 100; // GM7 = ROUND(GK7*GL7,2)
  const calcSdUpfrontNcb = Math.round(calcSdPremium * 0.1 * 100) / 100; // GA7 = ROUND(FZ7*10%,2)
  const calcSdPremiumNetOfNcb = calcSdPremium - calcSdUpfrontNcb; // GB7 = FZ7-GA7
  const calcSdTax = Math.round(calcSdPremiumNetOfNcb * (formData.taxRate ?? 0) / 100 * 100) / 100; // GD7 = ROUND(GB7*GC7,2)
  const calcSdPremiumInclTax = calcSdPremiumNetOfNcb + calcSdTax; // GE7 = GB7+GD7

  const calcCostExtendedCoversInclTax = Math.round((formData.costExtendedCoversExclTax ?? 0) * 1.19 * 100) / 100; // HE7 = ROUND(HD7*119%,2)
  // The 19% uplift baked into Cost of Extended Covers Incl. Tax IS this cover's tax amount —
  // there's no separate "Tax (Extended Covers)" field, so it feeds the common Tax Amount /
  // Total Premium Incl. Tax rollups directly (previously missing, so those two fields showed
  // 0 for CCC/ECL/ECC records instead of the real figure).
  const calcExtTax = calcCostExtendedCoversInclTax - (formData.costExtendedCoversExclTax ?? 0);

  // Version 2.0 — which Financials group(s) are enabled for the selected Type of Cover
  // (client demo follow-up, COEMS-21212). War Risk / EWRI unlock BOTH "war" and "hm" —
  // the War H&M/IV/TSI mirror needs the H&M+IV group's Sum Insured fields to be editable
  // to have anything real to read from.
  const activeFinancialsGroups = TYPE_OF_COVER_TO_FINANCIALS_GROUP[formData.typeOfCover] ?? [];

  // The "primary" group drives the common-field fallback logic below — for War Risk
  // that's "war" itself, not the "hm" group unlocked alongside it, since H&M+IV's own
  // Premium/Tax figures belong to a different policy, not this War Risk record's actual
  // premium (client follow-up: enabling H&M+IV must not make the common Tax/Total
  // fields think War Risk already has its own tax/total breakdown).
  const primaryFinancialsGroup = activeFinancialsGroups[0] ?? null;

  // The common Total Sum Insured (TSI) / Tax Amount / Total Premium Incl. Tax fields are
  // always shown (client follow-up: constant fields, never hidden) but switch between a
  // calculated rollup and manual entry depending on whether the active Type of Cover's
  // fields already model the equivalent. War Risk has no Tax/Total fields in the source
  // workbook at all, so it still needs manual entry despite having fields shown;
  // P&I/Strike & Delay/Extended Covers have no Sum Insured concept, so TSI still falls
  // back to manual for them.
  const groupHasOwnSumInsured = primaryFinancialsGroup !== null && ["hm", "war", "loh"].includes(primaryFinancialsGroup);
  const groupHasOwnTaxAndTotal = primaryFinancialsGroup !== null && ["hm", "loh", "pi", "sd", "ext"].includes(primaryFinancialsGroup);
  const calcTsi = hmSumInsured + hmIvTotal; // W7 = Q7+V7
  const calcTaxAmount = calcHmTax + calcIvTax + calcLohTax + calcPiTax + calcFddTax + calcSdTax + calcExtTax;
  const calcTotalPremiumInclTax = calcHmTotalGrossPremiumInclTax + calcLohTotalGrossPremiumInclTax + calcPiTotalPremiumInclTax + calcFddTotalGrossPremiumInclTax + calcSdPremiumInclTax + calcCostExtendedCoversInclTax; // GV7

  // ── v2.0 listing columns per group button (COEMS-26475 criterion 3) ──────────
  type ColId = "id" | "no" | "status" | "relatedTo" | "vessel" | "fixture" | "cover" | "insurer" | "from" | "to" | "notif" | "owner";
  const COLUMN_TITLES: Record<ColId, string> = {
    id: "ID", no: "Insurance No.", status: "Status", relatedTo: "Related To", vessel: "Vessel",
    fixture: "Fixture / Scope", cover: "Type of Cover", insurer: "Insurer / Club",
    from: "Effective From", to: "Valid Through", notif: "Date of Notification to Broker", owner: "Document Owner",
  };
  const GROUP_COLUMNS: Record<typeof group, ColId[]> = {
    "All": ["id", "no", "status", "relatedTo", "vessel", "fixture", "cover", "insurer", "from", "to"],
    "Related to Fixture": ["id", "no", "status", "vessel", "fixture", "cover", "insurer", "from", "to"],
    "Related to Vessel": ["id", "no", "vessel", "fixture", "cover", "insurer", "from", "to", "status", "notif"],
    "Entity Related": ["id", "no", "status", "cover", "insurer", "from", "to", "owner"],
  };
  const renderV2Cell = (p: InsuranceRecord, col: ColId) => {
    const d = effDates({ ...p, insuranceCategory: relatedToOf(p) });
    const dash = <span className="text-gray-400">—</span>;
    switch (col) {
      case "id": return <span className="text-gray-500">{p.seq}</span>;
      case "no": return <span className="font-medium text-blue-600 group-hover:underline">{formatInsuranceNo(p.policyNo, true)}</span>;
      case "status": return (
        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${STATUS_STYLES[p.insuranceStatus] ?? "bg-gray-100 text-gray-700"}`}>{p.insuranceStatus || "—"}</span>
      );
      case "relatedTo": return <span className="text-gray-700">{relatedToOf(p) || "—"}</span>;
      case "vessel": return vesselOf({ ...p, insuranceCategory: relatedToOf(p) }) || dash;
      case "fixture": return relatedToOf(p) === "Entity" || p.fixture === "none" ? dash : (p.fixture || dash);
      case "cover": return coverV2(p.typeOfCover) || dash;
      case "insurer": return <span className="font-medium text-gray-700">{p.insurerClub || "—"}</span>;
      case "from": return <DateText shown={d.from} />;
      case "to": return <DateText shown={d.to} />;
      case "notif": return p.dateOfNotificationToBroker ? fmtDate(p.dateOfNotificationToBroker) : dash;
      case "owner": return p.documentOwner || dash;
    }
  };
  const v2Columns = GROUP_COLUMNS[group];
  const allVisibleSelected = filtered.length > 0 && filtered.every((p) => selectedIds.includes(p.id));

  // ── Render ─────────────────────────────────────────────────────────────────

  // Today's generic Financials section: v1.0 as before, and in v2.0 only for CGL and Extended Crew Cover (COEMS-26474 criterion 26)
  const legacyFinancialsJsx = (
              <div>
                <SectionHeader>Financials</SectionHeader>

                <SubHeader>Coverage Values</SubHeader>
                <div className="grid grid-cols-3 gap-4 mb-6">
                  <div className="space-y-2">
                    <Label>Currency</Label>
                    <Select value={formData.currency} onValueChange={(v) => updateField("currency", v)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="USD">USD</SelectItem>
                        <SelectItem value="EUR">EUR</SelectItem>
                        <SelectItem value="GBP">GBP</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Common to both versions — the only Sum Insured field. Used directly as the H&M+IV
                      formulas' insured value (H&M Premium, TSI, War H&M mirror) when H&M/IV/War is the
                      active Type of Cover; otherwise it's just a plain constant field, same as Deductible
                      (client follow-up: constant fields, same validation as before, no hiding). */}
                  <CurrencyInput label="Sum Insured" value={formData.sumInsured} onChange={(v) => updateField("sumInsured", v)} currency={formData.currency} mandatory={!isV2} />
                  {/* Always shown (client follow-up: constant, not hidden). Calculated when the active Type of
                      Cover's fields already model Sum Insured (H&M+IV, War, LoH); manual entry otherwise
                      (P&I, Strike & Delay, Extended Covers, or no Type of Cover selected). */}
                  {isV2 && groupHasOwnSumInsured ? (
                    <CalculatedField label="Total Sum Insured (TSI)" value={calcTsi} currency={formData.currency} formula="= Sum Insured + IV Total" />
                  ) : (
                    <CurrencyInput label="Total Sum Insured (TSI)" value={formData.totalSumInsured} onChange={(v) => updateField("totalSumInsured", v)} currency={formData.currency} />
                  )}
                  {/* Common to both versions — the only Deductible field. PA Deductible was removed from
                      the Hull & Machinery + Increased Value group to avoid the two duplicating each other
                      (client follow-up). Same mandatory validation in both versions. */}
                  <CurrencyInput label="Deductible" value={formData.deductible} onChange={(v) => updateField("deductible", v)} currency={formData.currency} mandatory={!isV2} />

                  <div className="space-y-2">
                    <Label className="flex items-center gap-1">
                      Daily Indemnity (LoH)
                      {isLoH && <span className="text-red-500">*</span>}
                    </Label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-gray-400 font-medium select-none">{formData.currency}</span>
                      <Input
                        type="number" min={0}
                        value={formData.dailyIndemnity || ""}
                        onChange={(e) => updateField("dailyIndemnity", Number(e.target.value))}
                        className="pl-11"
                        placeholder="e.g. 22000"
                      />
                    </div>
                    {isLoH && !formData.dailyIndemnity && (
                      <p className="text-[10px] text-amber-500">Required for LoH cover</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label className="flex items-center gap-1">
                      Basis / Terms
                      {isLoH && <span className="text-[10px] font-normal text-gray-400 ml-1">(LoH)</span>}
                    </Label>
                    <input
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                      value={formData.basisTerms}
                      onChange={(e) => updateField("basisTerms", e.target.value)}
                      placeholder="e.g. 14/180/180"
                    />
                  </div>
                </div>

                <SubHeader>Premium Details</SubHeader>
                <div className="grid grid-cols-2 gap-4">
                  {/* Common to both versions — always shown regardless of Type of Cover, same as Tax Rate (%) (client follow-up: constant fields, not conditional) */}
                  <PercentInput label="Premium Rate (%)" value={formData.premiumRate} onChange={(v) => updateField("premiumRate", v)} placeholder="e.g. 0.181992" />
                  <CurrencyInput label="Annual Premium" value={formData.annualPremium} onChange={(v) => updateField("annualPremium", v)} currency={formData.currency} />
                  <PercentInput label="Tax Rate (%)" value={formData.taxRate} onChange={(v) => updateField("taxRate", v)} placeholder="e.g. 3" />
                  {/* Always shown (client follow-up: constant, not hidden). Calculated when the active Type of Cover's
                      fields already have their own Tax breakdown (H&M+IV, LoH, P&I, Strike & Delay, Extended Covers);
                      manual entry for War Risk (no Tax/Total in the source workbook) or no Type of Cover selected. */}
                  {isV2 && groupHasOwnTaxAndTotal ? (
                    <CalculatedField label="Tax Amount" value={calcTaxAmount} currency={formData.currency} formula="= sum of the active Type of Cover's Tax field(s)" />
                  ) : (
                    <CurrencyInput label="Tax Amount" value={formData.taxAmount} onChange={(v) => updateField("taxAmount", v)} currency={formData.currency} />
                  )}
                  <div className="col-span-2">
                    {isV2 && groupHasOwnTaxAndTotal ? (
                      <CalculatedField label="Total Premium Incl. Tax" value={calcTotalPremiumInclTax} currency={formData.currency} formula="= sum of the active Type of Cover's Total field(s)" />
                    ) : (
                      <CurrencyInput label="Total Premium Incl. Tax" value={formData.totalPremiumInclTax} onChange={(v) => updateField("totalPremiumInclTax", v)} currency={formData.currency} />
                    )}
                  </div>

                  {/* Version 2.0 — dynamic per-cover-type fields (COEMS-21212, client follow-up: no
                      grouping/collapsible UI — the fields for the selected Type of Cover simply appear
                      here, directly under Premium Details. The 6-way grouping still exists in the code
                      to decide WHICH fields to show for a given Type of Cover (reusing the same mapping
                      as before); it's just no longer a visible accordion. */}
                  {isV2 && activeFinancialsGroups.includes("hm") && (<>
                    {primaryFinancialsGroup === "war" && (
                      <p className="col-span-2 text-xs text-gray-400 italic -mb-2">
                        War Risk premium is calculated from Sum Insured / IV Total above. Hull &amp; Machinery / Increased Value fields below are that cover's own details.
                      </p>
                    )}
                    <CurrencyInput label="Disbursements" value={formData.hmDisbursements ?? 0} onChange={(v) => updateField("hmDisbursements", v)} currency={formData.currency} />
                    <CurrencyInput label="Freight Total Loss" value={formData.hmFreightTotalLoss ?? 0} onChange={(v) => updateField("hmFreightTotalLoss", v)} currency={formData.currency} />
                    <CurrencyInput label="Equipment (H&M)" value={formData.hmEquipment ?? 0} onChange={(v) => updateField("hmEquipment", v)} currency={formData.currency} />
                    <CurrencyInput label="Freight All Risks" value={formData.hmFreightAllRisks ?? 0} onChange={(v) => updateField("hmFreightAllRisks", v)} currency={formData.currency} />
                    <CurrencyInput label="IV Total" value={formData.hmIvTotal ?? 0} onChange={(v) => updateField("hmIvTotal", v)} currency={formData.currency} />
                    <CurrencyInput label="AMD" value={formData.hmAmd ?? 0} onChange={(v) => updateField("hmAmd", v)} currency={formData.currency} />
                    <div className="space-y-2">
                      <Label>Leading H&M Underwriter</Label>
                      <input className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2" value={formData.hmLeadingHmUnderwriter ?? ""} onChange={(e) => updateField("hmLeadingHmUnderwriter", e.target.value)} placeholder="e.g. Gard M&E" />
                    </div>
                    <div className="space-y-2">
                      <Label>Leading IV Underwriter</Label>
                      <input className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2" value={formData.hmLeadingIvUnderwriter ?? ""} onChange={(e) => updateField("hmLeadingIvUnderwriter", e.target.value)} placeholder="e.g. Gard M&E" />
                    </div>
                    <PercentInput label="H&M Rate (%)" value={formData.hmRate ?? 0} onChange={(v) => updateField("hmRate", v)} />
                    <PercentInput label="IV Rate (%)" value={formData.hmIvRate ?? 0} onChange={(v) => updateField("hmIvRate", v)} />
                    <CalculatedField label="H&M Premium" value={calcHmPremium} currency={formData.currency} formula="= ROUND(Sum Insured × H&M Rate %, 0)" />
                    <CurrencyInput label="Upfront Performance Bonus (PB/CC)" value={formData.hmUpfrontPerformanceBonus ?? 0} onChange={(v) => updateField("hmUpfrontPerformanceBonus", v)} currency={formData.currency} />
                    <CalculatedField label="H&M Premium Net of Upfront Performance Bonus" value={calcHmPremiumNetOfUpb} currency={formData.currency} formula="= H&M Premium − Upfront Performance Bonus (PB/CC)" />
                    <CalculatedField label="IV Premium" value={calcIvPremium} currency={formData.currency} formula="= ROUND(IV Total × IV Rate %, 0)" />
                    <CalculatedField label="Tax H&M" value={calcHmTax} currency={formData.currency} formula="= ROUND(H&M Premium Net of Upfront Performance Bonus × Tax Rate %, 2)" />
                    <CalculatedField label="Tax IV" value={calcIvTax} currency={formData.currency} formula="= ROUND(IV Premium × Tax Rate %, 2)" />
                    <CalculatedField label="Total Net Premium (H&M+IV)" value={calcHmTotalNetPremium} currency={formData.currency} formula="= H&M Premium Net of Upfront Performance Bonus + IV Premium" />
                    {/* Total Gross Premium Incl. Tax (H&M+IV) is not shown separately — it's identical to
                        the common Total Premium Incl. Tax field whenever H&M/IV is the only active cover. */}
                  </>)}

                  {isV2 && activeFinancialsGroups.includes("loh") && (<>
                    <CalculatedField label="LoH Sum Insured" value={calcLohSumInsured} currency={formData.currency} formula="= 180 × Daily Indemnity (LoH)" />
                    <div className="space-y-2">
                      <Label>LoH Leading Underwriter</Label>
                      <input className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2" value={formData.lohLeadingUnderwriter ?? ""} onChange={(e) => updateField("lohLeadingUnderwriter", e.target.value)} placeholder="e.g. Gard M&E" />
                    </div>
                    <PercentInput label="LoH Rate (%)" value={formData.lohRateNew ?? 0} onChange={(v) => updateField("lohRateNew", v)} />
                    <CalculatedField label="LoH Premium" value={calcLohPremium} currency={formData.currency} formula="= ROUND(LoH Sum Insured × LoH Rate %, 0)" />
                    {/* Tax (LoH) and Total Gross Premium Incl. Tax (LoH) are not shown separately — Loss of
                        Hire is the only contributor when it's the active cover, so they're identical to the
                        common Tax Amount / Total Premium Incl. Tax fields. */}
                  </>)}

                  {isV2 && activeFinancialsGroups.includes("war") && (<>
                    {/* War H&M / War IV mirror Sum Insured / IV Total 1:1 in the source workbook. War TSI
                        (their sum) is not shown separately — it's identical to the common Total Sum
                        Insured (TSI) field whenever War Risk is the active cover. */}
                    <CalculatedField label="War H&M (sum)" value={calcWarHm} currency={formData.currency} formula="= Sum Insured (mirror)" />
                    <CalculatedField label="War IV (sum)" value={calcWarIv} currency={formData.currency} formula="= IV Total (mirror)" />
                    <div className="space-y-2">
                      <Label>War-Leading Underwriter</Label>
                      <input className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2" value={formData.warLeadingUnderwriter ?? ""} onChange={(e) => updateField("warLeadingUnderwriter", e.target.value)} placeholder="e.g. NHC" />
                    </div>
                    <PercentInput label="War Rate (%)" value={formData.warRate ?? 0} onChange={(v) => updateField("warRate", v)} />
                    <CurrencyInput label="War LoH Daily" value={formData.warLohDaily ?? 0} onChange={(v) => updateField("warLohDaily", v)} currency={formData.currency} />
                    <div className="space-y-2">
                      <Label>War LoH Basis</Label>
                      <Input type="number" min={0} value={formData.warLohBasis ?? 0} onChange={(e) => updateField("warLohBasis", Number(e.target.value))} />
                    </div>
                    <CurrencyInput label="War LoH TSI" value={formData.warLohTsi ?? 0} onChange={(v) => updateField("warLohTsi", v)} currency={formData.currency} />
                  </>)}

                  {isV2 && activeFinancialsGroups.includes("pi") && (<>
                    <div className="space-y-2">
                      <Label>P&I Club</Label>
                      <input className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2" value={formData.piClub ?? ""} onChange={(e) => updateField("piClub", e.target.value)} placeholder="e.g. Gard" />
                    </div>
                    <CurrencyInput label="Gross Premium P&I Incl. R/I" value={formData.piGrossPremiumInclRi ?? 0} onChange={(v) => updateField("piGrossPremiumInclRi", v)} currency={formData.currency} />
                    {/* No Gross Tonnage (GT) field exists on the Insurance record yet, so this stays manual — flagged for follow-up */}
                    <CurrencyInput label="Rate per GT Incl. R/I" value={formData.piRatePerGtInclRi ?? 0} onChange={(v) => updateField("piRatePerGtInclRi", v)} currency={formData.currency} />
                    <CurrencyInput label="R/I (Reinsurance) Alone" value={formData.piRiAlone ?? 0} onChange={(v) => updateField("piRiAlone", v)} currency={formData.currency} />
                    <CalculatedField label="10% OGD (Gard) / 10% PB (London)" value={calcPiOgdPb} currency={formData.currency} formula="= Gross Premium P&I Incl. R/I − Net Premium P&I" />
                    <CalculatedField label="Net Premium P&I" value={calcPiNetPremium} currency={formData.currency} formula="= ROUND(Gross Premium P&I Incl. R/I × 0.9, 0)" />
                    <CalculatedField label="Tax (P&I)" value={calcPiTax} currency={formData.currency} formula="= ROUND(Net Premium P&I × Tax Rate %, 2)" />
                    <CalculatedField label="Total Premium Incl. Tax (P&I)" value={calcPiTotalPremiumInclTax} currency={formData.currency} formula="= Net Premium P&I + Tax (P&I)" />
                    <CurrencyInput label="FD&D" value={formData.fdd ?? 0} onChange={(v) => updateField("fdd", v)} currency={formData.currency} />
                    <CurrencyInput label="Premium FD&D" value={formData.fddPremium ?? 0} onChange={(v) => updateField("fddPremium", v)} currency={formData.currency} />
                    <CalculatedField label="Tax (FD&D)" value={calcFddTax} currency={formData.currency} formula="= ROUND(Premium FD&D × Tax Rate %, 2)" />
                    <CalculatedField label="Total (FD&D) - Total Gross Premium Incl. Tax" value={calcFddTotalGrossPremiumInclTax} currency={formData.currency} formula="= Premium FD&D + Tax (FD&D)" />
                    <CurrencyInput label="C/L P&I" value={formData.clPi ?? 0} onChange={(v) => updateField("clPi", v)} currency={formData.currency} />
                    <CurrencyInput label="Premium TCL P&I" value={formData.clPiPremium ?? 0} onChange={(v) => updateField("clPiPremium", v)} currency={formData.currency} />
                    <CurrencyInput label="C/L FD&D" value={formData.clFdd ?? 0} onChange={(v) => updateField("clFdd", v)} currency={formData.currency} />
                    <CurrencyInput label="Premium TCL FD&D" value={formData.clFddPremium ?? 0} onChange={(v) => updateField("clFddPremium", v)} currency={formData.currency} />
                  </>)}

                  {isV2 && activeFinancialsGroups.includes("sd") && (<>
                    <div className="space-y-2">
                      <Label>Insurer (Strike and Delay)</Label>
                      <input className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2" value={formData.sdInsurer ?? ""} onChange={(e) => updateField("sdInsurer", e.target.value)} placeholder="e.g. NorthStandard" />
                    </div>
                    <CurrencyInput label="Daily Entered Sum" value={formData.sdDailyEnteredSum ?? 0} onChange={(v) => updateField("sdDailyEnteredSum", v)} currency={formData.currency} />
                    <CurrencyInput label="Rate (Strike and Delay)" value={formData.sdRate ?? 0} onChange={(v) => updateField("sdRate", v)} currency={formData.currency} />
                    <CalculatedField label="Premium (Strike and Delay)" value={calcSdPremium} currency={formData.currency} formula="= ROUND(Daily Entered Sum × Rate (Strike and Delay), 2)" />
                    <CalculatedField label="Upfront NCB 10%" value={calcSdUpfrontNcb} currency={formData.currency} formula="= ROUND(Premium (Strike and Delay) × 10%, 2)" />
                    <CalculatedField label="Premium Net of NCB" value={calcSdPremiumNetOfNcb} currency={formData.currency} formula="= Premium (Strike and Delay) − Upfront NCB 10%" />
                    {/* Tax (Strike and Delay) and Premium Incl. Tax (Strike and Delay) are not shown
                        separately — Strike and Delay is the only contributor when it's the active cover, so
                        they're identical to the common Tax Amount / Total Premium Incl. Tax fields. */}
                  </>)}

                  {/* Replaces the old "Total insurance costs (rollup)" fields — those summed across all
                      6 groups, which only made sense in the source Excel where one sheet tracks a
                      vessel's entire multi-cover-type program side by side. Here one record = one Type
                      of Cover, so a cross-group sum is meaningless; only the ECL/CCC/ECC cost figure
                      (never a sum of other groups) carries over. */}
                  {isV2 && activeFinancialsGroups.includes("ext") && (<>
                    {/* References an external, non-vessel workbook in the source sheet — cannot be derived here, stays manual */}
                    <CurrencyInput label="Cost of Extended Covers (ECL/CCC), Excl. Tax" value={formData.costExtendedCoversExclTax ?? 0} onChange={(v) => updateField("costExtendedCoversExclTax", v)} currency={formData.currency} />
                    {/* Cost of Extended Covers (ECL/CCC), Incl. Tax is not shown separately — Extended Covers
                        is the only contributor when it's the active cover, so it's identical to the common
                        Total Premium Incl. Tax field. */}
                  </>)}
                </div>
              </div>
  );

  return (
    <div className="flex flex-col h-full bg-[#f8f9fa]">

      {/* ── Top Header Bar ──────────────────────────────────────────────────── */}
      <header className="bg-white border-b border-gray-200 shadow-sm z-10">
        <div className="flex items-center justify-end h-14 px-5">
          <div className="flex items-center gap-4">
            <span className="text-[13px] text-gray-600">USER_ID: 001 | Chennai, Kollam...</span>
            <button className="p-1.5 hover:bg-gray-100 rounded transition-colors">
              <Bell className="size-5 text-gray-600" />
            </button>
            <button className="p-1.5 hover:bg-gray-100 rounded transition-colors">
              <Menu className="size-5 text-gray-600" />
            </button>
          </div>
        </div>
      </header>

      {/* ── Action Bar ──────────────────────────────────────────────────────── */}
      <div className="bg-white border-b border-gray-200 z-10">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">

          {/* Left */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-[18px] text-gray-400" />
              <Input
                type="text"
                placeholder="Search insurance..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 h-9 bg-[#f5f5f5] border-0 text-[13px] placeholder:text-gray-400 focus-visible:ring-1 focus-visible:ring-blue-500"
              />
            </div>

            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className={cn(
                    "h-9 gap-2 text-[13px] font-normal border-gray-300 hover:bg-gray-50 bg-white px-3",
                    activeFilterCount > 0 && "bg-blue-50 border-blue-200 text-blue-700"
                  )}
                >
                  <SlidersHorizontal className="size-4" />
                  Filters
                  {activeFilterCount > 0 && (
                    <span className="ml-1 bg-blue-600 text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
                      {activeFilterCount}
                    </span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[300px] p-4" align="start">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="font-medium text-sm">Filter Insurance</h4>
                  {activeFilterCount > 0 && (
                    <Button variant="ghost" size="sm"
                      className="h-auto p-0 text-[11px] text-red-500 hover:text-red-600 hover:bg-transparent"
                      onClick={() => setFilters({ category: "none", status: "none", vessel: "none", biannualDeclaration: [], intendedVessel: [] })}
                    >Clear All</Button>
                  )}
                </div>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label className="text-xs">{isV2 ? "Related To" : "Insurance Category"}</Label>
                    <Select value={filters.category} onValueChange={(v) => setFilters((f) => ({ ...f, category: v }))}>
                      <SelectTrigger className="h-8 text-xs"><SelectValue placeholder={isV2 ? "All" : "All Categories"} /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">{isV2 ? "All" : "All Categories"}</SelectItem>
                        {(isV2 ? ["Fixture", "Vessel", "Entity"] : INSURANCE_CATEGORIES).map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs">Status</Label>
                    <Select value={filters.status} onValueChange={(v) => setFilters((f) => ({ ...f, status: v }))}>
                      <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="All Statuses" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">All Statuses</SelectItem>
                        {statusOptions.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>

                  {isV2 && (
                  <div className="space-y-2">
                    <Label className="text-xs">Bi-annual Declaration to Broker</Label>
                    <div className="space-y-1.5">
                      {["Yes", "No"].map((opt) => (
                        <label key={opt} className="flex items-center gap-2 text-xs text-gray-700 cursor-pointer select-none">
                          <Checkbox
                            checked={filters.biannualDeclaration.includes(opt)}
                            onCheckedChange={(checked) =>
                              setFilters((f) => ({
                                ...f,
                                biannualDeclaration: checked
                                  ? [...f.biannualDeclaration, opt]
                                  : f.biannualDeclaration.filter((x) => x !== opt),
                              }))
                            }
                          />
                          {opt}
                        </label>
                      ))}
                    </div>
                  </div>
                  )}

                  {/* Intended Vessel was removed in v2.0 (COEMS-26472) */}
                  {false && (
                  <div className="space-y-2">
                    <Label className="text-xs">Intended Vessel</Label>
                    <Input
                      value={intendedVesselFilterSearch}
                      onChange={(e) => setIntendedVesselFilterSearch(e.target.value)}
                      placeholder="Search vessels..."
                      className="h-8 text-xs"
                    />
                    <div className="space-y-1.5 max-h-32 overflow-y-auto">
                      {VESSELS.filter((v) => v.toLowerCase().includes(intendedVesselFilterSearch.toLowerCase())).map((v) => (
                        <label key={v} className="flex items-center gap-2 text-xs text-gray-700 cursor-pointer select-none">
                          <Checkbox
                            checked={filters.intendedVessel.includes(v)}
                            onCheckedChange={(checked) =>
                              setFilters((f) => ({
                                ...f,
                                intendedVessel: checked
                                  ? [...f.intendedVessel, v]
                                  : f.intendedVessel.filter((x) => x !== v),
                              }))
                            }
                          />
                          {v}
                        </label>
                      ))}
                    </div>
                  </div>
                  )}
                </div>
              </PopoverContent>
            </Popover>

            <div className="flex bg-white rounded-md border border-gray-200 overflow-hidden shadow-sm h-9">
              {["All", ...statusOptions].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setFilters((f) => ({ ...f, status: tab === "All" ? "none" : tab }))}
                  className={`px-3 py-1.5 text-[12px] font-medium transition-colors whitespace-nowrap h-full ${
                    (filters.status === "none" && tab === "All") || filters.status === tab
                      ? "bg-gray-100 text-gray-900"
                      : "text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {/* v2.0 (COEMS-26475) — group button: All / Related to Fixture / Related to Vessel / Entity Related */}
            {isV2 && (
            <div className="flex bg-white rounded-md border border-gray-200 overflow-hidden shadow-sm h-9" role="group" aria-label="Insurance group">
              {(["All", "Related to Fixture", "Related to Vessel", "Entity Related"] as const).map((g) => (
                <button
                  key={g}
                  onClick={() => setGroup(g)}
                  className={`px-3 py-1.5 text-[12px] font-medium transition-colors whitespace-nowrap h-full ${
                    group === g ? "bg-blue-50 text-blue-700" : "text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button size="sm" className="h-9 gap-2 bg-blue-600 hover:bg-blue-700 text-white" onClick={handleOpenAdd}>
              <Plus className="size-4" />
              New Insurance
            </Button>
            {/* v2.0 (COEMS-26471) — kebab menu of the listing: Duplicate Selected Insurance */}
            {isV2 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon" className="h-9 w-9 border-gray-300 bg-white" aria-label="More actions">
                  <MoreVertical className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem disabled={selectedIds.length === 0} onSelect={() => setDuplicateOpen(true)}>
                  <Copy className="size-4 mr-2" /> Duplicate Selected Insurance
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            )}
          </div>
        </div>
      </div>

      {bannerError && (
        <div className="mx-5 mt-4 flex items-center justify-between rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-800">
          <span>{bannerError}</span>
          <button onClick={() => setBannerError(null)} aria-label="Dismiss"><X className="size-4" /></button>
        </div>
      )}
      {banner && (
        <div className="mx-5 mt-4 flex items-center justify-between rounded-md border border-green-200 bg-green-50 px-4 py-2.5 text-sm text-green-800">
          <span>{banner}</span>
          <button onClick={() => setBanner(null)} aria-label="Dismiss"><X className="size-4" /></button>
        </div>
      )}

      {/* ── Table ───────────────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-auto p-5">
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden h-full flex flex-col">
          {isV2 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[1100px]">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200 text-xs font-medium text-gray-500 uppercase tracking-wider">
                  <th className="px-4 py-3 w-10">
                    <Checkbox
                      aria-label="Select all"
                      checked={allVisibleSelected}
                      onCheckedChange={(c) => setSelectedIds(c ? filtered.map((p) => p.id) : [])}
                    />
                  </th>
                  {v2Columns.map((c) => <th key={c} className="px-4 py-3 whitespace-nowrap">{COLUMN_TITLES[c]}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-[13px]">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={v2Columns.length + 1} className="px-4 py-16 text-center text-gray-500">
                      <div className="flex flex-col items-center justify-center gap-3">
                        <div className="bg-gray-100 p-3 rounded-full"><Shield className="size-6 text-gray-400" /></div>
                        <p className="font-medium text-gray-900">No insurance records found</p>
                        <p className="text-sm text-gray-400">Try another group button, status or search.</p>
                      </div>
                    </td>
                  </tr>
                ) : filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-blue-50/50 transition-colors cursor-pointer group" onClick={() => handleOpenEdit(p)}>
                    <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                      <Checkbox aria-label={`Select ${p.policyNo}`} checked={selectedIds.includes(p.id)} onCheckedChange={() => toggleSelected(p.id)} />
                    </td>
                    {v2Columns.map((c) => <td key={c} className="px-4 py-3 text-gray-600 whitespace-nowrap">{renderV2Cell(p, c)}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[1700px]">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200 text-xs font-medium text-gray-500 uppercase tracking-wider">
                  <th className="px-4 py-3 whitespace-nowrap">Insurance No</th>
                  {!isV2 && <th className="px-4 py-3 whitespace-nowrap">Category</th>}
                  <th className="px-4 py-3 whitespace-nowrap">Type of Cover</th>
                  {isV2 && <th className="px-4 py-3 whitespace-nowrap">Intended Vessel</th>}
                  <th className="px-4 py-3 whitespace-nowrap">Linked Entity</th>
                  <th className="px-4 py-3 whitespace-nowrap">Broker</th>
                  <th className="px-4 py-3 whitespace-nowrap">Insurer / Club</th>
                  <th className="px-4 py-3 whitespace-nowrap">Policy Start</th>
                  <th className="px-4 py-3 whitespace-nowrap">Policy End</th>
                  <th className="px-4 py-3 whitespace-nowrap">Insurance Owner</th>
                  <th className="px-4 py-3 whitespace-nowrap text-right">Sum Insured</th>
                  <th className="px-4 py-3 whitespace-nowrap text-right">Annual Premium</th>
                  <th className="px-4 py-3 whitespace-nowrap">Status</th>
                  {isV2 && <th className="px-4 py-3 whitespace-nowrap">Bi-annual Declaration to Broker</th>}
                  <th className="px-4 py-3 whitespace-nowrap text-center sticky right-0 bg-gray-50">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-[13px]">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={14} className="px-4 py-16 text-center text-gray-500">
                      <div className="flex flex-col items-center justify-center gap-3">
                        <div className="bg-gray-100 p-3 rounded-full">
                          <Shield className="size-6 text-gray-400" />
                        </div>
                        <p className="font-medium text-gray-900">No insurance records found</p>
                        <p className="text-sm text-gray-400">
                          {searchQuery || activeFilterCount > 0
                            ? "Try adjusting your search or filters."
                            : "Click \"New Insurance\" to add the first record."}
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filtered.map((p) => (
                    <tr key={p.id}
                      className="hover:bg-blue-50/50 transition-colors cursor-pointer group"
                      onClick={() => handleOpenEdit(p)}
                    >
                      <td className="px-4 py-3 font-medium text-blue-600 whitespace-nowrap group-hover:underline">{formatInsuranceNo(p.policyNo, isV2)}</td>
                      {!isV2 && (
                      <td className="px-4 py-3 whitespace-nowrap">
                        {p.insuranceCategory ? (
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${CATEGORY_STYLES[p.insuranceCategory] ?? "bg-gray-100 text-gray-600"}`}>
                            {p.insuranceCategory}
                          </span>
                        ) : "—"}
                      </td>
                      )}
                      <td className="px-4 py-3 text-gray-700 whitespace-nowrap">{p.typeOfCover || "—"}</td>
                      {isV2 && <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{p.intendedVessel && p.intendedVessel !== "none" ? p.intendedVessel : "—"}</td>}
                      <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{linkedEntity(p)}</td>
                      <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{p.broker || "—"}</td>
                      <td className="px-4 py-3 text-gray-700 font-medium whitespace-nowrap">{p.insurerClub || "—"}</td>
                      <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{p.policyStartDate || "—"}</td>
                      <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{p.policyEndDate || "—"}</td>
                      <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{p.insuranceOwner || "—"}</td>
                      <td className="px-4 py-3 text-gray-900 font-medium text-right whitespace-nowrap">
                        {p.sumInsured ? `${p.sumInsured.toLocaleString()} ${p.currency}` : "—"}
                      </td>
                      <td className="px-4 py-3 text-gray-700 text-right whitespace-nowrap">
                        {p.annualPremium ? `${p.annualPremium.toLocaleString()} ${p.currency}` : "—"}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${STATUS_STYLES[p.insuranceStatus] ?? "bg-gray-100 text-gray-700"}`}>
                          {p.insuranceStatus || "—"}
                        </span>
                      </td>
                      {isV2 && (
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${p.biannualDeclarationToBroker ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}>
                          {p.biannualDeclarationToBroker ? "Yes" : "No"}
                        </span>
                      </td>
                      )}
                      <td className="px-4 py-3 text-center sticky right-0 bg-white group-hover:bg-blue-50/50 transition-colors">
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-400 hover:text-blue-600">
                          <MoreVertical className="size-4" />
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          )}

          {filtered.length > 0 && (
            <div className="mt-auto border-t border-gray-100 px-4 py-2.5 flex items-center justify-between text-xs text-gray-500 bg-gray-50/60">
              <span>Found <span className="font-medium text-gray-700">{filtered.length}</span> record{filtered.length !== 1 ? "s" : ""}</span>
              <span>{filtered.length} of {policies.length} total</span>
            </div>
          )}
        </div>
      </div>

      {/* ── Create / Edit Sheet ──────────────────────────────────────────────── */}
      {isSheetOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-[49]"
          onClick={() => setIsSheetOpen(false)}
        />
      )}

      <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen} modal={false}>
        <SheetContent
          side="right"
          className="!max-w-none w-full sm:w-[500px] md:w-[600px] lg:w-1/2 flex flex-col h-full overflow-hidden p-0 bg-white"
        >

          {/* ── Fixed header ───────────────────────────────────────────────── */}
          <div className="shrink-0 px-6 pt-6 relative">
            {/* v2.0 — kebab menu of the Edit overlay: View History */}
            {isV2 && editingId && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="absolute right-14 top-5 p-1.5 rounded hover:bg-gray-100 text-gray-500" aria-label="More actions">
                    <MoreVertical className="size-5" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={() => setHistoryOpen(true)}>
                    <HistoryIcon className="size-4 mr-2" /> View History
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            <SheetHeader className="mb-5 space-y-1">
              <SheetTitle className="text-xl font-semibold text-gray-900">
                {editingId ? "Edit Insurance" : "New Insurance"}
              </SheetTitle>
              <SheetDescription className="text-sm text-gray-500">
                {editingId
                  ? "Update insurance details and manage associated records."
                  : "Enter details for the new insurance record."}
              </SheetDescription>
            </SheetHeader>

            {/* Summary strip — edit mode */}
            {editingId && (
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm mb-8">
                <div>
                  <span className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Insurance No</span>
                  <span className="font-semibold text-gray-900">{formatInsuranceNo(formData.policyNo, isV2) || "—"}</span>
                </div>
                {/* v2.0: Category shows Fixture, Vessel or Entity (COEMS-26472 criterion 10) */}
                <div>
                  <span className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Category</span>
                  <span className="font-medium text-gray-900">{formData.insuranceCategory !== "none" ? (isV2 ? relNow : formData.insuranceCategory) : "—"}</span>
                </div>
                <div>
                  <span className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Type of Cover</span>
                  <span className="font-medium text-gray-900">{formData.typeOfCover !== "none" ? formData.typeOfCover : "—"}</span>
                </div>
                <div>
                  <span className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Policy Period</span>
                  {isV2 ? (() => {
                    const d = effDates({ ...formData, insuranceCategory: relNow });
                    return (
                      <span className="font-medium">
                        <DateText shown={d.from} /> <span className="text-gray-400">→</span> <DateText shown={d.to} />
                      </span>
                    );
                  })() : (
                  <span className="font-medium text-gray-900">
                    {formData.policyStartDate && formData.policyEndDate
                      ? `${formData.policyStartDate} → ${formData.policyEndDate}`
                      : "—"}
                  </span>
                  )}
                </div>
                <div>
                  <span className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Status</span>
                  <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${STATUS_STYLES[formData.insuranceStatus] ?? "bg-gray-100 text-gray-800"}`}>
                    {formData.insuranceStatus !== "none" ? formData.insuranceStatus : "Draft"}
                  </span>
                </div>
                <div>
                  <span className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Insurer / Club</span>
                  <span className="font-medium text-gray-900">{formData.insurerClub !== "none" && formData.insurerClub ? formData.insurerClub : "—"}</span>
                </div>
              </div>
            )}

            {/* Tab bar — edit mode */}
            {editingId && (
              <div className="border-b border-gray-200 mt-4">
                <div className="flex space-x-6">
                  {(isV2 ? ["Overview", "Financials", "Legal Review", "Notes"] : ["Overview", "Legal Review"]).map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setActiveOverlayTab(tab)}
                      className={`pb-3 text-[13px] font-medium transition-colors relative ${
                        activeOverlayTab === tab ? "text-gray-900" : "text-gray-500 hover:text-gray-700"
                      }`}
                    >
                      {tab}
                      {activeOverlayTab === tab && (
                        <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#ffd700]" />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* ── Scrollable content ──────────────────────────────────────────── */}
          <div className="flex-1 overflow-y-auto px-6 py-6">

            {(!editingId || activeOverlayTab === "Overview") && (
            <div className="space-y-10">

              {/* ── 1. Cover Details ─────────────────────────────────────────── */}
              <div>
                <SectionHeader>Cover Details</SectionHeader>

                {!isV2 && (<>
                <SubHeader>Category &amp; Entity</SubHeader>
                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div className="space-y-2">
                    <Label>Insurance Category</Label>
                    <Select value={formData.insuranceCategory}
                      onValueChange={(v) => {
                        updateField("insuranceCategory", v);
                        updateField("typeOfCover", "none");
                      }}
                    >
                      <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Select category</SelectItem>
                        {INSURANCE_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>

                  {formData.insuranceCategory === "Fixture" && (
                    <div className="space-y-2">
                      <Label>Fixture</Label>
                      <Select value={formData.fixture} onValueChange={(v) => updateField("fixture", v)}>
                        <SelectTrigger><SelectValue placeholder="Select fixture" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Select fixture</SelectItem>
                          {FIXTURES.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {formData.insuranceCategory === "Vessel" && (
                    <div className="space-y-2">
                      <Label>Vessel</Label>
                      <Select value={formData.vessel} onValueChange={(v) => updateField("vessel", v)}>
                        <SelectTrigger><SelectValue placeholder="Select vessel" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Select vessel</SelectItem>
                          {VESSELS.map((v) => <SelectItem key={v} value={v}>{v}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {formData.insuranceCategory === "Crew" && (
                    <div className="space-y-2">
                      <Label>Crew</Label>
                      <input
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                        value={formData.crew}
                        onChange={(e) => updateField("crew", e.target.value)}
                        placeholder="Crew member(s) or description"
                      />
                    </div>
                  )}
                </div>
                </>)}

                {/* ── Version 2.0 Cover Details (COEMS-26472 criterion 3, COEMS-26471 criterion 3) ── */}
                {isV2 && (
                <div className="grid grid-cols-2 gap-x-4 gap-y-5">
                  {/* Row 1 — Related To | Related Fixture / Scope */}
                  <div className="space-y-2">
                    <Label>Related To <span className="text-red-500">*</span></Label>
                    <Select value={relNow || "none"} onValueChange={handleRelatedToChange}>
                      <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Select</SelectItem>
                        <SelectItem value="Fixture">Fixture</SelectItem>
                        <SelectItem value="Vessel">Vessel</SelectItem>
                        <SelectItem value="Entity">Entity</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {(relNow === "Fixture" || relNow === "Vessel") && !multiVessels ? (
                    <div className="space-y-2">
                      <Label>Related Fixture / Scope {relNow === "Fixture" && <span className="text-red-500">*</span>}</Label>
                      <SearchableSelect value={formData.fixture} onChange={handleFixtureChange} options={FIXTURE_SCOPE_OPTIONS} placeholder="Select fixture or scope" />
                    </div>
                  ) : <div />}

                  {/* Row 2 — Related Vessel (always filled for Fixture and Vessel insurances) */}
                  {(relNow === "Fixture" || relNow === "Vessel") && (<>
                    <div className="space-y-2">
                      <Label>Related Vessel {(relNow === "Vessel" || (formData.fixture && !hasVoyage({ ...formData, insuranceCategory: "Fixture" }) ) || (formData.fixture && hasVoyage({ ...formData, insuranceCategory: "Fixture" }) && !vesselNow)) && <span className="text-red-500">*</span>}</Label>
                      {relNow === "Fixture" ? (
                        !formData.fixture ? (
                          <ReadOnlyText value="" placeholder="Filled from the selected fixture" />
                        ) : vesselOf({ ...formData, insuranceCategory: "Fixture", vessel: "" }) && hasVoyage({ ...formData, insuranceCategory: "Fixture" }) ? (
                          <ReadOnlyText value={vesselNow} />
                        ) : (
                          <SearchableSelect value={formData.vessel === "none" ? "" : formData.vessel} onChange={(v) => updateField("vessel", v)} options={VESSELS} placeholder="Select vessel (the fixture or scope has none)" />
                        )
                      ) : multiVessels ? (
                        <MultiVesselSelect values={vesselList} onChange={setVesselList} options={VESSELS} />
                      ) : (
                        <SearchableSelect value={formData.vessel === "none" ? "" : formData.vessel} onChange={(v) => updateField("vessel", v)} options={VESSELS} placeholder="Select vessel" />
                      )}
                      {relNow === "Vessel" && !editingId && (
                        <label className="flex items-center gap-2 pt-1 text-sm text-gray-700 cursor-pointer select-none">
                          <Checkbox id="createForMultipleVessels" checked={multiVessels} onCheckedChange={(c) => toggleMultiVessels(Boolean(c))} />
                          Create for Multiple Vessels
                        </label>
                      )}
                    </div>
                    <div />
                  </>)}

                  {/* Row 3 — Type of Cover | Broker */}
                  <div className="space-y-2">
                    <Label>Type of Cover <span className="text-red-500">*</span></Label>
                    <Select
                      value={formData.typeOfCover}
                      onValueChange={handleCoverChange}
                    >
                      <SelectTrigger><SelectValue placeholder="Select type of cover" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Select type of cover</SelectItem>
                        {coverTypes.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Broker</Label>
                    <Select value={formData.broker} onValueChange={(v) => updateField("broker", v)}>
                      <SelectTrigger><SelectValue placeholder="Select broker" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Select broker</SelectItem>
                        {BROKERS.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Row 4 — Insurer / Club | Date of Notification to Broker */}
                  <div className="space-y-2">
                    <Label>Insurer / Club <span className="text-red-500">*</span></Label>
                    <Select value={formData.insurerClub} onValueChange={(v) => updateField("insurerClub", v)}>
                      <SelectTrigger><SelectValue placeholder="Select insurer / club" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Select insurer / club</SelectItem>
                        {/* An existing insurance keeps a saved value that is not in the new list (e.g. Gard P&I) */}
                        {(INSURERS_V2.includes(formData.insurerClub) || formData.insurerClub === "none" || !formData.insurerClub
                          ? INSURERS_V2 : [formData.insurerClub, ...INSURERS_V2]).map((i) => <SelectItem key={i} value={i}>{i}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Date of Notification to Broker</Label>
                    <Input type="date" value={formData.dateOfNotificationToBroker} onChange={(e) => updateField("dateOfNotificationToBroker", e.target.value)} />
                  </div>

                  {/* Row 5 — Effective From | Valid Through (always in the same row) */}
                  {(() => {
                    const d = effDates({ ...formData, insuranceCategory: relNow });
                    return (<>
                      <div className="space-y-2">
                        <Label>Effective From</Label>
                        {d.followsVoyage ? <ReadOnlyDate shown={d.from} /> : (
                          <Input type="date" value={formData.policyStartDate} onChange={(e) => updateField("policyStartDate", e.target.value)} />
                        )}
                      </div>
                      <div className="space-y-2">
                        <Label>Valid Through</Label>
                        {d.followsVoyage ? <ReadOnlyDate shown={d.to} /> : (
                          <Input type="date" min={formData.policyStartDate || undefined} value={formData.policyEndDate} onChange={(e) => updateField("policyEndDate", e.target.value)} />
                        )}
                      </div>
                    </>);
                  })()}

                  {/* Row 6 — Planned dates, Fixture insurances only */}
                  {relNow === "Fixture" && (<>
                    <div className="space-y-2">
                      <Label>Planned Start Date</Label>
                      <Input type="date" value={formData.plannedStartDate ?? ""} onChange={(e) => updateField("plannedStartDate", e.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <Label>Planned End Date</Label>
                      <Input type="date" min={formData.plannedStartDate || undefined} value={formData.plannedEndDate ?? ""} onChange={(e) => updateField("plannedEndDate", e.target.value)} />
                    </div>
                  </>)}

                  {/* Row 7 — Bi-annual Declaration to Broker */}
                  <div className="flex items-center gap-2 pt-1">
                    <Checkbox
                      id="biannualDeclarationToBroker"
                      checked={formData.biannualDeclarationToBroker}
                      onCheckedChange={(checked) => updateField("biannualDeclarationToBroker", Boolean(checked))}
                    />
                    <Label htmlFor="biannualDeclarationToBroker" className="cursor-pointer">Bi-annual Declaration to Broker</Label>
                  </div>
                  <div />

                  {/* Row 8 — Renewal Terms */}
                  <div className="space-y-2">
                    <Label>Renewal Terms</Label>
                    <input
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                      value={formData.renewalTerms}
                      onChange={(e) => updateField("renewalTerms", e.target.value)}
                      placeholder="e.g. +3%; as expiry"
                    />
                  </div>
                </div>
                )}
                {!isV2 && (<>
                <SubHeader>Cover &amp; Policy</SubHeader>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Type of Cover</Label>
                    <Select
                      value={formData.typeOfCover}
                      onValueChange={(v) => {
                        if (isV2) {
                          setFormData((prev) => ({ ...prev, typeOfCover: v, ...FINANCIALS_GROUP_FIELD_RESET }));
                        } else {
                          updateField("typeOfCover", v);
                        }
                      }}
                      disabled={!isV2 && formData.insuranceCategory === "none"}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder={!isV2 && formData.insuranceCategory === "none" ? "Select category first" : "Select type of cover"} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Select type of cover</SelectItem>
                        {coverTypes.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    {!isV2 && formData.insuranceCategory === "none" && (
                      <p className="text-xs text-amber-600">Select Insurance Category first to load options.</p>
                    )}
                  </div>

                  {/* Version 2.0 — new, standalone field (Part 6): no relation to Related to/Fixture/Vessel.
                      Hidden when Related to = Vessel, since Select Vessel there already captures the
                      vessel and showing both would be asking the same question twice (client follow-up). */}
                  {isV2 && formData.insuranceCategory !== "Vessel" && (
                  <div className="space-y-2">
                    <Label>Intended Vessel</Label>
                    <Select value={formData.intendedVessel} onValueChange={(v) => updateField("intendedVessel", v)}>
                      <SelectTrigger><SelectValue placeholder="Select vessel" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Select vessel</SelectItem>
                        {VESSELS.map((v) => <SelectItem key={v} value={v}>{v}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  )}

                  {/* Version 1.0 only — removed in v2.0 per client comment (Part 1) */}
                  {!isV2 && (<>
                  <div className="space-y-2">
                    <Label>Insurance Type / Clause Type</Label>
                    <Select value={formData.insuranceTypeClauseType} onValueChange={(v) => updateField("insuranceTypeClauseType", v)}>
                      <SelectTrigger><SelectValue placeholder="Select clause type" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Select clause type</SelectItem>
                        {CLAUSE_TYPES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Policy Number</Label>
                    <input
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                      value={formData.policyNumber}
                      onChange={(e) => updateField("policyNumber", e.target.value)}
                      placeholder="e.g. POL-2026-001"
                    />
                  </div>

                  <div className="space-y-2 col-span-2">
                    <Label>Policy / Cover Reference</Label>
                    <input
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                      value={formData.policyCoverReference}
                      onChange={(e) => updateField("policyCoverReference", e.target.value)}
                      placeholder="e.g. REF-001"
                    />
                  </div>
                  </>)}
                </div>
                </>)}
              </div>

              {/* ── 2. Financials ─────────────────────────────────────────────── */}
              {!isV2 && legacyFinancialsJsx}

              {/* ── 3. Parties ──────────────────────────────────────────────── */}
              <div>
                <SectionHeader>Parties</SectionHeader>

                {/* Version 1.0 only — Broker and Insurer/Club moved up next to Type of Cover in v2.0 (Part 2) */}
                {!isV2 && (<>
                <SubHeader>Broker</SubHeader>
                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div className="space-y-2">
                    <Label>Broker</Label>
                    <Select value={formData.broker} onValueChange={(v) => updateField("broker", v)}>
                      <SelectTrigger><SelectValue placeholder="Select broker" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Select broker</SelectItem>
                        {BROKERS.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Broker Reference Number</Label>
                    <input
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                      value={formData.brokerReferenceNumber}
                      onChange={(e) => updateField("brokerReferenceNumber", e.target.value)}
                      placeholder="e.g. BRK-REF-001"
                    />
                  </div>
                  <div className="space-y-2 col-span-2">
                    <Label>Broker Contact</Label>
                    <input
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                      value={formData.brokerContact}
                      onChange={(e) => updateField("brokerContact", e.target.value)}
                      placeholder="Contact name or email"
                    />
                  </div>
                </div>
                </>)}

                <SubHeader>Insurer</SubHeader>
                <div className="grid grid-cols-2 gap-4">
                  {/* Version 1.0 only — moved up next to Type of Cover in v2.0 (Part 2) */}
                  {!isV2 && (
                  <div className="space-y-2">
                    <Label>Insurer / Club <span className="text-red-500">*</span></Label>
                    <Select value={formData.insurerClub} onValueChange={(v) => updateField("insurerClub", v)}>
                      <SelectTrigger><SelectValue placeholder="Select insurer / club" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Select insurer / club</SelectItem>
                        {INSURERS_CLUBS.map((i) => <SelectItem key={i} value={i}>{i}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  )}
                  {/* Version 1.0 only — removed for v2.0, superseded by per-cover-type Leading H&M/IV/LoH/War Underwriter fields (COEMS-21212 Financials rebuild) */}
                  {!isV2 && (
                  <div className="space-y-2">
                    <Label>Leading Underwriter</Label>
                    <input
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                      value={formData.leadingUnderwriter}
                      onChange={(e) => updateField("leadingUnderwriter", e.target.value)}
                      placeholder="e.g. Gard M&E, NHC"
                    />
                  </div>
                  )}
                  {/* Version 1.0 only — removed in v2.0 per client comment (Part 1) */}
                  {!isV2 && (
                  <div className="space-y-2 col-span-2">
                    <Label>Insurer Contact</Label>
                    <input
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                      value={formData.insurerContact}
                      onChange={(e) => updateField("insurerContact", e.target.value)}
                      placeholder="Contact name or email"
                    />
                  </div>
                  )}
                </div>
              </div>

              {/* ── 4. Workflow & Dates ──────────────────────────────────────── */}
              {!isV2 && (
              <div>
                <SectionHeader>Workflow &amp; Dates</SectionHeader>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Date of Notification to Broker</Label>
                    <Input type="date" value={formData.dateOfNotificationToBroker} onChange={(e) => updateField("dateOfNotificationToBroker", e.target.value)} />
                  </div>
                  {/* Version 1.0 only — Policy Start/End Date moved up next to Type of Cover in v2.0 (Part 2) */}
                  {!isV2 && (<>
                  <div className="space-y-2">
                    <Label>Policy Start Date <span className="text-red-500">*</span></Label>
                    <Input type="date" value={formData.policyStartDate} onChange={(e) => updateField("policyStartDate", e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label>Policy End Date <span className="text-red-500">*</span></Label>
                    <Input type="date" value={formData.policyEndDate} onChange={(e) => updateField("policyEndDate", e.target.value)} />
                  </div>
                  </>)}
                  <div className="space-y-2">
                    <Label>Renewal Terms</Label>
                    <input
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                      value={formData.renewalTerms}
                      onChange={(e) => updateField("renewalTerms", e.target.value)}
                      placeholder="e.g. +3%; as expiry"
                    />
                  </div>
                </div>
              </div>
              )}

              {/* ── 5. General ───────────────────────────────────────────────── */}
              <div>
                <SectionHeader>General</SectionHeader>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Insurance Status <span className="text-red-500">*</span></Label>
                    <Select value={formData.insuranceStatus} onValueChange={(v) => updateField("insuranceStatus", v)}>
                      <SelectTrigger><SelectValue placeholder="Select status" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Select status</SelectItem>
                        {statusOptions.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Created By</Label>
                    <Select value={formData.insuranceOwner} onValueChange={(v) => updateField("insuranceOwner", v)}>
                      <SelectTrigger><SelectValue placeholder="Select user" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Select user</SelectItem>
                        {USERS.map((u) => <SelectItem key={u} value={u}>{u}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  {/* v2.0 — "Legal Entity" renamed Document Owner; it is the insured company (COEMS-26472 criteria 2 and 9) */}
                  {isV2 && (
                  <div className="space-y-2">
                    <Label>Document Owner <span className="text-red-500">*</span></Label>
                    <Select value={(formData.documentOwner ?? DOCUMENT_OWNERS[0]) || "none"} onValueChange={(v) => updateField("documentOwner", v === "none" ? "" : v)}>
                      <SelectTrigger><SelectValue placeholder="Select document owner" /></SelectTrigger>
                      <SelectContent>
                        {/* Mandatory (QA point 5): it can be changed in the Edit overlay but not emptied */}
                        {!editingId && <SelectItem value="none">Select document owner</SelectItem>}
                        {DOCUMENT_OWNERS.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  )}
                </div>
                <div className="space-y-2 mt-4">
                  <Label>Remarks</Label>
                  <Textarea
                    value={formData.nextActionNote}
                    onChange={(e) => updateField("nextActionNote", e.target.value)}
                    placeholder="Add any remarks or notes..."
                    className="resize-none min-h-[80px]"
                  />
                </div>
              </div>

              {/* v2.0 — New Insurance overlay: the Financials section is at the end of the form, after General (COEMS-26474 criterion 1) */}
              {isV2 && !editingId && (
                <div>
                  <SectionHeader>Financials</SectionHeader>
                  {renderFinancials()}
                </div>
              )}

            </div>
            )}

            {/* v2.0 — Edit overlay: Financials tab, after Overview (COEMS-26474 criteria 1 and 2) */}
            {isV2 && editingId && activeOverlayTab === "Financials" && (
              <div>{renderFinancials()}</div>
            )}

            {editingId && activeOverlayTab === "Legal Review" && (
              <LegalReviewEmbedded
                moduleType="Insurance"
                moduleId={formData.policyNo}
              />
            )}

            {/* v2.0 — Notes tab (COEMS-26473), Edit overlay only, last tab */}
            {isV2 && editingId && activeOverlayTab === "Notes" && (
              <NotesTab
                notes={editingRecord?.notes ?? []}
                onAdd={addNote}
                onEdit={editNote}
                onDelete={deleteNote}
              />
            )}

          </div>

          {/* ── Footer ─────────────────────────────────────────────────────── */}
          {(!editingId || activeOverlayTab === "Overview" || (isV2 && activeOverlayTab === "Financials")) && (
            <div className="p-4 border-t border-gray-200 bg-gray-50 flex items-center shrink-0 justify-end gap-2">
              {isV2 && !canSave && (
                <p className="mr-auto text-xs text-amber-600">
                  {editingId ? "Not saved yet. Still to fill: " : "Still to fill: "}{[...new Set(v2Missing)].join(", ")}
                </p>
              )}
              <Button variant="outline" onClick={() => setIsSheetOpen(false)} className="bg-white">
                Cancel
              </Button>
              <Button
                className="bg-blue-600 hover:bg-blue-700 text-white min-w-[160px]"
                disabled={!canSave}
                onClick={handleSave}
              >
                <Check className="w-4 h-4 mr-2" />
                {editingId ? "Update Insurance" : "Create Insurance"}
              </Button>
            </div>
          )}

        </SheetContent>
      </Sheet>

      {/* v2.0 — Changing the Type of Cover after Financials values were entered (COEMS-26474 criterion 3) */}
      {isV2 && (
        <Dialog open={pendingCover !== null} onOpenChange={(o) => { if (!o) setPendingCover(null); }}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Change the Type of Cover?</DialogTitle>
              <DialogDescription>The Financials values of the former cover will be removed. Continue?</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setPendingCover(null)}>Cancel</Button>
              <Button className="bg-blue-600 hover:bg-blue-700 text-white" onClick={() => { if (pendingCover) applyCover(pendingCover); setPendingCover(null); }}>Continue</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* v2.0 — View History of the open insurance */}
      {isV2 && (
        <HistoryDialog open={historyOpen} onOpenChange={setHistoryOpen} entries={editingRecord?.history ?? []} />
      )}

      {/* v2.0 — Duplicate Selected Insurance: confirmation (COEMS-26471 criterion 1) */}
      {isV2 && (
        <Dialog open={duplicateOpen} onOpenChange={setDuplicateOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Duplicate Selected Insurance</DialogTitle>
              <DialogDescription>
                One new insurance is created for each ticked insurance, with the next free Insurance No. and the status Foreseen.
              </DialogDescription>
            </DialogHeader>
            <div className="max-h-64 overflow-y-auto border border-gray-200 rounded-md">
              <table className="w-full text-left text-[13px]">
                <thead className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wider">
                  <tr>
                    <th className="px-3 py-2">Insurance No.</th><th className="px-3 py-2">Related To</th>
                    <th className="px-3 py-2">Vessel</th><th className="px-3 py-2">Type of Cover</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {selectedPolicies.map((p) => (
                    <tr key={p.id}>
                      <td className="px-3 py-2 font-medium">{formatInsuranceNo(p.policyNo, true)}</td>
                      <td className="px-3 py-2">{relatedToOf(p)}</td>
                      <td className="px-3 py-2">{vesselOf({ ...p, insuranceCategory: relatedToOf(p) }) || "—"}</td>
                      <td className="px-3 py-2">{coverV2(p.typeOfCover) || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDuplicateOpen(false)}>Cancel</Button>
              <Button className="bg-blue-600 hover:bg-blue-700 text-white" onClick={handleDuplicate} disabled={selectedPolicies.length === 0}>Duplicate</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
