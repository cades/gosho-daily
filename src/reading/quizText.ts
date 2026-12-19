export type ExamTextPart =
  | { kind: "text"; text: string; underline: boolean }
  | { kind: "blank"; index: number; underline: boolean };

const TOKEN = /<u>|<\/u>|【[^】]*】/g;

export function segmentExamText(
  text: string,
  options: { blanks: boolean },
): ExamTextPart[] {
  const parts: ExamTextPart[] = [];
  let underline = false;
  let blankIndex = 0;
  let cursor = 0;

  const pushText = (value: string) => {
    if (value === "") return;
    const last = parts[parts.length - 1];
    if (last?.kind === "text" && last.underline === underline) {
      last.text += value;
    } else {
      parts.push({ kind: "text", text: value, underline });
    }
  };

  for (const match of text.matchAll(TOKEN)) {
    const token = match[0];
    if (token.startsWith("【") && !options.blanks) continue;
    pushText(text.slice(cursor, match.index));
    cursor = match.index + token.length;
    if (token === "<u>") underline = true;
    else if (token === "</u>") underline = false;
    else parts.push({ kind: "blank", index: blankIndex++, underline });
  }
  pushText(text.slice(cursor));
  return parts;
}

export function choiceFeedback(
  options: string[],
  answerIndex: number,
  picked: number,
): string {
  return picked === answerIndex
    ? "答對了"
    : `正確答案是「${options[answerIndex]}」`;
}

export function sourceLine(year: number, exam: string): string {
  return `出自 ${year} 年${exam}`;
}
