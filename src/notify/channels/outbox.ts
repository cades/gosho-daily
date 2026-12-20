import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

import type { ChannelType } from "~/gosho-db";

import type { MailSender, OutgoingMail } from "../mail";
import { renderEmail } from "../templates/email";
import { renderLine } from "../templates/line";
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

function mailPage({ to, subject, html, headers }: OutgoingMail): string {
  const envelope = [
    `To: ${to}`,
    `Subject: ${subject}`,
    ...headers.map(({ name, value }) => `${name}: ${value}`),
  ];
  return `<!--\n${envelope.join("\n")}\n-->\n${html}`;
}

function emailPage(address: string, message: MessageContext): string {
  return mailPage({ to: address, ...renderEmail(message) });
}

export function createOutboxChannel(type: ChannelType, dir: string): Channel {
  return {
    type,
    async send(address, message) {
      const [extension, content] =
        type === "EMAIL"
          ? ["html", emailPage(address, message)]
          : type === "LINE"
            ? ["json", JSON.stringify(renderLine(message), null, 2)]
            : ["txt", telegramText(message)];
      await mkdir(/* turbopackIgnore: true */ dir, { recursive: true });
      const name = await writeUnique(
        dir,
        `${new Date().toISOString()}-${type}`,
        extension,
        content,
      );
      return { ok: true, providerMessageId: name };
    },
  };
}

/** Mail that isn't a reading, such as the address check, for `pnpm dev`. */
export function createOutboxMailSender(dir: string): MailSender {
  return {
    async send(mail) {
      await mkdir(/* turbopackIgnore: true */ dir, { recursive: true });
      const name = await writeUnique(
        dir,
        `${new Date().toISOString()}-MAIL`,
        "html",
        mailPage(mail),
      );
      return { ok: true, providerMessageId: name };
    },
  };
}

/** Mail that isn't a reading, such as the address check, for `pnpm dev`. */
export function createOutboxMailSender(dir: string): MailSender {
  return {
    async send(mail) {
      await mkdir(/* turbopackIgnore: true */ dir, { recursive: true });
      const name = await writeUnique(
        dir,
        `${new Date().toISOString()}-MAIL`,
        "html",
        mailPage(mail),
      );
      return { ok: true, providerMessageId: name };
    },
  };
}
