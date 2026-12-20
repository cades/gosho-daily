import { expect, test, vi } from "vitest";

import type { MailSender } from "../mail";
import { badgeCtx, ctx, emailLinks, links } from "../testing";
import { createEmailChannel } from "./email";

function recordingSender() {
  const send = vi.fn<MailSender["send"]>(async () => ({
    ok: true,
    providerMessageId: "m-1",
  }));
  return { send };
}

test("renders the reading and hands it to the mail service", async () => {
  const sender = recordingSender();
  const channel = createEmailChannel({ sender });

  const result = await channel.send("me@example.org", ctx());

  expect(channel.type).toBe("EMAIL");
  expect(result).toEqual({ ok: true, providerMessageId: "m-1" });
  const mail = sender.send.mock.calls[0]![0];
  expect(mail.to).toBe("me@example.org");
  expect(mail.subject).toBe("今天的御書：〈如說修行抄〉");
  expect(mail.html).toContain(`href="${links.read}"`);
  expect(mail.text).toContain(emailLinks.stopEmail);
  expect(mail.headers).toContainEqual({
    name: "List-Unsubscribe",
    value: `<${emailLinks.stopEmailOneClick}>`,
  });
});

test("passes on what the mail service says", async () => {
  const failure = { ok: false as const, permanent: true, reason: "resend 403" };
  const channel = createEmailChannel({
    sender: { send: async () => failure },
  });
  expect(await channel.send("me@example.org", badgeCtx())).toEqual(failure);
});
