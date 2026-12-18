import { useEffect, useState } from "react";
import { Sidebar } from "./components/sidebar";
import { HSEQ } from "./components/hseq";
import { ClaimsInsurance } from "./components/claims-insurance";
import { Insurance } from "./components/insurance";
import { HSEQKPI } from "./components/hseq-kpi";
import { Voyage } from "./components/voyage";
import { Inquiry } from "./components/inquiry";
import { Legal } from "./components/legal";
import { Fixtures } from "./components/fixtures";
import { Reports } from "./components/reports";
import { PositionList } from "./components/position-list";
import { VoyageEstimate } from "./components/voyage-estimate";
import { SmartInbox } from "./components/smart-inbox";
import { Settings } from "./components/settings";
import { PortAgency } from "./components/port-agency";
import { EmailAccountEntry, DEFAULT_EMAIL_ACCOUNTS } from "./components/settings-integrations";
import { INITIAL_DATA, Incident } from "./components/hseq-types";
import { AppVersion, VersionProvider } from "./version-context";
import { Building2, Anchor, Building, FileText, BarChart3, FileSpreadsheet, DollarSign } from "lucide-react";

export type NavigationItem =
  | "company"
  | "port-canals"
  | "offices"
  | "hseq"
  | "insurance"
  | "claims-insurance"
  | "voyage"
  | "voyage-v2"
  | "position-list"
  | "voyage-estimate"
  | "inquiry"
  | "smart-inbox"
  | "legal"
  | "hseq-kpi"
  | "fixtures"
  | "fixture-reports"
  | "reports"
  | "invoice-listing"
  | "income-expense-list"
  | "settings";

export default function App() {
  const [activeSection, setActiveSection] = useState<NavigationItem>("hseq");
  const [incidents, setIncidents] = useState<Incident[]>(INITIAL_DATA);
  const [emailAccounts, setEmailAccounts] = useState<EmailAccountEntry[]>(DEFAULT_EMAIL_ACCOUNTS);
  const [version, setVersion] = useState<AppVersion>(
    () => (localStorage.getItem("coems-version") === "2.0" ? "2.0" : "1.0")
  );

  const handleVersionChange = (v: AppVersion) => {
    setVersion(v);
    localStorage.setItem("coems-version", v);
    // v1.0 "Fixture Reports" is replaced by "Reports" (with New Fixture Report) in v2.0
    setActiveSection((s) =>
      v === "2.0" && s === "fixture-reports" ? "reports"
        : v === "1.0" && s === "reports" ? "fixture-reports"
        // v2.0 only: the Position List (ETA notice entry point) does not exist in v1.0
        : v === "1.0" && s === "position-list" ? "voyage"
        // v2.0 only: the Voyage Estimate menu (with the DA Desk) does not exist in v1.0
        : v === "1.0" && s === "voyage-estimate" ? "voyage"
        : s
    );
  };

  // Cross-module bridge: a linked claim clicked inside an Incident's Claims tab
  // dispatches this to jump to the Claims module; ClaimsInsurance itself opens
  // the specific claim's edit overlay by reading sessionStorage on mount.
  useEffect(() => {
    const openClaims = () => setActiveSection("claims-insurance");
    window.addEventListener("coems-open-claim", openClaims);
    return () => window.removeEventListener("coems-open-claim", openClaims);
  }, []);

  const renderContent = () => {
    // v2.0 only: the Port Agency listing (Port Agency - Updates); v1.0 keeps the "under development" page
    if (activeSection === "port-canals" && version === "2.0") return <PortAgency />;
    switch (activeSection) {
      case "hseq":
        return <HSEQ incidents={incidents} setIncidents={setIncidents} />;
      case "insurance":
        return <Insurance />;
      case "claims-insurance":
        return <ClaimsInsurance />;
      case "voyage":
        return <Voyage />;
      case "voyage-v2":
        return <Voyage version="v2" />;
      case "position-list":
        return <PositionList />;
      case "voyage-estimate":
        return <VoyageEstimate />;
      case "inquiry":
        return <Inquiry />;
      case "smart-inbox":
        return <SmartInbox emailAccounts={emailAccounts} />;
      case "legal":
        return <Legal />;
      case "hseq-kpi":
        return <HSEQKPI incidents={incidents} />;
      case "fixtures":
        return <Fixtures />;
      case "reports":
        return <Reports />;
      case "settings":
        return (
          <Settings
            onBack={() => setActiveSection("hseq")}
            emailAccounts={emailAccounts}
            onEmailAccountsChange={setEmailAccounts}
          />
        );
      default:
        return (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <h2 className="text-xl mb-2">
                {activeSection.split('-').map(word => 
                  word.charAt(0).toUpperCase() + word.slice(1)
                ).join(' ')}
              </h2>
              <p className="text-muted-foreground">This section is under development</p>
            </div>
          </div>
        );
    }
  };

  return (
    <VersionProvider value={version}>
      <div className="flex h-screen bg-[#f8f9fa]">
        <Sidebar activeSection={activeSection} onNavigate={setActiveSection} version={version} onVersionChange={handleVersionChange} />
        <main className="flex-1 overflow-auto">
          {renderContent()}
        </main>
      </div>
    </VersionProvider>
  );
}