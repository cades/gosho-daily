"use client";

import { ChevronDown, ChevronRight } from "lucide-react";
import { useState } from "react";
import type { ReactNode } from "react";
import { PanelDialog } from "~/reading/components/PanelDialog";
import { groupRoutes, routeCountLabel } from "~/subscription/routeChoices";
import type { RouteChoice } from "~/subscription/routeChoices";

import { volumeName } from "~/gosho-db/badges";

import { RouteContentsPanel } from "./RouteContentsPanel";

const HEADING_ID = "route-picker-heading";

const summaryClass =
  "flex cursor-pointer list-none items-center justify-between gap-3 px-3 py-2.5 text-sm text-foreground [&::-webkit-details-marker]:hidden";
const countClass =
  "flex shrink-0 items-center gap-1 text-xs text-muted-foreground";

function GroupFold({
  title,
  count,
  defaultOpen,
  children,
}: {
  title: string;
  count: number;
  defaultOpen: boolean;
  children: ReactNode;
}) {
  return (
    <details
      open={defaultOpen}
      className="group/group rounded-lg border border-border"
    >
      <summary className={summaryClass}>
        <span>{title}</span>
        <span className={countClass}>
          {count} 條
          <ChevronDown
            aria-hidden
            className="size-4 transition-transform group-open/group:rotate-180"
          />
        </span>
      </summary>
      <div className="space-y-2 px-3 pb-3">{children}</div>
    </details>
  );
}

function VolumeFold({
  volume,
  count,
  defaultOpen,
  children,
}: {
  volume: number;
  count: number;
  defaultOpen: boolean;
  children: ReactNode;
}) {
  return (
    <details
      open={defaultOpen}
      className="group/volume rounded-lg border border-border"
    >
      <summary className={summaryClass}>
        <span>{volumeName(volume)}</span>
        <span className={countClass}>
          {count} 條
          <ChevronDown
            aria-hidden
            className="size-4 transition-transform group-open/volume:rotate-180"
          />
        </span>
      </summary>
      <div className="space-y-2 px-3 pb-3">{children}</div>
    </details>
  );
}

export function RoutePicker({
  open,
  onClose,
  routes,
  selectedId,
  onSelect,
}: {
  open: boolean;
  onClose: () => void;
  routes: RouteChoice[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const [contentsOf, setContentsOf] = useState<RouteChoice | null>(null);
  const holdsSelected = (inGroup: RouteChoice[]) =>
    inGroup.some((route) => route.id === selectedId);

  const option = (route: RouteChoice) => (
    <div
      key={route.id}
      className="rounded-lg border border-border has-[:checked]:border-accent has-[:checked]:bg-muted"
    >
      <label className="flex cursor-pointer gap-3 p-3 pb-0">
        <input
          type="radio"
          name="routePick"
          value={route.id}
          checked={route.id === selectedId}
          onChange={() => onSelect(route.id)}
          onClick={(event) => {
            const pointerClick = event.detail > 0;
            if (pointerClick) onClose();
          }}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            onSelect(route.id);
            onClose();
          }}
          className="mt-1 accent-accent"
        />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-3 text-sm text-foreground">
            <span>{route.title}</span>
            <span className="shrink-0 text-xs text-muted-foreground">
              {routeCountLabel(route)}
            </span>
          </span>
          {route.description && (
            <span className="mt-0.5 block text-xs text-muted-foreground">
              {route.description}
            </span>
          )}
        </span>
      </label>
      <div className="flex justify-end px-1.5 pb-1.5">
        <button
          type="button"
          aria-label={`看「${route.title}」的篇目`}
          onClick={() => setContentsOf(route)}
          className="flex items-center gap-0.5 rounded-md px-1.5 py-1 text-xs text-muted-foreground hover:bg-foreground/5 hover:text-foreground"
        >
          看篇目
          <ChevronRight aria-hidden className="size-3.5" />
        </button>
      </div>
    </div>
  );

  return (
    <>
      <PanelDialog
        open={open}
        onClose={onClose}
        labelledBy={HEADING_ID}
        title={
          <h2
            id={HEADING_ID}
            className="font-serif text-lg font-bold text-foreground"
          >
            挑一條路線
          </h2>
        }
      >
        <div className="mt-2 space-y-2">
          {groupRoutes(routes).map((group) => (
            <GroupFold
              key={group.key}
              title={group.title}
              count={group.routes.length}
              defaultOpen={holdsSelected(group.routes)}
            >
              {group.key === "volumes"
                ? group.volumes.map(({ volume, routes: inVolume }) => (
                    <VolumeFold
                      key={volume}
                      volume={volume}
                      count={inVolume.length}
                      defaultOpen={holdsSelected(inVolume)}
                    >
                      {inVolume.map(option)}
                    </VolumeFold>
                  ))
                : group.routes.map(option)}
            </GroupFold>
          ))}
        </div>
      </PanelDialog>
      <RouteContentsPanel
        route={contentsOf}
        onClose={() => setContentsOf(null)}
      />
    </>
  );
}
