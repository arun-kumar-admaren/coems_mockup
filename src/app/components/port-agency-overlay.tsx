import { useState } from "react";
import { Check, MoreVertical, Pencil, Plus, Trash2, X } from "lucide-react";
import { Checkbox } from "./ui/checkbox";
import { Input } from "./ui/input";
import { cn } from "./ui/utils";
import {
  AGENT_TYPES,
  Agency,
  AgentType,
  CountryBlock,
  allCountries,
  cloneAgency,
  countryPreferredAgency,
  deleteAgency,
  newId,
  normalizeBlocks,
  portsOfCountry,
  upsertAgency,
  useAgencyStore,
} from "./port-agency-data";

// Version 2.0 only: the Add / Edit overlay of a Port Agency (Port Agency - agent record updates, story A).
// New in the Details tab: Agent Type (Agency Information) and, in every Country block, the checkboxes
// "Preferred agent for this country" and "Primary country".

interface Props {
  agencyId: string | null; // null = Add overlay
  onClose: () => void;
}

const inputCls = "h-8 text-[13px] bg-white border-gray-300";
const labelCls = "mb-1 block text-[11px] font-medium text-gray-500";

export function PortAgencyOverlay({ agencyId, onClose }: Props) {
  const store = useAgencyStore();
  const isAdd = agencyId === null;

  const [draft, setDraft] = useState<Agency>(() => {
    const found = agencyId ? store.agencies.find((a) => a.id === agencyId) : undefined;
    return found
      ? cloneAgency(found)
      : { id: newId("a"), name: "", agentType: "Preferred Agent", rating: null, blocks: [] };
  });
  const [infoEditing, setInfoEditing] = useState(isAdd);
  const [infoName, setInfoName] = useState(draft.name);
  const [infoType, setInfoType] = useState<AgentType>(draft.agentType);
  const [editingId, setEditingId] = useState<string | null>(null); // an existing block open in the form
  const [adding, setAdding] = useState(false); // a new block open in the form
  const [replaceAsk, setReplaceAsk] = useState<{ block: CountryBlock; current: Agency } | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [deleteAsk, setDeleteAsk] = useState(false);
  const [error, setError] = useState("");

  const commit = (next: Agency) => {
    setDraft(next);
    if (!isAdd) upsertAgency(next); // Edit overlay: every Save writes to the agency
  };

  const confirmBlock = (b: CountryBlock) => {
    let blocks = adding ? [...draft.blocks, b] : draft.blocks.map((x) => (x.id === b.id ? b : x));
    if (b.primary) blocks = blocks.map((x) => ({ ...x, primary: x.id === b.id }));
    commit({ ...draft, blocks: normalizeBlocks(blocks) });
    setAdding(false);
    setEditingId(null);
    setReplaceAsk(null);
    setError("");
  };

  // AC 3: a country has at most one preferred agent; ask before replacing the current one
  const trySaveBlock = (b: CountryBlock) => {
    if (b.preferredForCountry) {
      const current = countryPreferredAgency(store, b.country, draft.id);
      if (current) {
        setReplaceAsk({ block: b, current });
        return;
      }
    }
    confirmBlock(b);
  };

  const removeBlock = (id: string) => {
    commit({ ...draft, blocks: normalizeBlocks(draft.blocks.filter((x) => x.id !== id)) });
    setEditingId(null);
  };

  const saveInfo = () => {
    if (!infoName.trim()) {
      setError("Port Agency Name is required");
      return;
    }
    setError("");
    commit({ ...draft, name: infoName.trim(), agentType: infoType });
    setInfoEditing(false);
  };

  const saveAgency = () => {
    if (!infoName.trim()) return setError("Port Agency Name is required");
    if (adding || editingId) return setError("Confirm the open Country block first");
    if (draft.blocks.length === 0) return setError("Please add at least one country");
    upsertAgency({ ...draft, name: infoName.trim(), agentType: infoType });
    onClose();
  };

  const usedCountries = (exceptId?: string) => draft.blocks.filter((b) => b.id !== exceptId).map((b) => b.country);
  const blankBlock = (): CountryBlock => ({
    id: newId("b"),
    country: "",
    allPorts: false,
    ports: [],
    preferredForCountry: false,
    primary: draft.blocks.length === 0, // the first Country block becomes the primary country
  });

  return (
    <>
      <div className="fixed inset-0 z-[190] bg-black/20" onClick={onClose} />
      <div className="fixed inset-y-0 right-0 z-[200] flex w-[640px] max-w-full flex-col bg-white shadow-[-10px_0_30px_rgba(0,0,0,0.12)]">
        {/* Header */}
        <div className="flex h-12 shrink-0 items-center justify-between border-b border-gray-200 px-4">
          <div className="flex items-center gap-3">
            {isAdd && (
              <button onClick={saveAgency} className="rounded bg-[#ffd700] px-4 py-1 text-[13px] font-medium text-black hover:bg-[#e6c200]">
                Save
              </button>
            )}
            <span className="text-[14px] font-semibold text-gray-900">{isAdd ? "Add Port Agency" : draft.name}</span>
          </div>
          <div className="relative flex items-center gap-1">
            {!isAdd && (
              <>
                <button onClick={() => setMenuOpen((o) => !o)} className="rounded p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700">
                  <MoreVertical className="size-4" />
                </button>
                {menuOpen && (
                  <div className="absolute right-8 top-9 z-10 w-48 rounded-md border border-gray-200 bg-white py-1 text-[13px] shadow-lg">
                    <button
                      onClick={() => {
                        setMenuOpen(false);
                        setDeleteAsk(true);
                      }}
                      className="block w-full px-3 py-1.5 text-left text-red-600 hover:bg-gray-50"
                    >
                      Delete Port Agency
                    </button>
                  </div>
                )}
              </>
            )}
            <button onClick={onClose} className="rounded p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-900">
              <X className="size-5" />
            </button>
          </div>
        </div>

        {/* Tabs (edit only) */}
        {!isAdd && (
          <div className="flex shrink-0 gap-6 border-b border-gray-200 px-6 text-[13px] font-medium">
            <span className="relative pb-2.5 pt-3 text-gray-900">
              Details
              <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[#ffd700]" />
            </span>
            <span title="Not part of this mockup" className="pb-2.5 pt-3 text-gray-300">Port Calls</span>
            <span title="Not part of this mockup" className="pb-2.5 pt-3 text-gray-300">Rating</span>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 space-y-7 overflow-y-auto p-6 text-[13px]">
          {error && <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-red-700">{error}</div>}

          {/* Agency Information */}
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-semibold text-gray-900">Agency Information</h3>
              {!isAdd && !infoEditing && (
                <button onClick={() => { setInfoName(draft.name); setInfoType(draft.agentType); setInfoEditing(true); }} className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700" title="Edit">
                  <Pencil className="size-3.5" />
                </button>
              )}
            </div>
            {infoEditing ? (
              <div className="space-y-3">
                <div>
                  <label className={labelCls}>Port Agency Name *</label>
                  <Input value={infoName} onChange={(e) => setInfoName(e.target.value)} placeholder="Port Agency Name" className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Agent Type</label>
                  {/* AC 1: one of the two is always selected, the field cannot be cleared */}
                  <select
                    value={infoType}
                    onChange={(e) => setInfoType(e.target.value as AgentType)}
                    className="h-8 w-full rounded-md border border-gray-300 bg-white px-2 text-[13px]"
                  >
                    {AGENT_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                {!isAdd && (
                  <div className="flex gap-2">
                    <button onClick={saveInfo} className="rounded bg-[#ffd700] px-3 py-1 text-[12px] font-medium text-black hover:bg-[#e6c200]">Save</button>
                    <button onClick={() => { setInfoEditing(false); setError(""); }} className="rounded border border-gray-300 px-3 py-1 text-[12px] text-gray-600 hover:bg-gray-50">Cancel</button>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                <ReadRow label="Name" value={draft.name} />
                <ReadRow label="Agent Type" value={draft.agentType} />
              </div>
            )}
          </section>

          {/* Countries */}
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-semibold text-gray-900">Countries of Operation</h3>
              <button
                disabled={adding || !!editingId}
                onClick={() => { setAdding(true); setError(""); }}
                className="flex items-center gap-1 rounded border border-gray-300 px-2.5 py-1 text-[12px] text-gray-700 hover:bg-gray-50 disabled:opacity-40"
              >
                <Plus className="size-3.5" /> Add Country
              </button>
            </div>
            <div className="space-y-3">
              {draft.blocks.map((b) =>
                editingId === b.id ? (
                  <BlockForm
                    key={b.id}
                    initial={b}
                    isAdd={isAdd}
                    isNew={false}
                    usedCountries={usedCountries(b.id)}
                    onSave={trySaveBlock}
                    onCancel={() => setEditingId(null)}
                    onDelete={draft.blocks.length > 1 ? () => removeBlock(b.id) : undefined}
                  />
                ) : (
                  <BlockRead
                    key={b.id}
                    block={b}
                    ports={b.allPorts ? "All ports" : b.ports.join(", ") || "—"}
                    onEdit={adding || editingId ? undefined : () => setEditingId(b.id)}
                    onDelete={draft.blocks.length > 1 && !adding && !editingId ? () => removeBlock(b.id) : undefined}
                  />
                )
              )}
              {adding && (
                <BlockForm
                  initial={blankBlock()}
                  isAdd={isAdd}
                  isNew
                  usedCountries={usedCountries()}
                  onSave={trySaveBlock}
                  onCancel={() => setAdding(false)}
                />
              )}
              {draft.blocks.length === 0 && !adding && (
                <div className="rounded border border-dashed border-gray-300 px-3 py-6 text-center text-[12px] text-gray-400">
                  No country added yet. Add the first country, it becomes the primary country.
                </div>
              )}
            </div>
          </section>
        </div>
      </div>

      {/* AC 3: replace the current preferred agent of the country? */}
      {replaceAsk && (
        <Dialog>
          <p className="text-[13px] text-gray-800">
            <b>{replaceAsk.current.name}</b> is already the preferred agent for <b>{replaceAsk.block.country}</b>. Replace it?
          </p>
          <div className="mt-4 flex justify-end gap-2">
            <button onClick={() => setReplaceAsk(null)} className="rounded border border-gray-300 px-3 py-1.5 text-[12px] text-gray-700 hover:bg-gray-50">Cancel</button>
            <button onClick={() => confirmBlock(replaceAsk.block)} className="rounded bg-[#ffd700] px-3 py-1.5 text-[12px] font-medium text-black hover:bg-[#e6c200]">Replace</button>
          </div>
        </Dialog>
      )}

      {deleteAsk && (
        <Dialog>
          <p className="text-[13px] text-gray-800">
            Delete <b>{draft.name}</b>? Its country settings, including "Preferred agent for this country", are cleared.
          </p>
          <div className="mt-4 flex justify-end gap-2">
            <button onClick={() => setDeleteAsk(false)} className="rounded border border-gray-300 px-3 py-1.5 text-[12px] text-gray-700 hover:bg-gray-50">Cancel</button>
            <button onClick={() => { deleteAgency(draft.id); onClose(); }} className="rounded bg-red-600 px-3 py-1.5 text-[12px] font-medium text-white hover:bg-red-700">Delete</button>
          </div>
        </Dialog>
      )}
    </>
  );
}

function Dialog({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className="fixed inset-0 z-[250] bg-black/30" />
      <div className="fixed left-1/2 top-1/3 z-[260] w-[420px] -translate-x-1/2 rounded-lg bg-white p-5 shadow-2xl">{children}</div>
    </>
  );
}

function ReadRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex">
      <span className="w-28 shrink-0 text-gray-500">{label}</span>
      <span className="mx-2 text-gray-400">:</span>
      <span className="font-medium text-gray-900">{value || "—"}</span>
    </div>
  );
}

function ReadCheck({ checked, label }: { checked: boolean; label: string }) {
  return (
    <label className="flex items-center gap-2 text-gray-700">
      <Checkbox checked={checked} disabled className="disabled:opacity-100" />
      {label}
    </label>
  );
}

function BlockRead({ block, ports, onEdit, onDelete }: { block: CountryBlock; ports: string; onEdit?: () => void; onDelete?: () => void }) {
  return (
    <div className="rounded-md border border-gray-200 bg-gray-50/60 p-3">
      <div className="flex items-start justify-between">
        <div className="space-y-1.5">
          <ReadRow label="Country" value={block.country} />
          <ReadRow label="Serviceable Ports" value={ports} />
        </div>
        <div className="flex gap-1">
          <button onClick={onEdit} disabled={!onEdit} title="Edit" className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-30"><Pencil className="size-3.5" /></button>
          <button onClick={onDelete} disabled={!onDelete} title={onDelete ? "Remove country" : "An agency needs at least one country"} className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-red-600 disabled:opacity-30"><Trash2 className="size-3.5" /></button>
        </div>
      </div>
      <div className="mt-3 space-y-1.5">
        <ReadCheck checked={block.preferredForCountry} label="Preferred agent for this country" />
        <ReadCheck checked={block.primary} label="Primary country" />
      </div>
    </div>
  );
}

function BlockForm({
  initial,
  isAdd,
  isNew,
  usedCountries,
  onSave,
  onCancel,
  onDelete,
}: {
  initial: CountryBlock;
  isAdd: boolean;
  isNew: boolean;
  usedCountries: string[];
  onSave: (b: CountryBlock) => void;
  onCancel: () => void;
  onDelete?: () => void;
}) {
  const store = useAgencyStore();
  const [b, setB] = useState<CountryBlock>(initial);
  const [err, setErr] = useState("");
  const countries = allCountries(store).filter((c) => !usedCountries.includes(c));
  const ports = b.country ? portsOfCountry(store, b.country) : [];
  const lockedPrimary = initial.primary; // the primary country cannot be unticked, the user ticks another block instead

  const save = () => {
    if (!b.country) return setErr("Select a country");
    if (!b.allPorts && b.ports.length === 0) return setErr("Select at least one port, or tick " + (isAdd ? "All Ports" : "Select all ports"));
    onSave(b);
  };

  return (
    <div className="rounded-md border border-blue-200 bg-white p-3 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-[12px] font-medium text-gray-500">{isNew ? "New country" : "Edit country"}</span>
        {isAdd && (
          <div className="flex gap-1">
            <button onClick={save} title="Confirm country" className="rounded p-1 text-emerald-600 hover:bg-emerald-50"><Check className="size-4" /></button>
            <button onClick={isNew ? onCancel : onDelete ?? onCancel} title={isNew ? "Discard" : "Remove country"} className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-red-600"><Trash2 className="size-4" /></button>
          </div>
        )}
      </div>
      <div className="space-y-3">
        <div>
          <label className={labelCls}>Country *</label>
          <select
            value={b.country}
            onChange={(e) => setB({ ...b, country: e.target.value, ports: [] })}
            className="h-8 w-full rounded-md border border-gray-300 bg-white px-2 text-[13px]"
          >
            <option value="">Select country</option>
            {[...(b.country && !countries.includes(b.country) ? [b.country] : []), ...countries].map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <label className="flex items-center gap-2 text-gray-700">
          <Checkbox checked={b.allPorts} onCheckedChange={(v) => setB({ ...b, allPorts: v === true, ports: [] })} />
          {isAdd ? "All Ports" : "Select all ports"}
        </label>
        <div>
          <label className={labelCls}>Serviceable Ports</label>
          <div className={cn("flex min-h-8 flex-wrap gap-1.5 rounded-md border border-gray-300 p-1.5", b.allPorts && "bg-gray-50 opacity-60")}>
            {!b.country && <span className="px-1 py-0.5 text-[12px] text-gray-400">Select a country first</span>}
            {ports.map((p) => {
              const on = b.allPorts || b.ports.includes(p);
              return (
                <button
                  key={p}
                  type="button"
                  disabled={b.allPorts}
                  onClick={() => setB({ ...b, ports: on ? b.ports.filter((x) => x !== p) : [...b.ports, p] })}
                  className={cn("rounded-full border px-2.5 py-0.5 text-[12px]", on ? "border-blue-300 bg-blue-50 text-blue-700" : "border-gray-200 text-gray-600 hover:bg-gray-50")}
                >
                  {p}
                </button>
              );
            })}
          </div>
        </div>
        {/* AC 2 and AC 5 */}
        <div className="space-y-2 pt-1">
          <label className="flex items-center gap-2 text-gray-700">
            <Checkbox checked={b.preferredForCountry} onCheckedChange={(v) => setB({ ...b, preferredForCountry: v === true })} />
            Preferred agent for this country
          </label>
          <label className="flex items-center gap-2 text-gray-700" title={lockedPrimary ? "To change the primary country, tick it on another country block" : undefined}>
            <Checkbox
              checked={b.primary}
              disabled={lockedPrimary}
              onCheckedChange={(v) => v === true && setB({ ...b, primary: true })}
            />
            Primary country
          </label>
        </div>
        {err && <div className="text-[12px] text-red-600">{err}</div>}
        {!isAdd && (
          <div className="flex gap-2">
            <button onClick={save} className="rounded bg-[#ffd700] px-3 py-1 text-[12px] font-medium text-black hover:bg-[#e6c200]">Save Country</button>
            <button onClick={onCancel} className="rounded border border-gray-300 px-3 py-1 text-[12px] text-gray-600 hover:bg-gray-50">Cancel</button>
          </div>
        )}
      </div>
    </div>
  );
}
