export type DayRings = { xin: boolean; xing: boolean; xueCount: number };

export function ringFill(r: DayRings): { xin: 0 | 1; xing: 0 | 1; xue: 0 | 1 } {
  return {
    xin: r.xin ? 1 : 0,
    xing: r.xing ? 1 : 0,
    xue: r.xueCount >= 1 ? 1 : 0,
  };
}

export function xueBadge(count: number): string | null {
  return count >= 2 ? `×${count}` : null;
}

export function cheerLine(r: DayRings): string | null {
  if (!r.xin || !r.xing || r.xueCount < 1) return null;
  if (r.xueCount === 1) return "三個圈都畫滿了！";
  if (r.xueCount === 2) return "三個圈都畫滿了，還多讀了一段！";
  return `三個圈都畫滿了，還多讀了 ${r.xueCount - 1} 段！`;
}

export function missingRingPrompt(r: DayRings): string | null {
  if (!r.xin && !r.xing) {
    return "還差「信」和「行」：勤行打個勾，再寫下今天想挑戰的事？";
  }
  if (!r.xin) return "還差「信」：替早晨的勤行打個勾？";
  if (!r.xing) return "還差「行」：寫下今天想挑戰的事？";
  return null;
}

export function monthSummaryLine(s: {
  gongyoDays: number;
  goals: number;
  readings: number;
}): string | null {
  const parts = [
    s.gongyoDays > 0 ? `勤行 ${s.gongyoDays} 天` : null,
    s.goals > 0 ? `訂了 ${s.goals} 個挑戰` : null,
    s.readings > 0 ? `讀了 ${s.readings} 段` : null,
  ].filter((part) => part !== null);
  return parts.length > 0 ? `這個月：${parts.join("・")}` : null;
}
