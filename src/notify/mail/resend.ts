import { z } from "zod";

import type { SendResult } from "../types";
import type { MailSender, OutgoingMail } from "./types";

export const RESEND_ENDPOINT = "https://api.resend.com/emails";

const successSchema = z.object({ id: z.string().min(1) });
const errorSchema = z.object({
  message: z.string().optional(),
  name: z.string().optional(),
});

type Deps = {
  apiKey: string;
  from: string;
  fetch?: typeof fetch;
};

export function createResendSender({
  apiKey,
  from,
  fetch: fetchImpl = fetch,
}: Deps): MailSender {
  const scrub = (text: string) => text.split(apiKey).join("[redacted]");

  return {
    async send(mail: OutgoingMail): Promise<SendResult> {
      let response: Response;
      try {
        response = await fetchImpl(RESEND_ENDPOINT, {
          method: "POST",
          headers: {
            authorization: `Bearer ${apiKey}`,
            "content-type": "application/json",
          },
          body: JSON.stringify({
            from,
            to: [mail.to],
            subject: mail.subject,
            html: mail.html,
            text: mail.text,
            headers: Object.fromEntries(
              mail.headers.map(({ name, value }) => [name, value]),
            ),
          }),
        });
      } catch {
        return { ok: false, permanent: false, reason: "resend network error" };
      }
      const body: unknown = await response.json().catch(() => null);
      const sent = successSchema.safeParse(body);
      if (response.ok && sent.success)
        return { ok: true, providerMessageId: sent.data.id };
      const error = errorSchema.safeParse(body);
      const detail = error.success ? error.data.message : undefined;
      const reason = scrub(
        `resend ${response.status}${detail ? `: ${detail}` : ""}`,
      );
      // Rate limits and Resend's own outages pass; anything else the request
      // itself is wrong (a bad key, a sender it won't use, an address the
      // test sender can't reach) and sending it again changes nothing.
      const transient = response.status === 429 || response.status >= 500;
      return { ok: false, permanent: !transient, reason };
    },
  };
}
