import { Prisma } from "./generated/prisma/client";

/** A write that broke a unique constraint (Prisma's P2002). */
export function isUniqueViolation(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

/**
 * Stands in for `createMany({ skipDuplicates: true })`, which SQLite lacks:
 * runs the create and answers false instead of throwing when the row is
 * already there.
 */
export async function createOrSkip(create: () => Promise<unknown>): Promise<boolean> {
  try {
    await create();
    return true;
  } catch (error) {
    if (isUniqueViolation(error)) return false;
    throw error;
  }
}
