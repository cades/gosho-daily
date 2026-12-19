export function BlockHeading({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <p className="mb-1.5 text-sm leading-[1.375rem] text-muted-foreground">
      {text}
    </p>
  );
}
