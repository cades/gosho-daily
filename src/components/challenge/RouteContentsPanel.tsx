"use client";

import {
  ChevronDown,
  ChevronRight,
  Circle,
  CircleCheck,
  CircleDot,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useState } from "react";
import type { ReactNode } from "react";
import { routeContentsAction } from "~/actions/routeContentsAction";
import { readingHref } from "~/content/labels";
import { PanelDialog } from "~/reading/components/PanelDialog";
import type {
  RouteContents,
  RouteContentsGroup,
  RouteContentsStep,
} from "~/subscription/routeContents";

export type RouteRef = { id: string; title: string };

type Loaded =
  | { routeId: string; contents: RouteContents | null }
  | { routeId: string; failed: true };

const rowClass = "flex items-center gap-2.5 rounded-md px-2 py-2 text-sm";
const noteClass = "mt-4 text-sm text-muted-foreground";

function StatusIcon({ read, current }: { read: boolean; current: boolean }) {
  if (current)
    return <CircleDot aria-hidden className="size-4 shrink-0 text-accent" />;
  if (read)
    return (
      <>
        <CircleCheck aria-hidden className="size-4 shrink-0 text-ring-xue" />
        <span className="sr-only">讀過：</span>
      </>
    );
  return <Circle aria-hidden className="size-4 shrink-0 text-border" />;
}

function StepRow({
  step,
  children,
}: {
  step: RouteContentsStep;
  children: ReactNode;
}) {
  const body = (
    <>
      <StatusIcon read={step.read} current={step.current} />
      <span className="min-w-0 flex-1 break-words">{children}</span>
      {step.current && (
        <span className="shrink-0 text-xs text-accent">目前這段</span>
      )}
    </>
  );
  if (!step.read && !step.current)
    return <div className={`${rowClass} text-muted-foreground`}>{body}</div>;
  return (
    <Link
      href={readingHref(step.readingId)}
      className={`${rowClass} text-foreground hover:bg-muted`}
    >
      {body}
      <ChevronRight
        aria-hidden
        className="size-4 shrink-0 text-muted-foreground"
      />
    </Link>
  );
}

function stepLabel(step: RouteContentsStep) {
  return step.title ? `第 ${step.seq} 段　${step.title}` : `第 ${step.seq} 段`;
}

function StepList({ steps }: { steps: RouteContentsStep[] }) {
  return (
    <ol>
      {steps.map((step) => (
        <li key={step.readingId}>
          <StepRow step={step}>{stepLabel(step)}</StepRow>
        </li>
      ))}
    </ol>
  );
}

function GoshoFold({ group }: { group: RouteContentsGroup }) {
  const holdsCurrent = group.steps.some((step) => step.current);
  return (
    <details open={holdsCurrent} className="group/gosho">
      <summary
        className={`${rowClass} cursor-pointer list-none text-foreground hover:bg-muted [&::-webkit-details-marker]:hidden`}
      >
        <StatusIcon
          read={group.steps.every((step) => step.read)}
          current={holdsCurrent}
        />
        <span className="min-w-0 flex-1 break-words">
          〈{group.goshoTitle}〉
        </span>
        <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
          {group.steps.length} 段
          <ChevronDown
            aria-hidden
            className="size-4 transition-transform group-open/gosho:rotate-180"
          />
        </span>
      </summary>
      <div className="ml-4 border-l border-border pl-2">
        <StepList steps={group.steps} />
      </div>
    </details>
  );
}

function ContentsList({ contents }: { contents: RouteContents }) {
  const [only] = contents.groups;
  if (contents.groups.length === 1 && only && only.steps.length > 1)
    return (
      <>
        <p className="mt-4 px-2 text-sm text-muted-foreground">
          〈{only.goshoTitle}〉
        </p>
        <div className="mt-1">
          <StepList steps={only.steps} />
        </div>
      </>
    );
  return (
    <ol className="mt-4">
      {contents.groups.map((group, index) => {
        const [step] = group.steps;
        return (
          <li key={`${index}-${group.goshoId}`}>
            {group.steps.length === 1 && step ? (
              <StepRow step={step}>
                〈{group.goshoTitle}〉{step.title && `　${step.title}`}
              </StepRow>
            ) : (
              <GoshoFold group={group} />
            )}
          </li>
        );
      })}
    </ol>
  );
}

function PanelBody({ loaded }: { loaded: Loaded | null }) {
  if (!loaded)
    return (
      <p aria-live="polite" className={noteClass}>
        載入中…
      </p>
    );
  if ("failed" in loaded)
    return <p className={noteClass}>篇目載入不了，請稍後再試。</p>;
  if (!loaded.contents)
    return <p className={noteClass}>這條路線已經下架了。</p>;
  return (
    <>
      <p className="mt-1 text-sm text-muted-foreground">
        共 {loaded.contents.total} 段
      </p>
      <ContentsList contents={loaded.contents} />
    </>
  );
}

export function RouteContentsPanel({
  route,
  onClose,
}: {
  route: RouteRef | null;
  onClose: () => void;
}) {
  const headingId = useId();
  const routeId = route?.id ?? null;
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    if (!routeId) return;
    let active = true;
    routeContentsAction(routeId).then(
      (contents) => {
        if (active) setLoaded({ routeId, contents });
      },
      () => {
        if (active) setLoaded({ routeId, failed: true });
      },
    );
    return () => {
      active = false;
    };
  }, [routeId]);

  return (
    <PanelDialog
      open={route !== null}
      onClose={() => {
        setLoaded(null);
        onClose();
      }}
      labelledBy={headingId}
      title={
        route && (
          <h2
            id={headingId}
            className="font-serif text-lg font-bold text-foreground"
          >
            {route.title}
          </h2>
        )
      }
    >
      {route && (
        <PanelBody loaded={loaded?.routeId === route.id ? loaded : null} />
      )}
    </PanelDialog>
  );
}

export function RouteContentsButton({
  route,
  className,
  children,
}: {
  route: RouteRef;
  className: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>
        {children}
      </button>
      <RouteContentsPanel
        route={open ? route : null}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
