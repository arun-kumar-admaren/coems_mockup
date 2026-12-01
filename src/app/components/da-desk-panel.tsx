import { useState } from "react";
import { X, ChevronDown, ChevronRight, Check, CheckCircle2, Info, ExternalLink, Sparkles } from "lucide-react";
import { DaDeskAgencyDialog } from "./da-desk-agency-dialog";
import {
  DaMode, DaPortCall, DA_OPERATOR, DA_STATUSES, PDA_QUOTES, STATUS_CHIP,
  agentName, fmtUsd, groupTotal, pdaTotal, todayLabel,
} from "./da-desk-data";

// v2.0 only: DA Desk side panel, opened from the "DA Desk" button on the Port tab of a Voyage Estimate.
// Flow: create port call → select port agency → PDA requested / Agent appointed → PDA received → PDA approved.

interface Props {
  calls: DaPortCall[];
  onChange: (calls: DaPortCall[]) => void;
  onClose: () => void;
}

const ROW_GRID = "grid grid-cols-[18px_minmax(0,1.5fr)_minmax(0,1.2fr)_minmax(0,1.3fr)_128px] gap-2.5 items-center";
const AGENT_GRID = "grid grid-cols-[minmax(0,1fr)_110px_110px_110px] gap-2.5 items-center";
const BREAK_GRID = "grid grid-cols-[minmax(0,0.9fr)_minmax(0,1.4fr)_100px_100px_100px] gap-2.5 items-center";

function StatusChip({ status }: { status: DaPortCall["status"] }) {
  return (
    <span className={`inline-block justify-self-start whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_CHIP[status]}`}>
      {status}
    </span>
  );
}

type StepState = "done" | "current" | "todo";

function Timeline({ title, steps }: { title: string; steps: { label: string; sub: string; state: StepState }[] }) {
  return (
    <div className="mb-3">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-[12px] font-semibold">{title}</span>
        <button
          type="button"
          title="Opens the DA Desk system (not part of this mockup)"
          className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-blue-800 hover:underline"
        >
          Open in DA Desk <ExternalLink className="size-3" />
        </button>
      </div>
      <div className="flex items-start">
        {steps.map((s, i) => (
          <div key={s.label} className="min-w-0 flex-1">
            <div className="flex items-center">
              <span
                className={`flex size-5 flex-shrink-0 items-center justify-center rounded-full border-2 ${
                  s.state === "done" ? "border-emerald-800 bg-emerald-800" : s.state === "current" ? "border-blue-800 bg-white" : "border-gray-300 bg-white"
                }`}
              >
                {s.state === "done" && <Check className="size-3 text-white" strokeWidth={3.5} />}
              </span>
              {i < steps.length - 1 && (
                <span className={`mx-1.5 h-0.5 flex-1 ${steps[i + 1].state === "done" ? "bg-emerald-800" : "bg-gray-300"}`} />
              )}
            </div>
            <div className="mt-1.5 text-[12px] font-semibold">{s.label}</div>
            <div className="text-[11px] text-gray-500">{s.sub}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DaDeskPanel({ calls, onChange, onClose }: Props) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [freshId, setFreshId] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(new Set(["jeddah-disch"]));
  const [openAgents, setOpenAgents] = useState<Set<string>>(new Set(["jeddah-disch:bravo"]));
  const [banner, setBanner] = useState<string | null>(null);
  const [agencyFor, setAgencyFor] = useState<string | null>(null);

  const created = calls.filter((c) => c.created);
  const update = (id: string, patch: Partial<DaPortCall>) => onChange(calls.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  const toggleSet = (set: Set<string>, key: string) => {
    const next = new Set(set);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    return next;
  };
  const label = (c: DaPortCall) => `${c.port} · ${c.operation}`;

  const createCall = (c: DaPortCall) => {
    update(c.id, { created: true, status: "Not started" });
    setFreshId(c.id);
    setDropdownOpen(false);
    setBanner(`Port call created: ${label(c)}. Select a port agency to continue.`);
  };

  const submitAgency = (c: DaPortCall, mode: DaMode, agentIds: string[]) => {
    const status = mode === "appoint" ? "Agent appointed" : "PDA requested";
    update(c.id, { mode, agentIds, status, requestedOn: todayLabel(), receivedOn: undefined, approvedAgentId: undefined, approvedOn: undefined });
    setAgencyFor(null);
    setExpanded((s) => new Set(s).add(c.id));
    setBanner(
      mode === "appoint"
        ? `${agentName(agentIds[0])} appointed for ${label(c)}. Status is now Agent appointed.`
        : `PDA requested from ${agentIds.map(agentName).join(", ")} for ${label(c)}. Status is now PDA requested.`
    );
  };

  const simulateReceived = (c: DaPortCall) => {
    update(c.id, { status: "PDA received", receivedOn: todayLabel() });
    setBanner(`PDA received for ${label(c)}. Compare the line items and approve one.`);
  };

  const approve = (c: DaPortCall, agentId: string) => {
    update(c.id, { status: "PDA approved", approvedAgentId: agentId, approvedOn: todayLabel() });
    setOpenAgents((s) => new Set(s).add(`${c.id}:${agentId}`));
    setBanner(`PDA from ${agentName(agentId)} approved for ${label(c)}. The agreed amount now shows in the Port tab.`);
  };

  const agencyCell = (c: DaPortCall) => {
    if (c.status === "Not started") {
      return (
        <button
          type="button"
          onClick={() => setAgencyFor(c.id)}
          className="rounded border border-blue-800 bg-white px-2.5 py-1 text-[12px] font-semibold text-blue-800 hover:bg-blue-50"
        >
          + Select port agency
        </button>
      );
    }
    if (c.status === "PDA approved") return <span className="text-[12px] font-medium">{agentName(c.approvedAgentId)}</span>;
    if (c.mode === "appoint") return <span className="text-[12px] font-medium">{agentName(c.agentIds[0])}</span>;
    return <span className="text-[12px] font-medium">{c.agentIds.length} agents requested</span>;
  };

  const timelineFor = (c: DaPortCall) => {
    const first =
      c.mode === "appoint"
        ? { label: "Agent appointed", sub: `${c.requestedOn} · ${agentName(c.agentIds[0])}`, state: "done" as StepState }
        : { label: "PDA requested", sub: `${c.requestedOn} · ${c.agentIds.length} agents`, state: "done" as StepState };
    const received = c.status === "PDA received" || c.status === "PDA approved";
    const second = received
      ? { label: "PDA received", sub: c.mode === "appoint" ? `${c.receivedOn}` : `${c.receivedOn} · ${c.agentIds.length} of ${c.agentIds.length}`, state: "done" as StepState }
      : {
          label: "PDA received",
          sub: c.mode === "appoint" ? `Awaiting PDA from ${agentName(c.agentIds[0])}` : `Awaiting PDAs · 0 of ${c.agentIds.length}`,
          state: "current" as StepState,
        };
    const third =
      c.status === "PDA approved"
        ? { label: "PDA approved", sub: `${c.approvedOn} · Operator`, state: "done" as StepState }
        : { label: "PDA approved", sub: received ? "Awaiting your approval" : "Pending", state: (received ? "current" : "todo") as StepState };
    const kind = c.mode === "appoint" ? "Appointment with PDA Request" : "PDA Request";
    return <Timeline title={`DA timeline · ${label(c)} · ${kind}`} steps={[first, second, third]} />;
  };

  const agentBlock = (c: DaPortCall, agentId: string, approved: boolean, lowest: boolean) => {
    const key = `${c.id}:${agentId}`;
    const isOpen = openAgents.has(key);
    const total = fmtUsd(pdaTotal(agentId));
    const rows: { head: string; part: string; amt: string; group: boolean }[] = [];
    (PDA_QUOTES[agentId] ?? []).forEach((g) => {
      rows.push({ head: g[0], part: "", amt: fmtUsd(groupTotal(g)), group: true });
      g[1].forEach(([p, v]) => rows.push({ head: "", part: p, amt: fmtUsd(v), group: false }));
    });
    return (
      <div key={key} className="mb-1.5">
        <div className={`${AGENT_GRID} border border-gray-200 bg-white px-3 py-2.5 ${isOpen ? "rounded-t-md border-b-0" : "rounded-md"}`}>
          <button
            type="button"
            aria-expanded={isOpen}
            onClick={() => setOpenAgents((s) => toggleSet(s, key))}
            className="flex min-w-0 items-center gap-2.5 text-left text-[13px]"
          >
            {isOpen ? <ChevronDown className="size-3.5 text-gray-500" /> : <ChevronRight className="size-3.5 text-gray-500" />}
            <span className="font-semibold">{agentName(agentId)}</span>
            {lowest && !approved && (
              <span className="whitespace-nowrap rounded-full bg-blue-100 px-2 py-px text-[10px] font-semibold text-blue-900">Lowest total</span>
            )}
          </button>
          <span className="text-right font-bold">{total}</span>
          <span className="text-right font-bold">{total}</span>
          {approved ? (
            <span className="text-right font-bold">{total}</span>
          ) : (
            <button
              type="button"
              onClick={() => approve(c, agentId)}
              className="h-7 rounded border border-blue-800 bg-blue-800 text-[12px] font-semibold text-white hover:bg-blue-900"
            >
              Approve PDA
            </button>
          )}
        </div>
        {isOpen && (
          <div className="overflow-hidden rounded-b-md border border-gray-200 bg-white text-[12px]">
            <div className={`${BREAK_GRID} border-y border-gray-100 py-1.5 pl-9 pr-3 text-[10px] font-semibold tracking-wider text-gray-500`}>
              <span>ACCOUNT HEAD</span>
              <span>PARTICULARS</span>
              <span className="text-right">QUOTED</span>
              <span className="text-right">SCREENED</span>
              <span className="text-right">{approved ? "AGREED" : ""}</span>
            </div>
            {rows.map((r, i) => (
              <div
                key={i}
                className={`${BREAK_GRID} pl-9 pr-3 ${r.group ? "border-t border-gray-200 bg-slate-50 py-[7px] font-bold" : "py-1.5"}`}
              >
                <span>{r.head}</span>
                <span>{r.part}</span>
                <span className="text-right">{r.amt}</span>
                <span className="text-right">{r.amt}</span>
                <span className="text-right">{approved ? r.amt : ""}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const details = (c: DaPortCall) => {
    const wrap = "bg-[#f7f8fb] px-3.5 pt-3.5 pb-3.5 border-b border-gray-200";
    if (c.status === "Agent appointed" || c.status === "PDA requested") {
      return (
        <div className={wrap}>
          {timelineFor(c)}
          {c.agentIds.map((id) => (
            <div key={id} className="mb-1.5 grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)] items-center gap-2 rounded-md border border-gray-200 bg-white px-3 py-2">
              <span className="font-semibold">{agentName(id)}</span>
              <span className="justify-self-start rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">Awaiting PDA</span>
              <span className="text-[12px] text-gray-500">Requested {c.requestedOn}</span>
            </div>
          ))}
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] text-gray-500">
              {c.mode === "appoint"
                ? "The appointed agent sends the PDA for your approval; it then appears here as a line item."
                : "PDAs from these agents appear here as line items for comparison and approval."}
            </span>
            <button
              type="button"
              onClick={() => simulateReceived(c)}
              title="Mockup only: pretends the agent(s) have sent their PDA"
              className="inline-flex items-center gap-1.5 rounded border border-dashed border-gray-400 px-2 py-1 text-[11px] font-medium text-gray-600 hover:bg-white"
            >
              <Sparkles className="size-3" /> Demo: simulate PDA received
            </button>
          </div>
        </div>
      );
    }
    if (c.status === "PDA received" || c.status === "PDA approved") {
      const approved = c.status === "PDA approved";
      const ids = approved ? [c.approvedAgentId!] : c.agentIds;
      const minTotal = Math.min(...c.agentIds.map(pdaTotal));
      return (
        <div className={wrap}>
          {timelineFor(c)}
          <div className={`${AGENT_GRID} px-3 text-[10px] font-semibold tracking-wider text-gray-500`}>
            <span />
            <span className={`${approved ? "col-span-3" : "col-span-2"} border-b border-gray-300 pb-0.5 text-center`}>TOTAL AMOUNT (USD)</span>
          </div>
          <div className={`${AGENT_GRID} px-3 pb-1 pt-1.5 text-[10px] font-semibold tracking-wider text-gray-500`}>
            <span>AGENT</span>
            <span className="text-right">QUOTED AMOUNT</span>
            <span className="text-right">SCREENED AMOUNT</span>
            <span className="text-right">{approved ? "AGREED AMOUNT" : ""}</span>
          </div>
          {ids.map((id) => agentBlock(c, id, approved, c.agentIds.length > 1 && pdaTotal(id) === minTotal))}
          <p className="mt-2 text-[11px] text-gray-500">
            {approved
              ? `Approved by ${DA_OPERATOR} (Operator) · ${c.approvedOn}. The agreed amount is now shown alongside the quoted and screened amounts.`
              : c.mode === "appoint"
                ? "PDA from the appointed agent. Approving it confirms the costs for this port call."
                : "Click an agent to see its account heads and particulars. Only users with the Operator role can approve; approving a PDA selects that agent and fills the Port agency field."}
          </p>
        </div>
      );
    }
    return null;
  };

  const agencyCall = calls.find((c) => c.id === agencyFor);

  return (
    <>
      <div className="fixed inset-0 bg-slate-900/40 z-[320]" onClick={onClose} />
      <aside
        aria-label="DA Desk"
        className="fixed right-0 top-0 bottom-0 z-[330] flex w-[820px] max-w-full flex-col bg-white text-[13px] text-gray-800 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
          <h2 className="text-[18px] font-bold text-gray-900">DA Desk</h2>
          <button type="button" aria-label="Close DA Desk" onClick={onClose} className="rounded border border-gray-300 p-1.5 text-gray-700 hover:bg-gray-50">
            <X className="size-3.5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 pb-6 pt-4">
          <div className="relative w-[360px] max-w-full">
            <button
              type="button"
              aria-expanded={dropdownOpen}
              onClick={() => setDropdownOpen((o) => !o)}
              className="flex h-9 w-full items-center justify-between gap-2.5 rounded border border-blue-800 bg-white px-3 text-[13px] font-semibold text-blue-800 hover:bg-blue-50"
            >
              Create port call
              <ChevronDown className="size-3.5" />
            </button>
            {dropdownOpen && (
              <div className="absolute left-0 top-[42px] z-10 w-[440px] max-w-[calc(100vw-48px)] rounded-md border border-gray-300 bg-white shadow-lg">
                <div className="border-b border-gray-100 px-3 py-2 text-[11px] text-gray-500">Port calls in this estimate</div>
                {calls.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    disabled={c.created}
                    onClick={() => createCall(c)}
                    className={`flex w-full items-center justify-between gap-3 border-b border-gray-50 px-3 py-2 text-left ${c.created ? "cursor-default" : "hover:bg-gray-50"}`}
                  >
                    <span className="flex min-w-0 flex-col">
                      <span className={`text-[13px] font-semibold ${c.created ? "text-gray-500" : "text-gray-900"}`}>{c.port}</span>
                      <span className="text-[12px] text-gray-500">
                        {c.operation} · ETA {c.eta}
                      </span>
                    </span>
                    {c.created ? (
                      <span className="whitespace-nowrap rounded-full bg-gray-100 px-2.5 py-0.5 text-[11px] font-semibold text-gray-700">Created</span>
                    ) : (
                      <span className="whitespace-nowrap text-[11px] font-semibold text-blue-800">+ Add</span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {banner && (
            <div className="mt-3.5 flex items-center gap-2.5 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-[12px] font-medium text-emerald-900">
              <CheckCircle2 className="size-4 flex-shrink-0" />
              <span className="flex-1">{banner}</span>
              <button type="button" aria-label="Dismiss message" onClick={() => setBanner(null)} className="text-emerald-800 hover:text-emerald-950">
                <X className="size-3.5" />
              </button>
            </div>
          )}

          <div className={`${ROW_GRID} mt-4 border-y border-gray-200 py-2 text-[10px] font-semibold tracking-wider text-gray-500`}>
            <span />
            <span>PORT CALL</span>
            <span>OPERATIONS</span>
            <span>PORT AGENCY</span>
            <span className="group relative inline-flex items-center gap-1.5">
              STATUS
              <button type="button" aria-label="Show status list" className="cursor-help text-gray-500">
                <Info className="size-3.5" />
              </button>
              <span
                role="tooltip"
                className="invisible absolute right-0 top-6 z-20 flex w-44 flex-col items-start gap-1.5 rounded-md border border-gray-300 bg-white px-3 py-2.5 font-normal tracking-normal shadow-lg group-hover:visible group-focus-within:visible"
              >
                {DA_STATUSES.map((s) => (
                  <StatusChip key={s} status={s} />
                ))}
              </span>
            </span>
          </div>

          {created.length === 0 && (
            <p className="py-10 text-center text-[12px] text-gray-400">No port calls yet. Use "Create port call" to add one.</p>
          )}

          {created.map((c) => {
            const canExpand = c.status !== "Not started";
            const isOpen = canExpand && expanded.has(c.id);
            return (
              <div key={c.id}>
                <div
                  className={`${ROW_GRID} -mx-1.5 border-b border-gray-100 px-1.5 py-3 ${c.id === freshId ? "bg-blue-50/60" : ""} ${canExpand ? "cursor-pointer hover:bg-gray-50" : ""}`}
                  onClick={() => canExpand && setExpanded((s) => toggleSet(s, c.id))}
                >
                  <span className="flex">
                    {canExpand &&
                      (isOpen ? <ChevronDown className="size-3.5 text-gray-500" /> : <ChevronRight className="size-3.5 text-gray-500" />)}
                  </span>
                  <div className="flex flex-col">
                    <span className="font-semibold">
                      {c.port}
                      {c.id === freshId && <span className="ml-1.5 rounded bg-blue-800 px-1.5 py-px text-[10px] font-bold text-white">NEW</span>}
                    </span>
                    <span className="text-[12px] text-gray-500">ETA {c.eta}</span>
                  </div>
                  <span className="text-[12px]">{c.operation}</span>
                  <div onClick={(e) => e.stopPropagation()}>{agencyCell(c)}</div>
                  <StatusChip status={c.status} />
                </div>
                {isOpen && details(c)}
              </div>
            );
          })}
        </div>
      </aside>

      {agencyCall && (
        <DaDeskAgencyDialog
          call={agencyCall}
          onCancel={() => setAgencyFor(null)}
          onSubmit={(mode, ids) => submitAgency(agencyCall, mode, ids)}
        />
      )}
    </>
  );
}
