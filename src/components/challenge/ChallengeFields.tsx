"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";
import type { ReactNode } from "react";
import { finishEstimate } from "~/schedule/estimate";
import {
  INTERVAL_DAYS,
  SEND_MINUTE_STEP,
  frequencyLabel,
} from "~/schedule/rules";
import { sendTimeLabel } from "~/subscription/copy";
import { defaultRouteId } from "~/subscription/routeChoices";
import type { RouteChoice } from "~/subscription/routeChoices";

import { RoutePicker } from "./RoutePicker";

const INTERVALS = Array.from(
  { length: INTERVAL_DAYS.max - INTERVAL_DAYS.min + 1 },
  (_, i) => INTERVAL_DAYS.min + i,
);
const MINUTES = Array.from(
  { length: (24 * 60) / SEND_MINUTE_STEP },
  (_, i) => i * SEND_MINUTE_STEP,
);

const fillClass =
  "border-b-2 border-accent font-bold text-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent";
const noteClass = "text-balance text-center text-xs text-muted-foreground";

function InlineSelect({
  name,
  label,
  value,
  onChange,
  children,
}: {
  name: string;
  label: string;
  value: number;
  onChange: (value: number) => void;
  children: ReactNode;
}) {
  return (
    <span className="relative inline-flex items-center">
      <select
        name={name}
        aria-label={label}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className={`${fillClass} appearance-none rounded-none bg-transparent pl-0.5 pr-6 field-sizing-content`}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute right-0.5 size-4 text-accent"
      />
    </span>
  );
}

function Outcome({
  route,
  intervalDays,
}: {
  route: RouteChoice;
  intervalDays: number;
}) {
  const remaining = route.total - route.done;
  if (remaining <= 0) {
    return (
      <p className="text-center text-sm text-foreground">
        這條已經讀完了，會接著送下一條。
      </p>
    );
  }
  return (
    <>
      <div className="grid grid-cols-2 divide-x divide-border text-center">
        <div>
          <p className="text-2xl font-bold text-accent">{remaining} 段</p>
          <p className="text-xs text-muted-foreground">
            {route.done === 0 ? "一共" : "還有"}
          </p>
        </div>
        <div>
          <p className="text-2xl font-bold text-accent">
            {finishEstimate(remaining, intervalDays)}
          </p>
          <p className="text-xs text-muted-foreground">走完</p>
        </div>
      </div>
      {route.done > 0 && (
        <p className={`mt-2 ${noteClass}`}>讀過 {route.done} 段</p>
      )}
      <p className={`mt-2 ${noteClass}`}>
        每段都在送到當天讀完的話。走完會接著下一條，隨時可以換。
      </p>
    </>
  );
}

export function ChallengeFields({
  routes,
  currentRouteId,
  intervalDays: initialIntervalDays,
  sendMinute: initialSendMinute,
  mode,
}: {
  routes: RouteChoice[];
  currentRouteId: string | null;
  intervalDays: number;
  sendMinute: number;
  mode: "start" | "update";
}) {
  const [routeId, setRouteId] = useState(() =>
    defaultRouteId(routes, currentRouteId),
  );
  const [intervalDays, setIntervalDays] = useState(initialIntervalDays);
  const [sendMinute, setSendMinute] = useState(initialSendMinute);
  const [pickerOpen, setPickerOpen] = useState(false);
  const route = routes.find((candidate) => candidate.id === routeId);

  const frequency = (
    <InlineSelect
      name="intervalDays"
      label="多久讀一段"
      value={intervalDays}
      onChange={setIntervalDays}
    >
      {INTERVALS.map((days) => (
        <option key={days} value={days}>
          {frequencyLabel(days)}
        </option>
      ))}
    </InlineSelect>
  );
  const sendTime = (
    <InlineSelect
      name="sendMinute"
      label="幾點送"
      value={sendMinute}
      onChange={setSendMinute}
    >
      {MINUTES.map((minute) => (
        <option key={minute} value={minute}>
          {sendTimeLabel(minute)}
        </option>
      ))}
    </InlineSelect>
  );

  return (
    <div>
      <input type="hidden" name="routeId" value={routeId ?? ""} />
      {route ? (
        <div className="space-y-1 font-serif text-xl leading-relaxed text-foreground">
          <p>{mode === "start" ? "我想挑戰" : "我正在挑戰"}</p>
          <p>
            <button
              type="button"
              aria-haspopup="dialog"
              aria-label={`學習路線：${route.title}`}
              onClick={() => setPickerOpen(true)}
              className={`${fillClass} inline-flex max-w-full items-center gap-0.5 text-left`}
            >
              <span>{route.title}</span>
              <ChevronDown aria-hidden className="size-4 shrink-0" />
            </button>
          </p>
          <p>{frequency} 讀一段，</p>
          <p>{sendTime} 送來提醒我。</p>
        </div>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            學習路線還在準備中，之後可以在這裡選。
          </p>
          <div className="mt-3 space-y-1 font-serif text-xl leading-relaxed text-foreground">
            <p>我想{frequency} 讀一段，</p>
            <p>{sendTime} 送來提醒我。</p>
          </div>
        </>
      )}
      {route && (
        <div aria-live="polite" className="mt-4 border-t border-border pt-4">
          <Outcome route={route} intervalDays={intervalDays} />
        </div>
      )}
      <RoutePicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        routes={routes}
        selectedId={routeId}
        onSelect={setRouteId}
      />
    </div>
  );
}
