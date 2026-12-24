import { MODULES } from "@/lib/commands";
import { useTerminal } from "@/state/store";

const ITEMS = MODULES.filter((m) => m.cmd !== "CMDTY" && m.cmd !== "SRC");
const SHORT: Record<string, string> = {
  daily: "Briefing", global: "Markets", equity: "Equities", news: "News", macro: "Economy", fixed: "Rates & bonds", etf: "ETFs & funds",
  crypto: "Crypto", fxcmdty: "FX & commodities", cb: "Central banks", portfolio: "Portfolio", calendar: "Calendar",
  valuation: "Valuation", alerts: "Alerts & sources",
};

function Item({ id, label, hint, title }: { id: string; label: string; hint?: string; title: string }) {
  const active = useTerminal((s) => s.activeId === id);
  return (
    <button onClick={() => useTerminal.getState().setActive(id)} title={title} aria-current={active ? "page" : undefined}
      className={`flex items-center gap-2 px-3 h-[32px] flex-none w-full text-left text-sm border-l-2 ${active ? "border-amber bg-head text-fg font-semibold" : "border-transparent text-dim hover:text-fg hover:bg-panel"}`}>
      <span className="truncate flex-1">{label}</span>
      {hint && <span className="text-2xs text-mute num font-normal">{hint}</span>}
    </button>
  );
}

/** The only navigation: one row per module, then the user's own workspaces. */
export function NavBar() {
  const workspaces = useTerminal((s) => s.workspaces);
  const own = workspaces.filter((w) => !w.preset);
  const alt = (id: string) => { const i = workspaces.findIndex((w) => w.id === id); return i >= 0 && i < 9 ? ` / Alt+${i + 1}` : ""; };
  return (
    <nav className="w-[176px] flex-none border-r border-line flex flex-col overflow-y-auto py-1.5" aria-label="Modules" data-testid="nav">
      {ITEMS.map((m) => <Item key={m.cmd} id={m.ws} label={SHORT[m.ws] ?? m.label} hint={m.key} title={`${m.label} — command ${m.cmd}${m.key ? ` / ${m.key}` : ""}${alt(m.ws)}`} />)}
      {own.length > 0 && <div className="lbl px-3 pt-4 pb-1">My workspaces</div>}
      {own.map((w) => <Item key={w.id} id={w.id} label={w.name} title={`${w.name}${alt(w.id)}`} />)}
      <div className="mt-auto px-3 pt-3 text-2xs text-mute">Free public data, delayed unless marked real-time. Not investment advice.</div>
    </nav>
  );
}
