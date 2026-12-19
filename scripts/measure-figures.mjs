import { execFile } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs, promisify } from "node:util";

const run = promisify(execFile);

const USAGE =
  "Usage: node scripts/measure-figures.mjs <content file> [--ids=032,104] [--shot=<png>] [--origin=http://localhost:3010]";
const LIMITS = [
  { width: 390, tallest: 640 },
  { width: 360, tallest: 700 },
];
const TARGET_HEIGHT = 580;
const GOSHO_PER_PAGE = 20;
const WINDOW_WIDTH = 1600;
const CHROME =
  process.env.CHROME_PATH ??
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

function fail(message) {
  console.error(message);
  process.exit(1);
}

function readArguments() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      ids: { type: "string" },
      shot: { type: "string" },
      origin: { type: "string", default: "http://localhost:3010" },
    },
  });
  const [file] = positionals.filter((argument) => argument !== "--");
  if (!file) fail(USAGE);
  const from = process.env.INIT_CWD ?? process.cwd();
  return {
    file: resolve(from, file),
    ids: values.ids?.split(",").filter(Boolean) ?? null,
    shot: values.shot ? resolve(from, values.shot) : null,
    origin: values.origin,
  };
}

function goshoWithFigures(file, ids) {
  const { gosho } = JSON.parse(readFileSync(file, "utf8"));
  const drawn = gosho.filter(({ figures }) => figures?.length).map((g) => g.id);
  const missing = ids?.filter((id) => !drawn.includes(id)) ?? [];
  if (missing.length > 0)
    fail(`No figures in ${file} for: ${missing.join(", ")}`);
  const wanted = ids ?? drawn;
  if (wanted.length === 0) fail(`No gosho in ${file} has figures.`);
  return wanted;
}

function batchesOf(ids) {
  return Array.from(
    { length: Math.ceil(ids.length / GOSHO_PER_PAGE) },
    (_, i) => ids.slice(i * GOSHO_PER_PAGE, (i + 1) * GOSHO_PER_PAGE),
  );
}

async function chrome(profile, url, ...options) {
  const { stdout } = await run(
    CHROME,
    [
      "--headless=new",
      "--disable-gpu",
      "--hide-scrollbars",
      `--user-data-dir=${profile}`,
      "--virtual-time-budget=20000",
      ...options,
      url,
    ],
    { maxBuffer: 256 * 1024 * 1024, timeout: 120_000 },
  );
  return stdout;
}

function unescapeHtml(text) {
  return text
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&amp;", "&");
}

async function measure(profile, url) {
  const html = await chrome(
    profile,
    url,
    `--window-size=${WINDOW_WIDTH},1000`,
    "--dump-dom",
  );
  const found = /<pre id="figure-heights"[^>]*>(.*?)<\/pre>/s.exec(html);
  if (!found)
    fail(
      [
        `${url} did not report any heights.`,
        "Is the dev server running with GOSHO_DEV_LOGIN=1? Open the page in a browser to see the error.",
      ].join("\n"),
    );
  return JSON.parse(unescapeHtml(found[1]));
}

function verdictOf({ height, overflow }, tallest) {
  if (overflow) return { failed: true, text: `text sticks out: ${overflow}` };
  if (height > tallest) return { failed: true, text: `over ${tallest}` };
  if (height > TARGET_HEIGHT)
    return { failed: false, text: `over the ${TARGET_HEIGHT} target` };
  return { failed: false, text: "" };
}

async function checkWidth(profile, pageUrl, ids, { width, tallest }) {
  const cards = [];
  for (const batch of batchesOf(ids))
    cards.push(...(await measure(profile, pageUrl(batch, width))).cards);
  const unmeasured = ids.filter((id) => !cards.some((c) => c.gosho === id));
  if (unmeasured.length > 0)
    fail(`The page did not draw: ${unmeasured.join(", ")}`);

  console.log(`\n${width}px screen, limit ${tallest}px`);
  let failures = 0;
  for (const card of cards) {
    const { failed, text } = verdictOf(card, tallest);
    if (failed) failures += 1;
    console.log(
      [
        failed ? "✗" : " ",
        card.gosho.padEnd(6),
        String(card.card).padStart(2),
        String(card.height).padStart(4),
        card.title,
        text && `(${text})`,
      ].join(" "),
    );
  }
  return { failures, count: cards.length };
}

async function takeShot(profile, url, path) {
  const { pageHeight } = await measure(profile, url);
  await chrome(
    profile,
    url,
    `--window-size=${WINDOW_WIDTH},${pageHeight}`,
    `--screenshot=${path}`,
  );
  if (!existsSync(path)) fail(`Chrome did not write ${path}`);
  console.log(`\nSaved ${path}`);
}

const { file, ids, shot, origin } = readArguments();
if (!existsSync(file)) fail(`No such file: ${file}`);
if (!existsSync(CHROME))
  fail(`Chrome is not at ${CHROME}. Set CHROME_PATH to its location.`);
const wanted = goshoWithFigures(file, ids);
if (shot && wanted.length > GOSHO_PER_PAGE)
  fail(`--shot takes at most ${GOSHO_PER_PAGE} gosho. Choose them with --ids.`);

const pageUrl = (batch, width) =>
  `${origin}/dev/figures?${new URLSearchParams({ file, ids: batch.join(","), width: String(width) })}`;

const profile = mkdtempSync(join(tmpdir(), "measure-figures-"));
process.on("exit", () =>
  rmSync(profile, { recursive: true, force: true, maxRetries: 3 }),
);

let failures = 0;
for (const limit of LIMITS) {
  const result = await checkWidth(profile, pageUrl, wanted, limit);
  failures += result.failures;
  console.log(`${result.count} cards, ${result.failures} over the limit`);
}
if (shot) await takeShot(profile, pageUrl(wanted, LIMITS[0].width), shot);
if (failures > 0) process.exitCode = 1;
