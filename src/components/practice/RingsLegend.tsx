import { Check } from "lucide-react";
import type { ReactNode } from "react";
import { ringFill, xueBadge } from "~/practice/rings";
import type { DayRings } from "~/practice/rings";

import { RingGlyph } from "./RingGlyph";

function Done() {
  return (
    <>
      <Check size={18} aria-hidden="true" />
      <span className="sr-only">完成</span>
    </>
  );
}

function LegendRow({
  ring,
  label,
  children,
}: {
  ring: "xin" | "xing" | "xue";
  label: string;
  children: ReactNode;
}) {
  return (
    <li className="flex items-center gap-2">
      <RingGlyph ring={ring} />
      <span className="min-w-0 flex-1 text-foreground">{label}</span>
      <span className="flex shrink-0 items-center gap-1 text-sm text-foreground">
        {children}
      </span>
    </li>
  );
}

export function RingsLegend({ rings }: { rings: DayRings }) {
  const fill = ringFill(rings);
  const badge = xueBadge(rings.xueCount);
  return (
    <ul className="min-w-0 flex-1 space-y-3">
      <LegendRow ring="xin" label="勤行">
        {fill.xin === 1 && <Done />}
      </LegendRow>
      <LegendRow ring="xing" label="挑戰">
        {fill.xing === 1 && <Done />}
      </LegendRow>
      <LegendRow ring="xue" label="讀御書">
        {!badge && <span>{rings.xueCount} ／ 1 段</span>}
        {fill.xue === 1 && <Done />}
        {badge && <span>{badge}</span>}
      </LegendRow>
    </ul>
  );
}
