import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useApi } from "@/lib/hooks";
import { useTerminal } from "@/state/store";

interface Src { details?: string[]; id: string; name: string; health: string; calls: number; failures: number; last_error?: string }

export function StatusBar() {
  const src = useApi<Src[]>("/api/sources", 30_000);
  const health = useApi<{ status: string; cache: { hits: number; misses: number; refreshed: number } }>("/api/health", 10_000);
  // The API serves slow-moving data at once and refreshes it in the background: reload when newer data has arrived.
  const qc = useQueryClient();
  const refreshed = health.data?.cache.refreshed;
  const seen = useRef<number>();
  useEffect(() => {
    if (seen.current !== undefined && refreshed !== undefined && refreshed !== seen.current) {
      qc.invalidateQueries({ predicate: (q) => q.queryKey[0] !== "/api/health" });
    }
    seen.current = refreshed;
  }, [refreshed, qc]);
  const links = useTerminal((s) => s.links);
  const setActive = useTerminal((s) => s.setActive);
  const list = src.data ?? [];
  const bad = list.filter((s) => s.health === "error" || s.health === "unavailable");
  const warn = list.filter((s) => s.health === "limited" || s.health === "partial");
  return (
    <div className="flex items-center h-[26px] flex-none border-t border-line px-3 gap-4 text-2xs text-mute" data-testid="status-bar">
      <span className={health.isError ? "text-down" : "text-dim"}>● {health.isError ? "Server offline" : "Server online"}</span>
      <button className="hover:text-fg" onClick={() => setActive("alerts")} title={bad.map((b) => `${b.name}: ${b.last_error}`).join("\n")}>
        {list.filter((s) => s.health === "ok").length} sources ok
        {bad.length > 0 && <span className="text-down"> · {bad.length} in error ({bad.map((b) => b.id).join(", ")})</span>}
        {warn.length > 0 && <span className="text-warn"> · {warn.length} degraded ({warn.map((b) => b.id).join(", ")})</span>}
      </button>
      <span className="flex-1" />
      <span className="flex gap-2">
        {(Object.keys(links) as (keyof typeof links)[]).map((g) => (
          <span key={g} className="flex items-center gap-1"><span className={`link-chip link-${g}`} />{links[g]}</span>
        ))}
      </span>
      <span>Ctrl+K command · F1–F12 pages · Esc back</span>
    </div>
  );
}
