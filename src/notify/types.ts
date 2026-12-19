import type { ReadingMinutes } from "~/practice/minutes";

import type { ChannelType } from "~/gosho-db";

export type NotificationPayload =
  | { kind: "NEW_READING"; deliveryId: string; routeChangedFrom: string | null }
  | { kind: "REMINDER"; deliveryId: string; reminderNumber: 1 | 2 }
  | { kind: "BADGE"; badgeIds: string[] };

export type DispatchSummary = { sent: number; failed: number; skipped: number };

export type MessageLinks = {
  read: string;
  readInTelegram: string;
};

export type EmailLinks = {
  settings: string;
  stopEmail: string;
  stopEmailOneClick: string;
};

export type ReadingMessage = {
  kind: "NEW_READING" | "REMINDER";
  reminderNumber?: 1 | 2;
  gosho: { title: string; recipient: string; writtenText: string; age: string };
  reading: {
    seq: number;
    total: number;
    minutes: ReadingMinutes;
  };
  routeChange: { from: string; to: string } | null;
  links: MessageLinks;
  emailLinks: EmailLinks;
};

export type BadgeMessage = {
  kind: "BADGE";
  badges: { title: string; description: string }[];
  links: { badges: string; badgesInTelegram: string };
  emailLinks: EmailLinks;
};

export type MessageContext = ReadingMessage | BadgeMessage;

export type SendResult =
  | { ok: true; providerMessageId: string }
  | {
      ok: false;
      permanent: boolean;
      reason: string;
      disableChannel?: "BOUNCED" | "BLOCKED";
    };

export interface Channel {
  type: ChannelType;
  send(address: string, message: MessageContext): Promise<SendResult>;
}
