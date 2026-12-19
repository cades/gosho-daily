import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

import type { ChannelType } from "~/gosho-db";

import { renderEmail } from "../templates/email";
import { renderTelegram } from "../templates/telegram";
import type { Channel, MessageContext } from "../types";

async function writeUnique(
  dir: string,
  stem: string,
  extension: string,
  content: string,
): Promise<string> {
  for (let suffix = 1; ; suffix++) {
    const name = `${stem}${suffix === 1 ? "" : `-${suffix}`}.${extension}`;
    try {
      await writeFile(join(/* turbopackIgnore: true */ dir, name), content, {
        flag: "wx",
      });
      return name;
    } catch (error) {
      const exists = (error as NodeJS.ErrnoException).code === "EEXIST";
      if (!exists) throw error;
    }
  }
}

function telegramText(message: MessageContext): string {
  const { text, buttons } = renderTelegram(message);
  const buttonLines = buttons
    .flat()
    .map(
      (button) =>
        `[${button.text}] ${"url" in button ? button.url : button.web_app.url}`,
    );
  return [text, ...buttonLines].join("\n");
}

function emailPage(address: string, message: MessageContext): string {
  const { subject, html, headers } = renderEmail(message);
  const envelope = [
    `To: ${address}`,
    `Subject: ${subject}`,
    ...headers.map(({ name, value }) => `${name}: ${value}`),
  ];
  return `<!--\n${envelope.join("\n")}\n-->\n${html}`;
}

export function createOutboxChannel(type: ChannelType, dir: string): Channel {
  return {
    type,
    async send(address, message) {
      const email = type === "EMAIL";
      await mkdir(/* turbopackIgnore: true */ dir, { recursive: true });
      const name = await writeUnique(
        dir,
        `${new Date().toISOString()}-${type}`,
        email ? "html" : "txt",
        email ? emailPage(address, message) : telegramText(message),
      );
      return { ok: true, providerMessageId: name };
    },
  };
}
