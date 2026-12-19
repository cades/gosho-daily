"use client";

import { useEffect, useRef, useState } from "react";
import type { QuizQuestion } from "~/reading/quiz";
import {
  choiceFeedback,
  segmentExamText,
  sourceLine,
} from "~/reading/quizText";
import type { ExamTextPart } from "~/reading/quizText";

import { primaryButtonClass } from "~/components/styles";

import { PanelDialog } from "./PanelDialog";

type ChoiceQuestionData = Extract<QuizQuestion, { kind: "choice" }>;
type FillQuestionData = Extract<QuizQuestion, { kind: "fill" }>;
type TextPart = Extract<ExamTextPart, { kind: "text" }>;

const stemClass = "mt-3 whitespace-pre-line text-[0.95rem] leading-[1.9]";

export function QuizSheet({
  question,
  onClose,
}: {
  question: QuizQuestion;
  onClose: () => void;
}) {
  const [open, setOpen] = useState(true);
  const [answered, setAnswered] = useState(false);
  const markAnswered = () => setAnswered(true);
  const okButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (answered) okButtonRef.current?.focus();
  }, [answered]);

  return (
    <PanelDialog
      open={open}
      onClose={onClose}
      labelledBy="quiz-heading"
      closeLabel="略過"
      title={
        <p
          id="quiz-heading"
          className="text-xs leading-6 tracking-wider text-muted-foreground"
        >
          回想一下・〈{question.goshoTitle}〉
        </p>
      }
    >
      {question.passage && (
        <div className="mt-3 max-h-40 overflow-y-auto whitespace-pre-line rounded-lg bg-muted px-3 py-2 text-sm leading-relaxed">
          <ExamText text={question.passage} />
        </div>
      )}
      {question.kind === "choice" ? (
        <ChoiceQuestion question={question} onAnswered={markAnswered} />
      ) : (
        <FillQuestion question={question} onAnswered={markAnswered} />
      )}
      <p className="mt-4 text-xs text-muted-foreground">
        {sourceLine(question.year, question.exam)}
        {question.source && (
          <>
            ・
            <a
              href={question.source.url}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-4"
            >
              {question.source.title}
              <span aria-hidden="true"> ↗</span>
            </a>
          </>
        )}
      </p>
      {answered && (
        <div className="mt-4 flex justify-end">
          <button
            ref={okButtonRef}
            type="button"
            onClick={() => setOpen(false)}
            className={primaryButtonClass}
          >
            好
          </button>
        </div>
      )}
    </PanelDialog>
  );
}

function ChoiceQuestion({
  question,
  onAnswered,
}: {
  question: ChoiceQuestionData;
  onAnswered: () => void;
}) {
  const [picked, setPicked] = useState<number | null>(null);
  const answered = picked !== null;

  function optionClass(index: number) {
    if (answered && index === question.answerIndex)
      return "border-success font-semibold text-success";
    if (index === picked) return "border-border opacity-60";
    return "border-border";
  }

  return (
    <>
      <p className={stemClass}>
        <ExamText text={question.stem} />
      </p>
      <div className="mt-3 flex flex-col gap-2">
        {question.options.map((option, index) => (
          <button
            key={index}
            type="button"
            disabled={answered}
            onClick={() => {
              setPicked(index);
              onAnswered();
            }}
            className={`flex w-full items-center justify-between gap-3 rounded-xl border bg-background px-3.5 py-2.5 text-left text-sm enabled:hover:bg-muted ${optionClass(index)}`}
          >
            <span>{option}</span>
            {answered && index === question.answerIndex && (
              <span aria-hidden="true">✓</span>
            )}
          </button>
        ))}
      </div>
      <p
        aria-live="polite"
        className={`mt-3 text-sm ${
          picked === question.answerIndex ? "text-success" : ""
        }`}
      >
        {picked !== null &&
          choiceFeedback(question.options, question.answerIndex, picked)}
      </p>
    </>
  );
}

function FillQuestion({
  question,
  onAnswered,
}: {
  question: FillQuestionData;
  onAnswered: () => void;
}) {
  const [revealed, setRevealed] = useState<ReadonlySet<number>>(new Set());
  const parts = segmentExamText(question.stem, { blanks: true });
  const blankCount = parts.filter((part) => part.kind === "blank").length;

  function reveal(index: number) {
    const next = new Set(revealed).add(index);
    setRevealed(next);
    if (next.size === blankCount) onAnswered();
  }

  return (
    <>
      <p className={stemClass}>
        {parts.map((part, position) => {
          if (part.kind === "text")
            return <TextRun key={position} part={part} />;
          const isOpen = revealed.has(part.index);
          return (
            <button
              key={position}
              type="button"
              onClick={() => reveal(part.index)}
              className={blankClass(isOpen, part.underline)}
            >
              {isOpen ? question.answers[part.index] : "點一下"}
            </button>
          );
        })}
      </p>
      <p className="mt-2 text-sm text-muted-foreground">
        先想一想，再點框框看答案。
      </p>
    </>
  );
}

function blankClass(isOpen: boolean, underline: boolean) {
  const base =
    "mx-0.5 inline-block min-w-[4.5em] rounded-lg border px-1.5 text-center align-baseline leading-[1.9]";
  if (!isOpen)
    return `${base} border-dashed border-muted-foreground text-xs text-muted-foreground`;
  const underlineClass = underline ? " underline underline-offset-4" : "";
  return `${base} border-solid border-accent font-semibold text-accent${underlineClass}`;
}

function ExamText({ text }: { text: string }) {
  return segmentExamText(text, { blanks: false }).map((part, position) =>
    part.kind === "text" ? <TextRun key={position} part={part} /> : null,
  );
}

function TextRun({ part }: { part: TextPart }) {
  return part.underline ? (
    <span className="underline underline-offset-4">{part.text}</span>
  ) : (
    part.text
  );
}
