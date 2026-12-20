import type { SendResult } from "../types";

export type OutgoingMail = {
  to: string;
  subject: string;
  html: string;
  text: string;
  headers: { name: string; value: string }[];
};

/**
 * One way of handing a message to a mail service. Resend is the first;
 * another service, such as Cloudflare's own email binding, is one more
 * implementation of this and a case in `createMailSender`.
 */
export interface MailSender {
  send(mail: OutgoingMail): Promise<SendResult>;
}
