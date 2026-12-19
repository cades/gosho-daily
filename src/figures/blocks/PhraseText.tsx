import { Fragment } from "react";

const PHRASE_BREAK = /(?<=[的、，])|(?=大人|居士)/;

export function PhraseText({
  text,
  charactersPerLine,
}: {
  text: string;
  charactersPerLine: number;
}) {
  const phrases = text.split(PHRASE_BREAK);
  if (phrases.some(({ length }) => length > charactersPerLine))
    return <span className="text-balance">{text}</span>;
  return (
    <span className="text-balance break-keep [overflow-wrap:anywhere]">
      {phrases.map((phrase, index) => (
        <Fragment key={index}>
          {index > 0 && <wbr />}
          {phrase}
        </Fragment>
      ))}
    </span>
  );
}
