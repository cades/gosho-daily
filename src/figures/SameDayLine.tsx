export function SameDayLine({ day }: { day: string }) {
  return (
    <p className="text-[0.8125rem] leading-5 text-muted-foreground">
      都在 {day}執筆
    </p>
  );
}
