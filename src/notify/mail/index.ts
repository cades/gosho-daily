import type { EmailConfig } from "~/env";

import { createResendSender } from "./resend";
import type { MailSender } from "./types";

export type { MailSender, OutgoingMail } from "./types";

export function createMailSender(config: EmailConfig): MailSender {
  switch (config.provider) {
    case "resend":
      return createResendSender({ apiKey: config.apiKey, from: config.from });
  }
}
