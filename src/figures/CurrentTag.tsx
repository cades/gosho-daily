export function CurrentTag({ children }: { children: string }) {
  return (
    <span className="inline-block rounded bg-accent px-1.5 text-xs leading-5 text-accent-foreground">
      {children}
    </span>
  );
}
