import { scheduleInputSchema } from "./settings";
import type { ScheduleInput } from "./settings";

function numberField(formData: FormData, name: string): number {
  const value = formData.get(name);
  return typeof value === "string" && value.trim() !== ""
    ? Number(value)
    : Number.NaN;
}

export function parseScheduleForm(formData: FormData): ScheduleInput | null {
  const route = formData.get("routeId");
  const parsed = scheduleInputSchema.safeParse({
    intervalDays: numberField(formData, "intervalDays"),
    sendMinute: numberField(formData, "sendMinute"),
    routeId: typeof route === "string" && route !== "" ? route : null,
  });
  return parsed.success ? parsed.data : null;
}
