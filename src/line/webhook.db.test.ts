import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
  vi,
} from "vitest";
import { createLinkToken } from "~/telegram/link";

import type { PrismaClient } from "~/gosho-db";
import { startTestDatabase, truncateAll } from "~/gosho-db/testing";
import type { TestDatabase } from "~/gosho-db/testing";

import { LINE_REPLIES, handleLineWebhook } from "./webhook";

let database: TestDatabase;
let client: PrismaClient;
const now = new Date("2026-12-19T08:00:00Z");
const USER = "U4af4980629";
const reply = vi.fn(async (_replyToken: string, _text: string) => {});
const displayName = vi.fn(async (_userId: string): Promise<string | null> => "小高");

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
  displayName.mockClear();
  await client.subscriber.create({
    data: { memberId: "m1", lastVerifiedAt: now, onboardedAt: now },
  });
});

const handle = (...events: unknown[]) =>
  handleLineWebhook({ client, reply, displayName, now }, { destination: "Ubot", events });

const text = (value: string) => ({
  type: "message",
  replyToken: "rt",
  source: { type: "user", userId: USER },
  message: { id: "1", type: "text", text: value },
});
const follow = { type: "follow", replyToken: "rt", source: { type: "user", userId: USER } };
const unfollow = { type: "unfollow", source: { type: "user", userId: USER } };

const channelRow = () =>
  client.contactChannel.findUnique({
    where: { memberId_type: { memberId: "m1", type: "LINE" } },
  });
const linkChannel = (data: object = {}) =>
  client.contactChannel.create({
    data: { memberId: "m1", type: "LINE", address: USER, enabled: true, ...data },
  });

test("the linking message links the account and confirms", async () => {
  const token = await createLinkToken(client, "m1", now, "LINE");
  await handle(text(`連結 ${token}`));
  expect(await channelRow()).toMatchObject({
    address: USER,
    displayName: "小高",
    enabled: true,
  });
  expect(reply).toHaveBeenCalledExactlyOnceWith("rt", LINE_REPLIES.linked);
});

test("a Telegram token does not link LINE", async () => {
  const token = await createLinkToken(client, "m1", now);
  await handle(text(`連結 ${token}`));
  expect(await channelRow()).toBeNull();
  expect(reply).toHaveBeenCalledExactlyOnceWith("rt", LINE_REPLIES.invalid);
});

test("a used or wrong token gets the setup hint", async () => {
  const token = await createLinkToken(client, "m1", now, "LINE");
  await handle(text(`連結 ${token}`));
  await client.contactChannel.deleteMany();
  reply.mockClear();
  await handle(text(`連結 ${token}`), text("連結 wrong"));
  expect(await channelRow()).toBeNull();
  expect(reply.mock.calls).toEqual([
    ["rt", LINE_REPLIES.invalid],
    ["rt", LINE_REPLIES.invalid],
  ]);
});

test("linking still works when the name cannot be read", async () => {
  displayName.mockRejectedValueOnce(new Error("404"));
  const token = await createLinkToken(client, "m1", now, "LINE");
  await handle(text(`連結 ${token}`));
  expect(await channelRow()).toMatchObject({ displayName: null });
});

test("a stranger who adds the account gets the setup hint", async () => {
  await handle(follow);
  expect(reply).toHaveBeenCalledExactlyOnceWith("rt", LINE_REPLIES.invalid);
});

test("other messages get the commands once linked, the hint before", async () => {
  await handle(text("你好"));
  await linkChannel();
  await handle(text("你好"));
  expect(reply.mock.calls).toEqual([
    ["rt", LINE_REPLIES.invalid],
    ["rt", LINE_REPLIES.help],
  ]);
});

test("stickers and pictures get no reply", async () => {
  await handle({ ...text(""), message: { id: "2", type: "sticker" } });
  expect(reply).not.toHaveBeenCalled();
});

test("解除連結 removes the channel", async () => {
  await linkChannel();
  await handle(text("解除連結"));
  expect(await channelRow()).toBeNull();
  expect(reply).toHaveBeenCalledExactlyOnceWith("rt", LINE_REPLIES.stopped);
});

describe("blocking and unblocking", () => {
  test("blocking the account turns the channel off", async () => {
    await linkChannel();
    await handle(unfollow);
    expect(await channelRow()).toMatchObject({
      enabled: false,
      disabledReason: "BLOCKED",
    });
    expect(reply).not.toHaveBeenCalled();
  });

  test("unblocking turns it back on and says so", async () => {
    await linkChannel({ enabled: false, disabledReason: "BLOCKED" });
    await handle(follow);
    expect(await channelRow()).toMatchObject({ enabled: true, disabledReason: null });
    expect(reply).toHaveBeenCalledExactlyOnceWith("rt", LINE_REPLIES.welcomeBack);
  });

  test("unblocking leaves a channel the owner turned off as it was", async () => {
    await linkChannel({ enabled: false });
    await handle(follow);
    expect(await channelRow()).toMatchObject({ enabled: false });
    expect(reply).toHaveBeenCalledExactlyOnceWith("rt", LINE_REPLIES.help);
  });
});

describe("暫停 and 恢復", () => {
  const status = async () =>
    (await client.subscriber.findUniqueOrThrow({ where: { memberId: "m1" } })).status;

  beforeEach(() => linkChannel());

  test("暫停 pauses and 恢復 resumes", async () => {
    await handle(text("暫停"));
    expect(await status()).toBe("PAUSED");
    await handle(text("恢復"));
    expect(await status()).toBe("ACTIVE");
    expect(reply.mock.calls).toEqual([
      ["rt", LINE_REPLIES.paused],
      ["rt", LINE_REPLIES.resumed],
    ]);
  });

  test("/pause works too, and 恢復 when not paused says so", async () => {
    await handle(text("/pause"), text("/resume"), text("恢復"));
    expect(reply.mock.calls.map(([, reply]) => reply)).toEqual([
      LINE_REPLIES.paused,
      LINE_REPLIES.resumed,
      LINE_REPLIES.notPaused,
    ]);
  });

  test("an unsubscribed member is told so", async () => {
    await client.subscriber.update({
      where: { memberId: "m1" },
      data: { status: "UNSUBSCRIBED" },
    });
    await handle(text("暫停"));
    expect(reply).toHaveBeenCalledExactlyOnceWith("rt", LINE_REPLIES.alreadyUnsubscribed);
  });
});

test("a body that is not LINE's is ignored", async () => {
  await handleLineWebhook({ client, reply, displayName, now }, { hello: 1 });
  await handle({ type: "message", source: { type: "group", groupId: "G" } });
  expect(reply).not.toHaveBeenCalled();
});
