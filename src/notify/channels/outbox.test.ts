import { mkdtemp, readFile, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "vitest";

import { ctx, emailLinks, links } from "../testing";
import { createOutboxChannel, createOutboxMailSender } from "./outbox";

test("writes the message text and one line per button", async () => {
  const dir = await mkdtemp(join(tmpdir(), "outbox-"));
  const channel = createOutboxChannel("TELEGRAM", dir);
  const message = ctx({ gosho: { ...ctx().gosho, title: "開目抄" } });

  const first = await channel.send("chat-1", message);
  const second = await channel.send("chat-1", message);

  expect(first.ok && second.ok).toBe(true);
  const files = await readdir(dir);
  expect(files).toHaveLength(2);
  expect(
    files.every(
      (name) =>
        name.endsWith("-TELEGRAM.txt") || /-TELEGRAM-2\.txt$/.test(name),
    ),
  ).toBe(true);
  if (!first.ok) throw new Error("unreachable");
  const content = await readFile(join(dir, first.providerMessageId), "utf8");
  expect(content).toContain("<b>〈開目抄〉</b>");
  expect(content).toContain(`[讀這段] ${links.readInTelegram}`);
  expect(content).not.toContain("[換一篇]");
  expect(content).not.toContain("[暫停]");
});

test("writes email as an HTML page with the subject and headers on top", async () => {
  const dir = await mkdtemp(join(tmpdir(), "outbox-"));
  const channel = createOutboxChannel("EMAIL", dir);

  const result = await channel.send("reader@example.org", ctx());

  if (!result.ok) throw new Error("unreachable");
  expect(result.providerMessageId).toMatch(/-EMAIL\.html$/);
  const content = await readFile(join(dir, result.providerMessageId), "utf8");
  expect(content).toMatch(
    /^<!--\nTo: reader@example.org\nSubject: 今天的御書：〈如說修行抄〉\n/,
  );
  expect(content).toContain(
    `List-Unsubscribe: <${emailLinks.stopEmailOneClick}>`,
  );
  expect(content).toContain(`href="${links.read}"`);
});

test("other mail is written the same way, marked MAIL", async () => {
  const dir = await mkdtemp(join(tmpdir(), "outbox-"));
  const sender = createOutboxMailSender(dir);

  const result = await sender.send({
    to: "me@example.org",
    subject: "確認用這個信箱收御書",
    html: "<p>確認</p>",
    text: "確認",
    headers: [],
  });

  if (!result.ok) throw new Error("unreachable");
  expect(result.providerMessageId).toMatch(/-MAIL\.html$/);
  const content = await readFile(join(dir, result.providerMessageId), "utf8");
  expect(content).toBe(
    "<!--\nTo: me@example.org\nSubject: 確認用這個信箱收御書\n-->\n<p>確認</p>",
  );
});
