function halves(value: number, unit: string, halfUnit: string): string {
  const rounded = Math.round(value * 2) / 2;
  const whole = Math.floor(rounded);
  return rounded === whole ? `約 ${whole} ${unit}` : `約 ${whole} ${halfUnit}`;
}

export function finishEstimate(
  remaining: number,
  intervalDays: number,
): string {
  const days = (remaining - 1) * intervalDays + 1;
  if (days < 14) return `約 ${days} 天`;
  if (days < 60) return `約 ${Math.round(days / 7)} 週`;
  if (days < 365) return halves(days / 30, "個月", "個半月");
  return halves(days / 365, "年", "年半");
}
