// Version 2.0 — Settings > Insurance > EWRI Locations (COEMS-26474 criterion 18).
// The list behind the Location(s) field of an EWRI insurance. Only Admin and Super Admin can add, rename
// and delete locations; a location that is selected in an EWRI insurance cannot be deleted.
import { useState } from "react";
import { ChevronLeft, Pencil, Plus, Trash2, Check, X } from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { useLocations, setLocations, useUsedLocations } from "./insurance-financials-v2";

export function SettingsEwriLocations({ onBack }: { onBack: () => void }) {
  const list = useLocations();
  const used = useUsedLocations();
  const [newName, setNewName] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  const exists = (n: string, except?: string) =>
    list.some((l) => l !== except && l.toLowerCase() === n.trim().toLowerCase());

  const add = () => {
    const n = newName.trim();
    if (!n) return;
    if (exists(n)) { setMsg(`"${n}" is already in the list.`); return; }
    setLocations([...list, n]); setNewName(""); setMsg(null);
  };
  const saveEdit = () => {
    const n = editName.trim();
    if (!n || !editing) return;
    if (exists(n, editing)) { setMsg(`"${n}" is already in the list.`); return; }
    setLocations(list.map((l) => (l === editing ? n : l))); setEditing(null); setMsg(null);
  };

  return (
    <div className="flex flex-col h-full bg-[#efefef]">
      <div className="bg-white border-b border-gray-200 px-8 py-3 flex items-center">
        <button onClick={onBack} className="flex items-center gap-1 text-[13px] text-gray-600 hover:text-gray-900 font-medium transition-colors">
          <ChevronLeft className="size-4" />BACK
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-8">
        <div className="max-w-2xl">
          <h2 className="text-[18px] font-semibold text-gray-800">EWRI Locations</h2>
          <p className="text-[13px] text-gray-500 mt-1 mb-5">
            The locations offered in the Location(s) field of an Extra War Risk insurance (EWRI). Only Admin and Super Admin users can add, rename and delete locations.
          </p>

          <div className="flex gap-2 mb-2">
            <Input placeholder="New location, for example Gulf of Aden" value={newName} onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") add(); }} className="bg-white" />
            <Button className="bg-blue-600 hover:bg-blue-700 text-white shrink-0" onClick={add} disabled={!newName.trim()}>
              <Plus className="size-4 mr-1" />Add
            </Button>
          </div>
          {msg && <p className="text-xs text-red-600 mb-2">{msg}</p>}

          <div className="bg-white border border-gray-200 rounded-lg mt-3 divide-y divide-gray-100">
            {list.length === 0 && <p className="p-4 text-sm text-gray-400">No locations yet.</p>}
            {list.map((l) => {
              const inUse = used.includes(l);
              return (
                <div key={l} className="flex items-center gap-3 px-4 py-2.5">
                  {editing === l ? (
                    <>
                      <Input autoFocus value={editName} onChange={(e) => setEditName(e.target.value)}
                        onKeyDown={(e) => { if (e.key === "Enter") saveEdit(); if (e.key === "Escape") setEditing(null); }} className="h-8" />
                      <button className="text-green-600 hover:text-green-700" aria-label="Save" onClick={saveEdit}><Check className="size-4" /></button>
                      <button className="text-gray-400 hover:text-gray-600" aria-label="Cancel" onClick={() => setEditing(null)}><X className="size-4" /></button>
                    </>
                  ) : (
                    <>
                      <span className="flex-1 text-sm text-gray-800">{l}</span>
                      {inUse && <span className="text-[11px] text-gray-400">Used in an EWRI insurance</span>}
                      <button className="text-gray-400 hover:text-blue-600" aria-label={`Rename ${l}`}
                        onClick={() => { setEditing(l); setEditName(l); setMsg(null); }}><Pencil className="size-4" /></button>
                      <button
                        className={inUse ? "text-gray-200 cursor-not-allowed" : "text-gray-400 hover:text-red-600"}
                        aria-label={`Delete ${l}`} disabled={inUse}
                        title={inUse ? "A location that is used in an EWRI insurance cannot be deleted" : "Delete"}
                        onClick={() => setLocations(list.filter((x) => x !== l))}
                      ><Trash2 className="size-4" /></button>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
