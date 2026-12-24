import { bp, dirClass, pct, px, signed, isNum } from "@/lib/format";
import { useEffect, useRef, useState } from "react";

export function Pct({ v, dp = 2 }: { v: number | null | undefined; dp?: number }) {
  return <span className={`num ${dirClass(v, dp)}`}>{pct(v, dp)}</span>;
}
/** Move of a price in %, or of a yield in basis points. */
export function Move({ pct: p, bp: b, dp = 2 }: { pct: number | null | undefined; bp?: number | null; dp?: number }) {
  return b === null || b === undefined ? <Pct v={p} dp={dp} /> : <span className={`num ${dirClass(b)}`}>{bp(b, dp > 1 ? 1 : 0)}</span>;
}
export function Chg({ v, dp = 2 }: { v: number | null | undefined; dp?: number }) {
  return <span className={`num ${dirClass(v)}`}>{signed(v, dp)}</span>;
}
/** Price that flashes green/red when it changes between refreshes. */
export function Px({ v, fmt = px }: { v: number | null | undefined; fmt?: (x: number | null | undefined) => string }) {
  const prev = useRef<number | null | undefined>(v);
  const [cls, setCls] = useState("");
  useEffect(() => {
    if (isNum(prev.current) && isNum(v) && v !== prev.current) {
      setCls(v > prev.current ? "flash-up" : "flash-dn");
      const t = setTimeout(() => setCls(""), 1200);
      prev.current = v;
      return () => clearTimeout(t);
    }
    prev.current = v;
  }, [v]);
  return <span className={`num ${cls}`}>{fmt(v)}</span>;
}
