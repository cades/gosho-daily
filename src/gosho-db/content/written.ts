import { z } from "zod";

export const writtenSchema = z.object({
  text: z.string(),
  sortDate: z.string().nullable(),
  precision: z.enum(["day", "month", "season", "year", "unknown"]),
  leapMonth: z.boolean(),
});
