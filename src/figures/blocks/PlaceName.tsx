export type PlacePeriod = { period: string; colorClass: string };

export function PlaceName({
  label,
  stay,
}: {
  label: string;
  stay: PlacePeriod | null;
}) {
  return (
    <span className="flex flex-wrap items-baseline gap-x-2 font-serif text-[0.9375rem] font-bold leading-[1.375rem]">
      {stay && (
        <span
          aria-hidden="true"
          className={`size-2.5 self-center rounded-[3px] ${stay.colorClass}`}
        />
      )}
      {label}
      {stay && (
        <span className="font-sans text-[0.8125rem] font-normal text-muted-foreground">
          {stay.period}
        </span>
      )}
    </span>
  );
}
