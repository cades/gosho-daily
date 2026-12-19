import { expect, test } from "vitest";

import { passkeyErrorMessage } from "./passkeyMessages";

const named = (name: string) => Object.assign(new Error("x"), { name });

test.each([
  ["NotAllowedError", "沒有完成"],
  ["InvalidStateError", "已經有這個網站的 passkey"],
  ["SecurityError", "這個網址不能用 passkey"],
  ["SomethingElse", "沒有成功"],
])("a browser's %s is explained", (name, text) => {
  expect(passkeyErrorMessage(named(name))).toContain(text);
});

test("anything that is not an error still gets a message", () => {
  expect(passkeyErrorMessage(undefined)).toContain("沒有成功");
});
