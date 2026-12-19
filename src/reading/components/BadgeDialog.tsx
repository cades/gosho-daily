"use client";

import Link from "next/link";
import { BadgeStamp } from "~/badges/BadgeStamp";
import { stampDate } from "~/badges/faces";
import type { AwardedBadge } from "~/progress/complete";

import { PanelDialog } from "./PanelDialog";

export function BadgeDialog({
  badges,
  onClose,
}: {
  badges: AwardedBadge[];
  onClose: () => void;
}) {
  return (
    <PanelDialog
      open={badges.length > 0}
      onClose={onClose}
      labelledBy="badge-dialog-heading"
      title={
        <h2 id="badge-dialog-heading" className="text-lg font-semibold">
          蓋到新的章
        </h2>
      }
    >
      <ul className="mt-2 space-y-4">
        {badges.map((badge) => (
          <li key={badge.id} className="flex flex-col items-center text-center">
            <div className="animate-stamp motion-reduce:animate-none">
              <BadgeStamp
                id={badge.id}
                face={badge.face}
                date={stampDate(badge.awardedAt)}
                size={168}
              />
            </div>
            <p className="mt-2 font-medium">{badge.title}</p>
            <p className="text-sm text-muted-foreground">{badge.description}</p>
          </li>
        ))}
      </ul>
      <Link
        href="/badges"
        className="mt-5 inline-block text-sm text-accent underline underline-offset-2"
      >
        看全部獎章
      </Link>
    </PanelDialog>
  );
}
