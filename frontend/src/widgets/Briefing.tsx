import { useState } from "react";
import type { WidgetProps } from "./registry";
import { useEnv } from "@/lib/hooks";
import { openChart } from "@/lib/navigate";
import { useReportProv } from "@/components/shell/Panel";
import { ErrorState, Loading } from "@/components/ui/States";
import { Move } from "@/components/ui/Num";
import { Spark } from "@/components/ui/Spark";
import { ago, bp, dirClass, fmt, pct, px } from "@/lib/format";
import { useTerminal } from "@/state/store";

interface Statement { kind: "fact" | "calculation" | "interpretation"; text: string }
interface Figure { symbol: string; name: string; price: number | null; change_pct: number | null; change_bp: number | null; spark: number[]; market_time: number | null; live: boolean; above_sma200: boolean | null }
interface Region { region: string; up: number; total: number; live: number; last_close: number | null }
interface Row { symbol: string; name: string; change_pct: number | null; change_bp?: number | null }
interface Brief {
  headline: { tone: "up" | "down" | "mixed"; title: string; detail: string } | null;
  regions: Region[];
  key: Figure[];
  statements: Statement[];
  unusual: (Row & { zscore: number })[];
  disclaimer: string;
  sections: Record<string, Row[]>;
}
interface Event { type: string; time: string; title: string; country?: string; symbol?: string; consensus?: string | null; prior?: string | null; all_day?: boolean }
interface Agenda { events: Event[]; news: { title: string; url: string; source: string; published: number }[] }

const CHIP: Record<string, string> = { fact: "chip-fact", calculation: "chip-calc", interpretation: "chip-interp" };
const SHORT: Record<string, string> = { "^TNX": "US 10Y yield", "CL=F": "WTI oil", "^VIX": "VIX (volatility)" };
const REGION: Record<string, string> = { Americas: "Americas", EMEA: "Europe", "Asia-Pacific": "Asia" };
/** A rise in yields or volatility is neither good nor bad in itself: no green or red. */
const NEUTRAL = new Set(["^TNX", "^VIX"]);

const day = (t: number, tz: string) => new Date(t * 1000).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: tz });

function eventTime(e: Event, tz: string) {
  const d = new Date(e.time);
  const date = d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", timeZone: e.all_day ? "UTC" : tz });
  return e.all_day ? date : `${date}, ${d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: tz })}`;
}

function KeyFigure({ f, tz }: { f: Figure; tz: string }) {
  const color = NEUTRAL.has(f.symbol) ? "text-fg" : dirClass(f.change_pct);
  return (
    <button className="brief-figure" onClick={() => openChart(f.symbol)} title={`${f.name}: last 3 months. Click to open the chart.`}>
      <div className="brief-name truncate">{SHORT[f.symbol] ?? f.name}</div>
      <div className={`brief-move num ${color}`}>{f.change_bp != null ? bp(f.change_bp, 1) : pct(f.change_pct)}</div>
      <div className="flex items-center justify-between gap-2">
        <span className="num text-sm text-fg">{px(f.price)}{f.change_bp != null && "%"}</span>
        <Spark data={f.spark} w={56} color="var(--mute)" />
      </div>
      <div className="text-2xs text-mute truncate">
        {f.live ? "Live" : f.market_time ? <span title="Last close">{day(f.market_time, tz)}</span> : ""}
        {f.above_sma200 !== null && <span title="Position versus the 200-day moving average, a common gauge of the long-term trend"> · {f.above_sma200 ? "above" : "below"} 200d</span>}
      </div>
    </button>
  );
}

/** Unusual moves first, then the largest ones: always three lines. */
function movers(d: Brief) {
  const seen = new Set(d.unusual.map((u) => u.symbol));
  const largest = Object.entries(d.sections).filter(([g]) => g !== "us_yields").flatMap(([, rs]) => rs)
    .filter((r) => r.change_pct !== null && r.symbol !== "^VIX" && !seen.has(r.symbol))
    .sort((a, b) => Math.abs(b.change_pct!) - Math.abs(a.change_pct!));
  return [...d.unusual, ...largest].slice(0, 3) as (Row & { zscore?: number })[];
}

export default function Briefing(_: WidgetProps) {
  const q = useEnv<Brief>("/api/briefing", { refresh: 60_000 });
  const next = useEnv<Agenda>("/api/briefing/agenda", { refresh: 300_000 });
  useReportProv(q.data);
  const tz = useTerminal((s) => s.tz);
  const [details, setDetails] = useState(false);
  if (q.isLoading) return <Loading label="Building briefing" />;
  if (q.isError && !q.data) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  const d = q.data!.data;
  const pending = (what: string) => <div className="text-sm text-mute py-1">{next.isLoading ? "Loading…" : next.isError ? `${what} unavailable right now.` : `No ${what.toLowerCase()} to report.`}</div>;
  return (
    <div className="brief">
      <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-2">
        <div>
          <h2 className={`brief-title ${d.headline ? { up: "up", down: "down", mixed: "text-fg" }[d.headline.tone] : ""}`}>{d.headline?.title ?? "Market data unavailable"}</h2>
          <div className="text-sm text-dim">{d.headline?.detail}</div>
        </div>
        <div className="flex gap-6">
          {d.regions.map((r) => (
            <div key={r.region} title="Indices up / tracked, in the latest session of each market">
              <div className="text-sm"><span className="text-dim">{REGION[r.region] ?? r.region}</span> <span className="num font-semibold">{r.up}/{r.total} up</span></div>
              <div className="text-2xs text-mute">{r.live ? `${r.live} of ${r.total} open now` : r.last_close ? `Closed, ${day(r.last_close, tz)}` : ""}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="brief-figures">{d.key.map((f) => <KeyFigure key={f.symbol} f={f} tz={tz} />)}</div>

      <div className="brief-lists">
        <section>
          <h3>Biggest moves</h3>
          {movers(d).map((m) => (
            <button key={m.symbol} className="brief-row hover:underline" onClick={() => openChart(m.symbol)}>
              <span className="flex-1 truncate">{m.name}</span>
              {m.zscore !== undefined && <span className="chip text-warn" title={`${fmt(Math.abs(m.zscore), 1)} standard deviations from its usual daily move over one year`}>unusual</span>}
              <Move pct={m.change_pct} bp={m.change_bp} />
            </button>
          ))}
        </section>
        <section>
          <h3>Coming up</h3>
          {!next.data?.data.events.length && pending("Major event")}
          {next.data?.data.events.map((e) => (
            <div key={e.time + e.title} className="brief-row">
              <span className="num text-mute w-[104px] flex-none whitespace-nowrap">{eventTime(e, tz)}</span>
              <span className="flex-1 truncate" title={e.title}><span className="text-info">{e.country ?? e.symbol}</span> {e.title}</span>
              {(e.consensus || e.prior) && <span className="num text-mute">{e.consensus ? `exp. ${e.consensus}` : `prev. ${e.prior}`}</span>}
            </div>
          ))}
        </section>
        <section>
          <h3>Worth reading</h3>
          {!next.data?.data.news.length && pending("Market headline")}
          {next.data?.data.news.map((n) => (
            <a key={n.url} className="brief-row hover:underline" href={n.url} target="_blank" rel="noreferrer" title={`${n.title} — ${n.source}`}>
              <span className="flex-1 truncate">{n.title}</span>
              <span className="text-mute text-2xs whitespace-nowrap">{n.source.split(" - ")[0]}, {ago(n.published)}</span>
            </a>
          ))}
        </section>
      </div>

      <div>
        <button className="text-xs text-mute hover:text-fg" aria-expanded={details} onClick={(e) => { const el = e.currentTarget; setDetails(!details); requestAnimationFrame(() => el.scrollIntoView({ block: details ? "nearest" : "start" })); }}>{details ? "Hide" : "Show"} all facts and calculations</button>
        {details && (
          <>
            <div className="grid grid-cols-2 gap-x-8 gap-y-1 mt-2 text-xs">
              {d.statements.map((s, i) => (
                <div key={i} className="flex gap-2 items-start"><span className={`chip ${CHIP[s.kind]}`}>{s.kind}</span><span>{s.text}</span></div>
              ))}
            </div>
            <div className="disclaimer mt-2">{d.disclaimer}</div>
          </>
        )}
      </div>
    </div>
  );
}
