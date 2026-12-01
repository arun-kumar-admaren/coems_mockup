import { useState } from "react";
import { X, Check, Search } from "lucide-react";
import { DA_AGENTS, DA_LEGAL_ENTITY, DaMode, DaPortCall } from "./da-desk-data";

// v2.0 only: "Port agency" pop-up opened from "+ Select port agency" in the DA Desk panel.
// Option 1 = Appointment with PDA Request (one agent); Option 2 = PDA Request (up to 3 agents).

interface Props {
  call: DaPortCall;
  onCancel: () => void;
  onSubmit: (mode: DaMode, agentIds: string[]) => void;
}

const MAX_PDA_AGENTS = 3;

export function DaDeskAgencyDialog({ call, onCancel, onSubmit }: Props) {
  const [mode, setMode] = useState<DaMode>("appoint");
  const [selected, setSelected] = useState<string[]>([]);
  const [query, setQuery] = useState("");

  const isAppoint = mode === "appoint";
  const agents = DA_AGENTS.filter((a) => a.name.toLowerCase().includes(query.trim().toLowerCase()));

  const pickMode = (m: DaMode) => {
    setMode(m);
    if (m === "appoint") setSelected((s) => s.slice(0, 1));
  };

  const toggleAgent = (id: string) => {
    if (isAppoint) {
      setSelected([id]);
      return;
    }
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : s.length < MAX_PDA_AGENTS ? [...s, id] : s));
  };

  const count = selected.length;
  const primaryLabel = isAppoint ? "Appoint agent" : `Request PDA${count ? ` (${count})` : ""}`;

  const OptionCard = ({ value, title, text }: { value: DaMode; title: string; text: string }) => {
    const on = mode === value;
    return (
      <button
        type="button"
        aria-pressed={on}
        onClick={() => pickMode(value)}
        className={`w-full flex items-start gap-3 rounded-md px-3.5 py-3 text-left ${
          on ? "border-2 border-blue-700 bg-blue-50/60" : "border border-gray-300 bg-white hover:bg-gray-50"
        }`}
      >
        <span className={`mt-0.5 flex size-[18px] flex-shrink-0 items-center justify-center rounded-full border-2 ${on ? "border-blue-700" : "border-gray-400"}`}>
          {on && <span className="size-2 rounded-full bg-blue-700" />}
        </span>
        <span className="flex flex-col gap-0.5">
          <span className="text-[13px] font-semibold text-gray-900">{title}</span>
          <span className="text-[12px] text-gray-500">{text}</span>
        </span>
      </button>
    );
  };

  return (
    <>
      <div className="fixed inset-0 bg-black/40 z-[340]" onClick={onCancel} />
      <div
        role="dialog"
        aria-label="Port agency"
        className="fixed left-1/2 top-1/2 z-[350] flex max-h-[90vh] w-[680px] max-w-[calc(100vw-32px)] -translate-x-1/2 -translate-y-1/2 flex-col rounded-lg bg-white shadow-2xl text-[13px] text-gray-800"
      >
        <div className="flex items-start justify-between gap-3 border-b border-gray-200 px-6 py-4">
          <div>
            <h2 className="text-[17px] font-semibold text-gray-900">Port agency</h2>
            <p className="text-[12px] text-gray-500">
              {call.port} · {call.operation} · ETA {call.eta}
            </p>
          </div>
          <button type="button" aria-label="Close" onClick={onCancel} className="rounded border border-gray-300 p-1.5 text-gray-600 hover:bg-gray-50">
            <X className="size-3.5" />
          </button>
        </div>

        <div className="flex flex-col gap-4 overflow-y-auto px-6 py-5">
          <div className="flex flex-col gap-1.5">
            <span className="text-[10px] font-semibold tracking-wider text-gray-500">LEGAL ENTITY</span>
            <div className="flex items-center justify-between gap-3 rounded border border-gray-200 bg-gray-50 px-3 py-2">
              <span className="font-medium">{DA_LEGAL_ENTITY}</span>
              <span className="text-[11px] text-gray-500">Set on the estimate</span>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <OptionCard
              value="appoint"
              title="Appointment with PDA Request"
              text="Directly appoint one agent for this port call. The agent then sends the PDA for your approval."
            />
            <OptionCard
              value="pda"
              title="PDA Request"
              text="Not sure which agent to appoint? Request PDAs from up to 3 agents, compare them and approve one."
            />
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-semibold">{isAppoint ? "Select one agent" : "Select up to 3 agents"}</span>
              <span className="text-[12px] text-gray-500">
                {count} of {isAppoint ? 1 : MAX_PDA_AGENTS} selected
              </span>
            </div>
            <span className="text-[12px] text-gray-500">
              Agents based at {call.port} · from the Port Agency module ({DA_AGENTS.length})
            </span>
            <label className="relative block">
              <span className="sr-only">Search agents at {call.port}</span>
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-gray-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search agents at ${call.port}`}
                className="h-[34px] w-full rounded border border-gray-300 pl-8 pr-2.5 text-[12px] outline-none focus:border-blue-600"
              />
            </label>
            <div className="flex flex-col gap-1.5">
              {agents.map((a) => {
                const on = selected.includes(a.id);
                const blocked = !isAppoint && !on && count >= MAX_PDA_AGENTS;
                return (
                  <button
                    key={a.id}
                    type="button"
                    aria-pressed={on}
                    disabled={blocked}
                    onClick={() => toggleAgent(a.id)}
                    className={`flex items-center gap-3 rounded px-3 py-[7px] text-left ${
                      on ? "border border-blue-700 bg-blue-50/60" : "border border-gray-200 bg-white hover:bg-gray-50"
                    } ${blocked ? "cursor-not-allowed opacity-50" : ""}`}
                  >
                    {isAppoint ? (
                      <span className={`flex size-[18px] flex-shrink-0 items-center justify-center rounded-full border-2 ${on ? "border-blue-700" : "border-gray-400"}`}>
                        {on && <span className="size-2 rounded-full bg-blue-700" />}
                      </span>
                    ) : (
                      <span className={`flex size-[18px] flex-shrink-0 items-center justify-center rounded border-2 ${on ? "border-blue-700 bg-blue-700" : "border-gray-400 bg-white"}`}>
                        {on && <Check className="size-3 text-white" strokeWidth={3.5} />}
                      </span>
                    )}
                    <span className="flex flex-col">
                      <span className="text-[13px] font-semibold">{a.name}</span>
                      <span className="text-[11px] text-gray-500">{call.port} · Port Agency module</span>
                    </span>
                  </button>
                );
              })}
              {agents.length === 0 && <p className="py-3 text-center text-[12px] text-gray-400">No agents match "{query}".</p>}
            </div>
            <span className="text-[12px] text-gray-500">
              {isAppoint
                ? "On submit the status becomes Agent appointed and the PDA is awaited from that agent."
                : "On submit the status becomes PDA requested."}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-gray-200 px-6 py-3.5">
          <button type="button" onClick={() => setSelected([])} className="py-1.5 text-[13px] font-semibold text-blue-800 hover:underline">
            Clear
          </button>
          <div className="flex gap-2">
            <button type="button" onClick={onCancel} className="h-[34px] rounded border border-blue-800 bg-white px-4 text-[13px] font-semibold text-blue-800 hover:bg-blue-50">
              Cancel
            </button>
            <button
              type="button"
              disabled={count === 0}
              onClick={() => onSubmit(mode, selected)}
              className={`h-[34px] rounded px-4 text-[13px] font-semibold ${
                count === 0 ? "cursor-not-allowed border border-gray-300 bg-gray-100 text-gray-500" : "border border-blue-800 bg-blue-800 text-white hover:bg-blue-900"
              }`}
            >
              {primaryLabel}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
