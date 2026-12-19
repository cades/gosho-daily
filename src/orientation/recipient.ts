const MISSING_RECIPIENTS = new Set(["", "-", "對告眾不明", "對告眾不詳"]);

export function knownRecipient(recipient: string): string | null {
  return MISSING_RECIPIENTS.has(recipient.trim()) ? null : recipient;
}

const TITLE_AFTER_NAME = /大人$|法師(?!之).+$/;

function isSpelledIn(title: string, name: string): boolean {
  let from = 0;
  return [...name].every((character) => {
    const at = title.indexOf(character, from);
    from = at + 1;
    return at !== -1;
  });
}

export function recipientBesideTitle(
  title: string,
  recipient: string,
): string | null {
  const known = knownRecipient(recipient);
  if (!known) return null;
  const isInTitle = known
    .split("、")
    .every((name) => isSpelledIn(title, name.replace(TITLE_AFTER_NAME, "")));
  return isInTitle ? null : known;
}
