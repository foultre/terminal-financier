import { useState } from "react";
import { useTerminal } from "@/state/store";
import { WIDGETS } from "@/widgets/registry";

/** Name of the current workspace and what can be done with its layout. */
export function WorkspaceBar() {
  const workspaces = useTerminal((s) => s.workspaces);
  const activeId = useTerminal((s) => s.activeId);
  const st = useTerminal.getState();
  const [menu, setMenu] = useState(false);
  const active = workspaces.find((w) => w.id === activeId);
  return (
    <div className="flex items-center h-[36px] flex-none px-3" data-testid="ws-bar">
      <h1 className="flex-1 text-sm font-semibold truncate">{active?.name}</h1>
      <div className="relative flex items-center gap-1 ">
        <button className="btn" onClick={() => setMenu((m) => !m)} aria-haspopup>+ Panel</button>
        <button className="btn" title="Save the current layout as a new personal workspace"
          onClick={() => { const n = prompt("Name of the new workspace", `${active?.name ?? "My"} (copy)`); if (n) st.saveAs(n); }}>Save as</button>
        {active?.preset ? (
          <button className="btn" title="Restore the original layout of this preset" onClick={() => st.resetWorkspace(active.id)}>Reset</button>
        ) : (
          <>
            <button className="btn" onClick={() => { const n = prompt("Rename workspace", active?.name); if (n && active) st.renameWorkspace(active.id, n); }}>Rename</button>
            <button className="btn btn-danger" onClick={() => active && confirm(`Delete workspace "${active.name}"?`) && st.deleteWorkspace(active.id)}>Delete</button>
          </>
        )}
        {menu && (
          <div className="absolute right-0 top-[30px] z-50 w-[480px] rounded-md max-h-[70vh] overflow-y-auto bg-panel border border-line2 shadow-2xl" onMouseLeave={() => setMenu(false)}>
            {Object.values(WIDGETS).map((w) => (
              <button key={w.type} className="flex w-full items-center gap-2 px-3 h-[28px] hover:bg-head text-left"
                onClick={() => { st.addPanel(w.type); setMenu(false); }}>
                <span className="num text-2xs text-mute w-[56px]">{w.mnemo}</span>
                <span className="text-fg text-xs w-[150px] truncate">{w.title}</span>
                <span className="text-mute text-2xs truncate flex-1">{w.desc}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
