export const PERIODS = [
  { key: "sado", title: "佐渡時期", name: "佐渡" },
  { key: "minobu", title: "身延時期", name: "身延" },
] as const;

export type PeriodKey = (typeof PERIODS)[number]["key"];

const YEAR_ROUTE_ID = new RegExp(
  `^(${PERIODS.map((p) => p.key).join("|")})-(\\d{4})$`,
);

export function yearRoute(
  routeId: string,
): { period: PeriodKey; year: string } | null {
  const match = YEAR_ROUTE_ID.exec(routeId);
  return match ? { period: match[1] as PeriodKey, year: match[2] } : null;
}
