import { describe, expect, it } from "vitest";
import { PRESETS, upgradePresets, type Workspace } from "./presets";

const daily = PRESETS.find((p) => p.id === "daily")!;
const old = (extra: Partial<Workspace> = {}): Workspace => ({ ...daily, rev: undefined, panels: daily.panels.slice(0, 2), ...extra });

describe("preset upgrade", () => {
  it("replaces an untouched copy of a redesigned preset", () => {
    const out = upgradePresets([old()]);
    expect(out).toHaveLength(1);
    expect(out[0].panels).toEqual(daily.panels);
  });
  it("keeps a customised copy as a personal workspace", () => {
    const out = upgradePresets([old({ updatedAt: 5 })]);
    expect(out.map((w) => [w.id, w.preset, w.panels.length])).toEqual([["daily", true, daily.panels.length], ["daily-previous", false, 2]]);
    expect(out[0].updatedAt).toBe(6);
  });
  it("leaves everything else alone, and does nothing the second time", () => {
    const own: Workspace = { id: "mine", name: "Mine", preset: false, panels: [] };
    const once = upgradePresets([own, old({ updatedAt: 5 })]);
    expect(once[0]).toBe(own);
    expect(upgradePresets(once)).toEqual(once);
  });
});
