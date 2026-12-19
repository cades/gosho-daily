export type CompletionStage = "button" | "quiz" | "badges" | "moment";

export function completionStage(state: {
  completed: boolean;
  question: unknown | null;
  badgeCount: number;
}): CompletionStage {
  if (!state.completed) return "button";
  if (state.question !== null) return "quiz";
  if (state.badgeCount > 0) return "badges";
  return "moment";
}
