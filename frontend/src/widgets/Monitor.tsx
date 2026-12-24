import { useMemo } from "react";
import type { WidgetProps } from "./registry";
import { useEnv, useWidth } from "@/lib/hooks";
import type { MonitorRow } from "@/lib/types";
import { useReportProv } from "@/components/shell/Panel";
import { DataTable, type Col } from "@/components/ui/DataTable";
import { Chg, Move, Px } from "@/components/ui/Num";
import { Spark } from "@/components/ui/Spark";
import { ErrorState, Loading } from "@/components/ui/States";
import { Seg } from "@/components/ui/Tabs";
import { useTerminal } from "@/state/store";
import { fmt, ts } from "@/lib/format";

const GROUPS = [
  { id: "indices", label: "Indices" }, { id: "fx", label: "FX" }, { id: "commodities", label: "Cmdty" },
  { id: "us_yields", label: "UST" }, { id: "crypto", label: "Crypto" }, { id: "sectors_us", label: "Sectors" },
];

/** Panel width (px) from which each optional column is shown: the most useful ones stay in a narrow panel. */
const MIN_WIDTH: Record<string, number> = { YTD: 440, "1W": 510, "1M": 580, spark: 668, "1Y": 740, change: 820, market_time: 910, unit: 1060 };
const perf = (k: string) => ({
  value: (r: MonitorRow) => r.perf_bp?.[k] ?? r.perf?.[k],
  render: (r: MonitorRow) => <Move pct={r.perf?.[k]} bp={r.perf_bp?.[k]} dp={1} />,
});

export default function Monitor({ panel }: WidgetProps) {
  const group = (panel.config?.group as string) ?? "indices";
  const setCfg = useTerminal((s) => s.setPanelConfig);
  const setLink = useTerminal((s) => s.setLink);
  const q = useEnv<MonitorRow[]>(`/api/market/monitor/${group}`, { refresh: 60_000 });
  useReportProv(q.data);
  const [box, width] = useWidth<HTMLDivElement>();
  const cols = useMemo<Col<MonitorRow>[]>(() => {
    const c: Col<MonitorRow>[] = [
      { key: "name", label: "Name", align: "l", render: (r) => (
        <span title={`${r.symbol}${r.note ? " — " + r.note : ""}${r.contract ? " — " + r.contract : ""}`}>
          <span className="inline-block max-w-[190px] truncate align-bottom">{r.name}</span>{(r.note || r.kind === "future") && <span className="text-warn ml-0.5">*</span>}
        </span>) },
      { key: "price", label: group === "us_yields" ? "Yield" : "Last", render: (r) => <Px v={r.price} /> },
      { key: "change", label: "Net", render: (r) => <Chg v={r.change} dp={group === "fx" ? 4 : 2} /> },
      { key: "change_pct", label: "1D", render: (r) => <Move pct={r.change_pct} bp={r.change_bp} /> },
      { key: "1W", label: "1W", ...perf("1W") },
      { key: "1M", label: "1M", ...perf("1M") },
      { key: "YTD", label: "YTD", ...perf("YTD") },
      { key: "1Y", label: "1Y", ...perf("1Y") },
      { key: "spark", label: "3M", render: (r) => <Spark data={r.spark} /> },
    ];
    if (group === "commodities") c.splice(1, 0, { key: "unit", label: "Unit", align: "l", render: (r) => <span className="text-mute text-2xs">{String(r.unit ?? "")}</span> });
    c.push({ key: "market_time", label: "Time", value: (r) => r.market_time ?? 0, render: (r) => (
      <span className="text-mute num text-2xs" title={r.delay_minutes ? `Delayed ${r.delay_minutes} min` : r.realtime ? "Real-time" : r.price_source === "history" ? "From price history, delay not stated" : "Delayed/EOD"}>
        {ts(r.market_time).slice(11) || ts(r.market_time)}{r.delay_minutes ? <span className="text-warn"> d</span> : null}
      </span>) });
    return c.filter((x) => width >= (MIN_WIDTH[x.key] ?? 0));
  }, [group, width]);
  return (
    <div className="flex flex-col h-full">
      <div className="toolbar">
        <Seg opts={GROUPS} value={group as never} onChange={(g) => setCfg(panel.i, { group: g })} />
        {q.data && group === "commodities" && <span className="text-2xs text-warn ml-1">* futures, front month</span>}
        {q.data && group === "indices" && <span className="text-2xs text-mute ml-1">* see note (hover)</span>}
      </div>
      <div className="flex-1 overflow-auto" ref={box}>
        {q.isLoading ? <Loading /> : q.isError && !q.data ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : (
          <DataTable rows={q.data?.data ?? []} cols={cols} rowKey={(r) => r.symbol} onRow={(r) => setLink("C", r.symbol)}
            group={(r) => (r.region as string) ?? (r.group as string)} />
        )}
      </div>
      {q.data && <div className="px-2 py-0.5 text-2xs text-mute border-t border-line truncate" title={q.data.provenance.note ?? ""}>
        Click a row to chart it (link group C). Vol 1Y avg: {fmt((q.data.data.reduce((s, r) => s + (r.vol_1y ?? 0), 0) / Math.max(1, q.data.data.length)), 1)}% · {q.data.provenance.note}
      </div>}
    </div>
  );
}
