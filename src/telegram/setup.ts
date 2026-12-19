/**
 * Points the owner's bot at this site: its webhook, its commands and the
 * menu button that opens the Mini App. Safe to repeat; runs at each sign-in.
 */
export async function setUpTelegramBot(
  config: { botToken: string; webhookSecret: string; origin: string },
  fetchImpl: typeof fetch = fetch,
): Promise<boolean> {
  const call = async (method: string, body: object) => {
    const response = await fetchImpl(
      `https://api.telegram.org/bot${config.botToken}/${method}`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      },
    );
    return response.ok;
  };
  const results = await Promise.all([
    call("setWebhook", {
      url: `${config.origin}/api/telegram/webhook`,
      secret_token: config.webhookSecret,
      allowed_updates: ["message"],
    }),
    call("setMyCommands", {
      commands: [
        { command: "pause", description: "暫停推播" },
        { command: "resume", description: "恢復推播" },
      ],
    }),
    call("setChatMenuButton", {
      menu_button: {
        type: "web_app",
        text: "御書",
        web_app: { url: `${config.origin}/telegram` },
      },
    }),
  ]);
  return results.every(Boolean);
}
