import { z } from "zod";

const count = z.number().int().positive();

export const badgeCriteriaSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("readings"), count }),
  z.object({ type: z.literal("gosho"), count }),
  z.object({ type: z.literal("routes"), count }),
  z.object({ type: z.literal("notes"), count }),
  z.object({
    type: z.literal("goshoSet"),
    goshoIds: z.array(z.string().min(1)).min(1),
  }),
  z.object({ type: z.literal("volume"), volume: z.number().int().positive() }),
  z.object({ type: z.literal("allGosho") }),
  z.object({ type: z.literal("route"), routeId: z.string().min(1) }),
  z.object({
    type: z.literal("routeSet"),
    routeIds: z.array(z.string().min(1)).min(1),
  }),
  z.object({ type: z.literal("ringsFullDays"), count }),
  z.object({ type: z.literal("extraReadingDays"), count }),
  z.object({ type: z.literal("gongyoDays"), count }),
  z.object({ type: z.literal("goalDays"), count }),
]);

export type BadgeCriteria = z.infer<typeof badgeCriteriaSchema>;

const badgeSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string(),
  icon: z.string().min(1).optional(),
  criteria: badgeCriteriaSchema,
});

export const badgeFileSchema = z
  .object({
    schemaVersion: z.literal(1),
    badges: z.array(badgeSchema),
  })
  .superRefine((file, ctx) => {
    const seen = new Set<string>();
    file.badges.forEach((badge, index) => {
      if (seen.has(badge.id)) {
        ctx.addIssue({
          code: "custom",
          path: ["badges", index, "id"],
          message: `Duplicate badge id "${badge.id}"`,
        });
      }
      seen.add(badge.id);
    });
  });

export type BadgeFile = z.infer<typeof badgeFileSchema>;

export class BadgeFormatError extends Error {
  readonly issues: string[];

  constructor(issues: string[]) {
    super(`Invalid badges.json:\n${issues.join("\n")}`);
    this.name = "BadgeFormatError";
    this.issues = issues;
  }
}

export function parseBadgeFile(json: unknown): BadgeFile {
  const result = badgeFileSchema.safeParse(json);
  if (!result.success) {
    throw new BadgeFormatError(
      result.error.issues.map(
        (issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`,
      ),
    );
  }
  return result.data;
}
