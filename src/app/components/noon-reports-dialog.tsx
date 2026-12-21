import React from "react";
import { Eye } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "./ui/dialog";
import { cn } from "./ui/utils";
import { fmtNum, fmtPositionDM, fmtReportDate, fmtUtc, noonReportsForVoyage, noonSummary, type NoonReport } from "./noon-report-data";

// Voyage header (v2.0): the "Noon Reports" text button, the list of the voyage's noon reports
// (Date, Source, Summary, Eye) and the detail pop-up opened from the Eye icon.

const SOURCE_STYLE: Record<string, string> = {
  Coach: "border-sky-200 bg-sky-50 text-sky-700",
  Navis: "border-teal-200 bg-teal-50 text-teal-700",
};

function SourceBadge({ source }: { source: string }) {
  return <span className={cn("rounded border px-1.5 py-0.5 text-[11px] font-medium", SOURCE_STYLE[source])}>{source}</span>;
}

function Section({ title, rows }: { title: string; rows: [string, string | null | undefined][] }) {
  return (
    <div className="rounded border border-gray-200 bg-white">
      <div className="border-b border-gray-100 bg-gray-50 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-gray-500">{title}</div>
      <dl className="divide-y divide-gray-100">
        {rows.map(([label, value]) => (
          <div key={label} className="grid grid-cols-[150px_1fr] gap-2 px-3 py-1.5 text-[12px]">
            <dt className="text-gray-500">{label}</dt>
            <dd className={cn("font-medium", value ? "text-gray-900" : "text-gray-300")}>{value || "–"}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function NoonReportDialog({ report, vessel, voyageNumber, onClose }: { report: NoonReport; vessel: string; voyageNumber: string; onClose: () => void }) {
  const r = report;
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent onOpenAutoFocus={(e) => e.preventDefault()} className="sm:max-w-[820px] w-[96vw] p-0 gap-0 overflow-hidden flex flex-col max-h-[90vh] z-[302]">
        <div className="border-b border-gray-200 px-6 pt-5 pb-3">
          <DialogTitle className="flex flex-wrap items-center gap-2 text-[16px] font-semibold text-gray-900">
            Noon Report · {fmtReportDate(r.at)}
            <SourceBadge source={r.source} />
            <span className={cn("rounded px-2 py-0.5 text-[11px] font-medium", r.atSea ? "bg-blue-100 text-blue-800" : "bg-amber-100 text-amber-800")}>
              {r.atSea ? "At sea" : "In port"}
            </span>
          </DialogTitle>
          <DialogDescription className="mt-1 text-[12px] text-gray-500">
            {vessel} · {voyageNumber} · ship time ({fmtUtc(r.utcOffset)}) · covers the last {r.periodH} hours
          </DialogDescription>
        </div>
        <div className="flex-1 overflow-y-auto bg-[#fafafa] px-6 py-4">
          <div className="mb-3 rounded border border-gray-200 bg-white px-3 py-2 text-[12px] text-gray-700">
            <span className="mr-2 text-[11px] font-semibold uppercase tracking-wide text-gray-400">Summary</span>
            {noonSummary(r)}
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <Section
              title="Position and status"
              rows={[
                ["Status", r.atSea ? "At sea" : "In port"],
                ["Activity", r.activity],
                ["Position", fmtPositionDM(r)],
                [r.atSea ? "Next port" : "Port", `${r.portName} (${r.portCode})`],
              ]}
            />
            <Section
              title="Distance and speed"
              rows={[
                ["Period", `${r.periodH} h`],
                ["Distance sailed", fmtNum(r.distSailed, 0, "nm")],
                ["Avg speed", fmtNum(r.avgSpeed, 1, "kn")],
                ["Instructed speed", fmtNum(r.instrSpeed, 1, "kn")],
                ["Distance to go", fmtNum(r.distToGo, 0, "nm")],
              ]}
            />
            <Section
              title="Draft and cargo"
              rows={[
                ["Draft fwd", fmtNum(r.draftFwd, 2, "m")],
                ["Draft aft", fmtNum(r.draftAft, 2, "m")],
                ["Cargo", fmtNum(r.cargo, 0, "MT")],
              ]}
            />
            <Section
              title="Fuel"
              rows={[
                ["Fuel consumed (total)", fmtNum(r.fuelConsumed, 1, "MT")],
                ["Fuel ROB (total)", fmtNum(r.fuelRob, 1, "MT")],
              ]}
            />
            <Section
              title="Weather"
              rows={[
                ["Wind force", r.wind == null ? null : `${r.wind} Bft`],
                ["Wave height", fmtNum(r.wave, 1, "m")],
              ]}
            />
          </div>
          <p className="mt-3 text-[11px] text-gray-400">Received from {r.source}. A "–" means the provider did not send that value.</p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function NoonReportsButton({ voyageNumber, vessel, startDate, endDate }: { voyageNumber: string; vessel: string; startDate: string; endDate: string }) {
  const [open, setOpen] = React.useState(false);
  const [preview, setPreview] = React.useState<NoonReport | null>(null);
  // recomputed each time the list is opened, so a running voyage shows the reports received up to now
  const data = React.useMemo(() => noonReportsForVoyage(voyageNumber, vessel, startDate, endDate), [voyageNumber, vessel, startDate, endDate, open]);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="text-xs font-medium px-2 py-1 bg-white border border-gray-300 rounded shadow-sm flex items-center gap-1 text-gray-700 hover:bg-gray-50">
        Noon Reports
      </button>

      <Dialog open={open} onOpenChange={(o) => { if (!o) { setOpen(false); setPreview(null); } }}>
        <DialogContent onOpenAutoFocus={(e) => e.preventDefault()} className="sm:max-w-[1180px] w-[96vw] p-0 gap-0 overflow-hidden flex flex-col max-h-[88vh] z-[301]">
          <div className="border-b border-gray-200 px-6 pt-5 pb-3">
            <DialogTitle className="flex items-center gap-2 text-[16px] font-semibold text-gray-900">
              Noon Reports
              <span className="text-[12px] font-normal text-gray-500">{vessel} · {voyageNumber}</span>
              <span className="ml-1 rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-600">{data.reports.length}</span>
            </DialogTitle>
            <DialogDescription className="mt-1 text-[12px] text-gray-500">
              From the voyage start ({data.startIso ? fmtReportDate(data.startIso) : "–"}) to{" "}
              {data.atsIso ? <>the ATS of the last port ({fmtReportDate(data.atsIso)})</> : <>now: the vessel has not left the last port yet</>}. Reports after that belong to the next voyage.
            </DialogDescription>
          </div>
          <div className="flex-1 overflow-y-auto">
            {data.reports.length === 0 ? (
              <div className="px-6 py-10 text-center text-[13px] text-gray-400">No noon reports received for this voyage yet.</div>
            ) : (
              <table className="w-full table-fixed text-left text-[12px]">
                <thead className="sticky top-0 z-10 bg-gray-50 text-[10px] uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className="w-[150px] px-4 py-2 font-medium">Date</th>
                    <th className="w-[80px] px-2 py-2 font-medium">Source</th>
                    <th className="px-2 py-2 font-medium">Summary</th>
                    <th className="w-[56px] px-3 py-2 text-right font-medium"><span className="sr-only">Preview</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-gray-800">
                  {data.reports.map((r) => (
                    <tr key={r.id} className="hover:bg-gray-50">
                      <td className="whitespace-nowrap px-4 py-2 align-top">{fmtReportDate(r.at)}</td>
                      <td className="px-2 py-2 align-top"><SourceBadge source={r.source} /></td>
                      <td className="px-2 py-2 align-top leading-snug">{noonSummary(r)}</td>
                      <td className="px-3 py-1.5 text-right align-top">
                        <button
                          type="button"
                          title="Preview"
                          aria-label={`Preview noon report ${fmtReportDate(r.at)}`}
                          onClick={() => setPreview(r)}
                          className="rounded p-1 text-gray-500 hover:bg-gray-100 hover:text-blue-600"
                        >
                          <Eye className="size-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {preview && <NoonReportDialog report={preview} vessel={vessel} voyageNumber={voyageNumber} onClose={() => setPreview(null)} />}
    </>
  );
}
