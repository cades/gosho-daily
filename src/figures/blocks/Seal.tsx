export function Seal({
  character,
  size,
}: {
  character: string;
  size: "large" | "small";
}) {
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-full border-2 border-ring-xue bg-card font-serif font-bold leading-none text-foreground ${
        size === "large" ? "size-11 text-[1.1875rem]" : "size-9 text-base"
      }`}
    >
      {character}
    </span>
  );
}
