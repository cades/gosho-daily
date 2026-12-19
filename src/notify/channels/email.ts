import type { MailSender } from "../mail";
import { renderEmail } from "../templates/email";
import type { Channel } from "../types";

export function createEmailChannel({ sender }: { sender: MailSender }): Channel {
  return {
    type: "EMAIL",
    async send(address, message) {
      const { subject, html, text, headers } = renderEmail(message);
      return sender.send({ to: address, subject, html, text, headers });
    },
  };
}
