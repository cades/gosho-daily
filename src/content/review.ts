import type { GoshoStatus } from "~/gosho-db";

export const isUnderReview = (status: GoshoStatus): boolean =>
  status !== "APPROVED";
