"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { dispatchNow } from "~/actions/dispatchNow";
import { requireMember } from "~/auth/requireMember";
import { readingHref } from "~/content/labels";
import { db } from "~/db";
import { loadToday } from "~/practice/daily";
import type { DayRings } from "~/practice/rings";
import { routeFinishedBy } from "~/practice/routeChallenge";
import type { FinishedRoute } from "~/practice/routeChallenge";
import { completeReading } from "~/progress/complete";
import type { AwardedBadge } from "~/progress/complete";
import {
  NOTE_MAX_LENGTH,
  NoteNotFoundError,
  NoteValidationError,
  createNote,
  deleteNote,
  updateNote,
} from "~/progress/notes";
import { pickQuestionOrNull } from "~/reading/quiz";
import type { QuizQuestion } from "~/reading/quiz";

const readingIdSchema = z.string().min(1).max(200);
const noteBodySchema = z.string().max(NOTE_MAX_LENGTH * 2);

export type NoteActionResult =
  | { ok: true; newBadges: AwardedBadge[] }
  | { ok: false; error: string };

function refresh(readingId: string) {
  revalidatePath(readingHref(readingId));
}

export type CompleteReadingResult = {
  newBadges: AwardedBadge[];
  rings: DayRings;
  routeFinished: FinishedRoute | null;
  question: QuizQuestion | null;
};

export async function completeReadingAction(
  readingId: string,
): Promise<CompleteReadingResult> {
  const id = readingIdSchema.parse(readingId);
  const { memberId } = await requireMember(readingHref(id));
  const now = new Date();
  const { newBadges, badgeEventId } = await completeReading(
    db(),
    memberId,
    id,
    now,
  );
  if (badgeEventId) await dispatchNow(badgeEventId, now);
  const [{ rings }, routeFinished, question] = await Promise.all([
    loadToday(db(), memberId, now),
    routeFinishedBy(db(), memberId, id),
    pickQuestionOrNull(db(), id),
  ]);
  refresh(id);
  return { newBadges, rings, routeFinished, question };
}

const createInput = z.object({
  readingId: readingIdSchema,
  paragraphId: z.string().min(1).max(200).nullable(),
  body: noteBodySchema,
});

export async function createNoteAction(
  input: z.input<typeof createInput>,
): Promise<NoteActionResult> {
  const data = createInput.parse(input);
  const { memberId } = await requireMember(readingHref(data.readingId));
  try {
    const { newBadges, badgeEventId } = await createNote(db(), memberId, data);
    if (badgeEventId) await dispatchNow(badgeEventId, new Date());
    refresh(data.readingId);
    return { ok: true, newBadges };
  } catch (error) {
    return noteFailure(error);
  }
}

const updateInput = z.object({
  readingId: readingIdSchema,
  noteId: z.string().min(1).max(100),
  body: noteBodySchema,
});

export async function updateNoteAction(
  input: z.input<typeof updateInput>,
): Promise<NoteActionResult> {
  const data = updateInput.parse(input);
  const { memberId } = await requireMember(readingHref(data.readingId));
  try {
    await updateNote(db(), memberId, data.noteId, data.body);
  } catch (error) {
    return noteFailure(error);
  }
  refresh(data.readingId);
  return { ok: true, newBadges: [] };
}

const deleteInput = z.object({
  readingId: readingIdSchema,
  noteId: z.string().min(1).max(100),
});

export async function deleteNoteAction(
  input: z.input<typeof deleteInput>,
): Promise<NoteActionResult> {
  const data = deleteInput.parse(input);
  const { memberId } = await requireMember(readingHref(data.readingId));
  try {
    await deleteNote(db(), memberId, data.noteId);
  } catch (error) {
    return noteFailure(error);
  }
  refresh(data.readingId);
  return { ok: true, newBadges: [] };
}

function noteFailure(error: unknown): NoteActionResult {
  if (error instanceof NoteValidationError)
    return {
      ok: false,
      error: `這則筆記無法儲存，請確認內容為 1 到 ${NOTE_MAX_LENGTH} 字。`,
    };
  if (error instanceof NoteNotFoundError)
    return { ok: false, error: "找不到這則筆記。" };
  throw error;
}
