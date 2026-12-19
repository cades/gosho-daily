import { awardBadges } from "~/badges/evaluate";
import type { AwardedBadge } from "~/progress/complete";
import { hasRecords } from "~/progress/records";
import type { NoteView } from "~/reading/load";

import type { PrismaClient } from "~/gosho-db";

export const NOTE_MAX_LENGTH = 5000;

export class NoteValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NoteValidationError";
  }
}

export class NoteNotFoundError extends Error {
  constructor() {
    super("Note not found");
    this.name = "NoteNotFoundError";
  }
}

const noteSelect = {
  id: true,
  paragraphId: true,
  body: true,
  createdAt: true,
  updatedAt: true,
} as const;

function validBody(body: string): string {
  const trimmed = body.trim();
  if (trimmed.length === 0) throw new NoteValidationError("Note is empty");
  if (trimmed.length > NOTE_MAX_LENGTH)
    throw new NoteValidationError("Note is too long");
  return trimmed;
}

export async function createNote(
  client: PrismaClient,
  memberId: string,
  input: { readingId: string; paragraphId: string | null; body: string },
): Promise<{
  note: NoteView;
  newBadges: AwardedBadge[];
  badgeEventId: string | null;
}> {
  const body = validBody(input.body);
  const reading = await client.reading.findUnique({
    where: { id: input.readingId },
    select: { paragraphIds: true, retiredAt: true },
  });
  if (
    !reading ||
    (reading.retiredAt &&
      !(await hasRecords(client, input.readingId, memberId)))
  )
    throw new NoteValidationError("Unknown reading");
  if (input.paragraphId && !reading.paragraphIds.includes(input.paragraphId))
    throw new NoteValidationError("Paragraph is not part of this reading");
  const note = await client.note.create({
    data: {
      memberId,
      readingId: input.readingId,
      paragraphId: input.paragraphId,
      body,
    },
    select: noteSelect,
  });
  // Without transactions a failure here leaves the note saved; any badge it
  // earned is awarded at the member's next action, which re-evaluates all.
  const { newBadges, badgeEventId } = await awardBadges(
    client,
    memberId,
    note.createdAt,
  );
  return { note, newBadges, badgeEventId };
}

export async function updateNote(
  client: PrismaClient,
  memberId: string,
  noteId: string,
  body: string,
): Promise<NoteView> {
  const trimmed = validBody(body);
  const { count } = await client.note.updateMany({
    where: { id: noteId, memberId, deletedAt: null },
    data: { body: trimmed },
  });
  if (count === 0) throw new NoteNotFoundError();
  return client.note.findUniqueOrThrow({
    where: { id: noteId },
    select: noteSelect,
  });
}

export async function deleteNote(
  client: PrismaClient,
  memberId: string,
  noteId: string,
): Promise<void> {
  const { count } = await client.note.updateMany({
    where: { id: noteId, memberId, deletedAt: null },
    data: { deletedAt: new Date() },
  });
  if (count === 0) throw new NoteNotFoundError();
}

export function listNotes(
  client: PrismaClient,
  memberId: string,
  filter: { readingId?: string } = {},
): Promise<NoteView[]> {
  return client.note.findMany({
    where: { memberId, deletedAt: null, readingId: filter.readingId },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: noteSelect,
  });
}

/** The member's notes under their gosho, in the order of the book. */
export async function loadNotesByGosho(
  client: PrismaClient,
  memberId: string,
) {
  const withNotes = { notes: { some: { memberId, deletedAt: null } } };
  const [notes, readings, goshos] = await Promise.all([
    client.note.findMany({
      where: { memberId, deletedAt: null },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      select: {
        id: true,
        readingId: true,
        paragraphId: true,
        body: true,
        createdAt: true,
      },
    }),
    client.reading.findMany({
      where: withNotes,
      select: { id: true, goshoId: true },
    }),
    client.gosho.findMany({
      where: { readings: { some: withNotes } },
      orderBy: [{ volume: "asc" }, { firstPage: "asc" }, { id: "asc" }],
      select: { id: true, title: true },
    }),
  ]);
  const goshoIdOf = new Map(readings.map(({ id, goshoId }) => [id, goshoId]));
  return goshos.map((gosho) => ({
    gosho,
    notes: notes.filter(({ readingId }) => goshoIdOf.get(readingId) === gosho.id),
  }));
}
