/** The words that start a linking message; the token follows them. */
export const LINK_WORD = "連結";

/**
 * Opens a chat with the account with the linking message already typed, so
 * the owner only has to press send.
 */
export function lineLinkUrl(basicId: string, token: string): string {
  const id = encodeURIComponent(basicId.startsWith("@") ? basicId : `@${basicId}`);
  return `https://line.me/R/oaMessage/${id}/?${encodeURIComponent(`${LINK_WORD} ${token}`)}`;
}
