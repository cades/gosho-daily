const TAIPEI_OFFSET_MS = 8 * 60 * 60 * 1000;

export function formatTaipeiDateTime(date: Date): string {
  const shifted = new Date(date.getTime() + TAIPEI_OFFSET_MS);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${shifted.getUTCFullYear()}-${pad(shifted.getUTCMonth() + 1)}-${pad(shifted.getUTCDate())} ${pad(shifted.getUTCHours())}:${pad(shifted.getUTCMinutes())}`;
}
