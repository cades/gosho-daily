import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";

import type { PasskeyListItem } from "~/auth/passkeys";

import { PasskeyList } from "./PasskeyList";

const passkey: PasskeyListItem = {
  id: "abc",
  name: "iPhone",
  rpId: "gosho-daily.example.workers.dev",
  createdAt: new Date("2026-12-19T20:00:00Z"),
  lastUsedAt: null,
  problem: null,
};

const render = (overrides: Partial<PasskeyListItem> = {}) =>
  renderToStaticMarkup(
    createElement(PasskeyList, {
      passkeys: [{ ...passkey, ...overrides }],
      removeAction: async () => {},
    }),
  );

test("shows the device and the Taipei day it was added", () => {
  const html = render();
  expect(html).toContain("iPhone");
  expect(html).toContain("2026-12-20 新增");
  expect(html).toContain("還沒用過");
  expect(html).toContain('value="abc"');
});

test("shows the day it was last used", () => {
  expect(render({ lastUsedAt: new Date("2026-12-21T01:00:00Z") })).toContain("2026-12-21 用過");
});

test("says why a passkey does not work here", () => {
  expect(render({ problem: "other-address", rpId: "old.example" })).toContain(
    "這是在 old.example 新增的，在這個網址不能用",
  );
  expect(render({ problem: "old-key" })).toContain("換過鑰匙，這個已經失效");
});
