export function PracticeMessage({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="status" className="mt-2 text-sm text-warning">
      {message}
    </p>
  );
}
