import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
  vi,
} from "vitest";

import type { PrismaClient } from "~/gosho-db";
import { startTestDatabase, truncateAll } from "~/gosho-db/testing";
import type { TestDatabase } from "~/gosho-db/testing";

import { createLinkToken } from "./link";
import { handleTelegramUpdate } from "./webhook";

let database: TestDatabase;
let client: PrismaClient;
const now = new Date("2026-11-16T08:00:00Z");
const reply = vi.fn(async (_chatId: string, _text: string) => {});

const LINKED = "連結好了。之後會照你設定的頻率和時間，把下一段御書送到這裡。";
const INVALID = "請到御書網站的通知設定頁，按「連結 Telegram」。";
const STOPPED = "已解除連結，不會再從這裡收到通知。";

beforeAll(async () => {
  database = await startTestDatabase();
  client = database.client;
});
afterAll(async () => {
  await database.stop();
});
beforeEach(async () => {
  await truncateAll(client);
  reply.mockClear();
  await client.subscriber.create({
    data: { memberId: "m1", lastVerifiedAt: now, onboardedAt: now },
  });
});

const handle = (update: unknown) =>
  handleTelegramUpdate({ client, reply, now }, update);

const message = (
  text: string,
  overrides: { chat?: object; from?: object } = {},
) => ({
  update_id: 1,
  message: {
    message_id: 9,
    text,
    chat: { id: 555, type: "private" },
    from: { id: 555, first_name: "Alice", username: "alice" },
    ...overrides,
  },
});

const channelRow = () =>
  client.contactChannel.findUnique({
    where: { memberId_type: { memberId: "m1", type: "TELEGRAM" } },
  });

test("/start with a valid token links the chat and confirms", async () => {
  const token = await createLinkToken(client, "m1", now);
  await handle(message(`/start ${token}`));
  expect(await channelRow()).toMatchObject({
    address: "555",
    displayName: "@alice",
  });
  expect(reply).toHaveBeenCalledExactlyOnceWith("555", LINKED);
});

test("the display name falls back to first_name", async () => {
  const token = await createLinkToken(client, "m1", now);
  await handle(
    message(`/start ${token}`, { from: { id: 555, first_name: "Alice" } }),
  );
  expect(await channelRow()).toMatchObject({ displayName: "Alice" });
});

test("/start@bot token works too", async () => {
  const token = await createLinkToken(client, "m1", now);
  await handle(message(`/start@gosho_bot ${token}`));
  expect(await channelRow()).not.toBeNull();
  expect(reply).toHaveBeenCalledWith("555", LINKED);
});

test.each([["/start"], ["/start wrong-token"], ["/start@gosho_bot"]])(
  "%s gets the setup hint",
  async (text) => {
    await handle(message(text));
    expect(reply).toHaveBeenCalledExactlyOnceWith("555", INVALID);
    expect(await channelRow()).toBeNull();
  },
);

test("/stop removes the channel and replies", async () => {
  await client.contactChannel.create({
    data: { memberId: "m1", type: "TELEGRAM", address: "555", enabled: true },
  });
  await handle(message("/stop"));
  expect(await channelRow()).toBeNull();
  expect(reply).toHaveBeenCalledExactlyOnceWith("555", STOPPED);
});

test("/stop replies the same when the chat was not linked", async () => {
  await handle(message("/stop@gosho_bot"));
  expect(reply).toHaveBeenCalledExactlyOnceWith("555", STOPPED);
});

describe("/pause and /resume", () => {
  const PAUSED =
    "暫停了，進度會保留。想恢復時傳 /resume，或從左下角的選單打開設定頁。";
  const RESUMED = "恢復了。下一段會照你設定的頻率和時間送到這裡。";
  const ALREADY_UNSUBSCRIBED =
    "已經取消訂閱了，不會再收到通知。想再訂閱時傳 /resume。";
  const NOT_PAUSED = "目前沒有暫停，會照你設定的頻率和時間送到這裡。";

  const status = async () =>
    (await client.subscriber.findUniqueOrThrow({ where: { memberId: "m1" } }))
      .status;

  beforeEach(async () => {
    await client.contactChannel.create({
      data: { memberId: "m1", type: "TELEGRAM", address: "555", enabled: true },
    });
  });

  test("/pause pauses the linked member and replies", async () => {
    await handle(message("/pause"));
    expect(await status()).toBe("PAUSED");
    expect(reply).toHaveBeenCalledExactlyOnceWith("555", PAUSED);
  });

  test("/resume reactivates a paused member and replies", async () => {
    await client.subscriber.update({
      where: { memberId: "m1" },
      data: { status: "PAUSED" },
    });
    await handle(message("/resume@gosho_bot"));
    expect(await status()).toBe("ACTIVE");
    expect(reply).toHaveBeenCalledExactlyOnceWith("555", RESUMED);
  });

  test("/resume leaves an active member's timers alone", async () => {
    const before = await client.subscriber.findUniqueOrThrow({
      where: { memberId: "m1" },
    });
    await handle(message("/resume"));
    expect(
      await client.subscriber.findUniqueOrThrow({ where: { memberId: "m1" } }),
    ).toEqual(before);
    expect(reply).toHaveBeenCalledExactlyOnceWith("555", NOT_PAUSED);
  });

  test("two /resume at once resume once", async () => {
    await client.subscriber.update({
      where: { memberId: "m1" },
      data: { status: "PAUSED" },
    });
    await Promise.all([handle(message("/resume")), handle(message("/resume"))]);
    expect(await status()).toBe("ACTIVE");
    expect(reply.mock.calls.map(([, text]) => text).sort()).toEqual(
      [RESUMED, NOT_PAUSED].sort(),
    );
  });

  test("/resume brings back a member who unsubscribed", async () => {
    await client.subscriber.update({
      where: { memberId: "m1" },
      data: { status: "UNSUBSCRIBED" },
    });
    await handle(message("/resume"));
    expect(await status()).toBe("ACTIVE");
    expect(reply).toHaveBeenCalledExactlyOnceWith("555", RESUMED);
  });

  test("/resume tells a member who has not finished onboarding to finish it", async () => {
    await client.subscriber.update({
      where: { memberId: "m1" },
      data: { onboardedAt: null },
    });
    await handle(message("/resume"));
    expect(reply).toHaveBeenCalledExactlyOnceWith(
      "555",
      "還沒完成開始設定。完成開始設定之後就會收到御書。",
    );
  });

  test("/pause leaves an unsubscribed member unsubscribed", async () => {
    await client.subscriber.update({
      where: { memberId: "m1" },
      data: { status: "UNSUBSCRIBED" },
    });
    await handle(message("/pause"));
    expect(await status()).toBe("UNSUBSCRIBED");
    expect(reply).toHaveBeenCalledExactlyOnceWith("555", ALREADY_UNSUBSCRIBED);
  });

  test("an unlinked chat is told how to link", async () => {
    await handle(message("/pause", { chat: { id: 777, type: "private" } }));
    await handle(message("/resume", { chat: { id: 777, type: "private" } }));
    expect(await status()).toBe("ACTIVE");
    expect(reply.mock.calls).toEqual([
      ["777", INVALID],
      ["777", INVALID],
    ]);
  });
});

test("other text is ignored without a reply", async () => {
  await handle(message("hello"));
  await handle(message("/startfoo"));
  expect(reply).not.toHaveBeenCalled();
});

test("group chats are ignored", async () => {
  const token = await createLinkToken(client, "m1", now);
  await handle(
    message(`/start ${token}`, { chat: { id: -100, type: "supergroup" } }),
  );
  await handle(message("/stop", { chat: { id: -100, type: "group" } }));
  expect(await channelRow()).toBeNull();
  expect(reply).not.toHaveBeenCalled();
});

test.each([
  ["a non-object", "x"],
  ["an update without a message", { update_id: 1, edited_message: {} }],
  [
    "a message without text",
    { update_id: 1, message: { chat: { id: 1, type: "private" } } },
  ],
  ["a message without a chat", { update_id: 1, message: { text: "/stop" } }],
])("%s is ignored", async (_, update) => {
  await handle(update);
  expect(reply).not.toHaveBeenCalled();
});
