import { expect, test } from "vitest";

import { parseScheduleForm } from "./scheduleForm";

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
}

test("reads the interval, send time and route", () => {
  expect(
    parseScheduleForm(
      form({ intervalDays: "3", sendMinute: "420", routeId: "start" }),
    ),
  ).toEqual({ intervalDays: 3, sendMinute: 420, routeId: "start" });
});

test("treats an empty route as no route", () => {
  expect(
    parseScheduleForm(
      form({ intervalDays: "1", sendMinute: "420", routeId: "" }),
    ),
  ).toEqual({ intervalDays: 1, sendMinute: 420, routeId: null });
});

test("rejects the old frequency fields without an interval", () => {
  expect(
    parseScheduleForm(
      form({
        frequency: "custom",
        customDays: "3",
        sendMinute: "420",
        routeId: "start",
      }),
    ),
  ).toBeNull();
});

test("rejects an interval longer than 30 days", () => {
  expect(
    parseScheduleForm(
      form({ intervalDays: "31", sendMinute: "420", routeId: "start" }),
    ),
  ).toBeNull();
});
