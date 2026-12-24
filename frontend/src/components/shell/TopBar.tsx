import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useApi } from "@/lib/hooks";
import { api } from "@/lib/api";
import { useTerminal } from "@/state/store";
import { CommandBar } from "./CommandBar";

interface AlertEvent { id: number; message: string; triggered_at: string; seen: number }

const CLOCKS = [
  { label: "NY", tz: "America/New_York" }, { label: "LDN", tz: "Europe/London" }, { label: "PAR", tz: "Europe/Paris" },
  { label: "TKY", tz: "Asia/Tokyo" }, { label: "HKG", tz: "Asia/Hong_Kong" },
];

function Clock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 5000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="hidden xl:flex items-center gap-4 num text-xs flex-none">
      {CLOCKS.map((c) => (
        <span key={c.label} className="text-dim">
          <span className="text-mute mr-1">{c.label}</span>
          {now.toLocaleTimeString("en-GB", { timeZone: c.tz, hour: "2-digit", minute: "2-digit" })}
        </span>
      ))}
    </div>
  );
}

export function TopBar() {
  const events = useApi<AlertEvent[]>("/api/alerts/events?unseen=true&limit=20", 20_000);
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const unseen = events.data ?? [];
  const setActive = useTerminal((s) => s.setActive);
  const setHelp = useTerminal((s) => s.setHelp);
  return (
    <div className="flex items-center h-[44px] flex-none border-b border-line px-3 gap-4 relative">
      <span className="w-[148px] flex-none text-sm font-semibold select-none">Terminal Financier</span>
      <CommandBar />
      <Clock />
      <button className="btn" onClick={() => setHelp(true)} title="Command reference (F1 / HELP)">Help</button>
      <button className={`btn ${unseen.length ? "border-warn text-warn" : ""}`} onClick={() => setOpen((o) => !o)} data-testid="alerts-bell"
        title="Triggered alerts">
        Alerts {unseen.length > 0 && <span className="num ml-1 bg-warn text-black px-1">{unseen.length}</span>}
      </button>
      {open && (
        <div className="absolute right-2 top-[42px] z-50 w-[420px] bg-panel border border-warn/60 shadow-2xl">
          <div className="flex items-center justify-between px-2 h-[34px] bg-head">
            <span className="text-warn text-xs">Triggered alerts</span>
            <div className="flex gap-1">
              <button className="btn" onClick={async () => { await api.post("/api/alerts/events/seen", {}); qc.invalidateQueries({ queryKey: ["/api/alerts/events?unseen=true&limit=20"] }); }}>Mark all read</button>
              <button className="btn" onClick={() => { setActive("alerts"); setOpen(false); }}>Manage</button>
            </div>
          </div>
          {unseen.length === 0 && <div className="empty">No new alert.</div>}
          {unseen.map((e) => (
            <div key={e.id} className="px-2 py-1 border-b border-line text-xs">
              <div className="text-fg">{e.message}</div>
              <div className="text-mute num text-2xs">{e.triggered_at} UTC</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
