import type { Prisma } from "./generated/prisma/client";

type JsonValue = Prisma.JsonValue;

/**
 * D1 is SQLite, which has no array columns, so lists such as paragraph ids
 * are stored as JSON. Reads them back as a typed array.
 */
export function jsonArray<T extends string | number>(value: JsonValue | null | undefined): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}
