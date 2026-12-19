import { readFile, writeFile } from "node:fs/promises";
import { getPlatformProxy } from "wrangler";

import { BadgeFormatError, parseBadgeFile } from "./badges/format";
import { BadgeSourceError, generateBadgeFile } from "./badges/generate";
import { BadgeReferenceError, importBadges } from "./badges/import";
import { ContentFormatError, parseContentFile } from "./content/format";
import { ImportRefusedError, importContent } from "./content/import";
import { sampleContentV3 } from "./content/sample";
import { createGoshoClient } from "./index";
import { NotesFormatError, notesJsonSchema, parseNotesFile } from "./notes/format";
import { goshoList, goshoText } from "./notes/goshoText";
import { importNotes } from "./notes/import";
import { OWNER_ID } from "~/auth/owner";
import { UserExportFormatError, exportJsonSchema, parseUserExport } from "~/export/format";
import { applyRestore, planRestore } from "~/export/restore";

class CliError extends Error {
  readonly lines: string[];

  constructor(lines: string[]) {
    super(lines.join("\n"));
    this.lines = lines;
  }
}

function fail(lines: string[]): never {
  throw new CliError(lines);
}

type Target = { remote: boolean };

/**
 * The D1 database named DB in wrangler.jsonc: the local copy that
 * `pnpm dev` and `pnpm preview` use, or with --remote the deployed one
 * (which needs its database_id in wrangler.jsonc).
 */
async function withClient<T>(
  target: Target,
  run: (client: ReturnType<typeof createGoshoClient>, d1: D1Database) => Promise<T>,
): Promise<T> {
  const proxy = await getPlatformProxy<{ DB: D1Database }>({
    remoteBindings: target.remote,
  });
  const client = createGoshoClient(proxy.env.DB);
  try {
    return await run(client, proxy.env.DB);
  } finally {
    await client.$disconnect();
    await proxy.dispose();
  }
}

async function readJson(file: string): Promise<unknown> {
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch (error) {
    fail([
      `Cannot read ${file}: ${error instanceof Error ? error.message : String(error)}`,
    ]);
  }
}

async function loadContent(file: string | undefined, useSample: boolean) {
  if (useSample) return sampleContentV3();
  if (!file) {
    fail([
      "Usage: import-content <file> [--include-review | --allow-unapproved] [--force] | import-content --sample",
    ]);
  }
  const json = await readJson(file);
  try {
    return parseContentFile(json);
  } catch (error) {
    if (error instanceof ContentFormatError) fail(error.issues);
    throw error;
  }
}

async function runImportContent(args: string[], target: Target): Promise<void> {
  const flags = new Set(args.filter((arg) => arg.startsWith("--")));
  const file = args.find((arg) => !arg.startsWith("--"));
  const useSample = flags.has("--sample");
  const allowUnapproved = useSample || flags.has("--allow-unapproved");
  if (allowUnapproved && target.remote) {
    fail([
      "--sample and --allow-unapproved only work against the local database. Use --include-review to publish gosho under review.",
    ]);
  }
  const content = await loadContent(file, useSample);
  await withClient(target, async (client) => {
    try {
      const summary = await importContent(client, content, {
        allowUnapproved,
        includeReview: flags.has("--include-review"),
        force: flags.has("--force"),
      });
      process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`);
    } catch (error) {
      if (error instanceof ImportRefusedError) {
        fail(error.issues.map((issue) => `${issue.code}: ${issue.message}`));
      }
      throw error;
    }
  });
}

async function runImportBadges(args: string[], target: Target): Promise<void> {
  const file = args.find((arg) => !arg.startsWith("--"));
  if (!file) fail(["Usage: import-badges <file>"]);
  const json = await readJson(file);
  let badgeFile;
  try {
    badgeFile = parseBadgeFile(json);
  } catch (error) {
    if (error instanceof BadgeFormatError) fail(error.issues);
    throw error;
  }
  await withClient(target, async (client) => {
    try {
      const summary = await importBadges(client, badgeFile!);
      process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`);
    } catch (error) {
      if (error instanceof BadgeReferenceError) fail(error.issues);
      throw error;
    }
  });
}

async function runGenerateBadges(args: string[]): Promise<void> {
  const [contentFile, outFile] = args;
  if (!contentFile || !outFile) {
    fail(["Usage: generate-badges <content.json> <out.json>"]);
  }
  const json = await readJson(contentFile);
  let badgeFile;
  try {
    badgeFile = generateBadgeFile(parseContentFile(json));
    parseBadgeFile(badgeFile);
  } catch (error) {
    if (
      error instanceof ContentFormatError ||
      error instanceof BadgeSourceError ||
      error instanceof BadgeFormatError
    ) {
      fail(error.issues);
    }
    throw error;
  }
  await writeFile(outFile, `${JSON.stringify(badgeFile, null, 2)}\n`);
  process.stdout.write(
    `Wrote ${badgeFile.badges.length} badges to ${outFile}\n`,
  );
}

async function runRestore(args: string[], target: Target): Promise<void> {
  const file = args.find((arg) => !arg.startsWith("--"));
  if (!file) fail(["Usage: restore <gosho-daily-export.json> [--remote]"]);
  let data;
  try {
    data = parseUserExport(await readJson(file));
  } catch (error) {
    if (error instanceof UserExportFormatError) fail(error.issues);
    throw error;
  }
  await withClient(target, async (client, d1) => {
    const plan = await planRestore(client, OWNER_ID, data!, new Date());
    await applyRestore(d1, plan);
    process.stdout.write(`${JSON.stringify(plan.summary, null, 2)}\n`);
  });
}

async function runImportNotes(args: string[], target: Target): Promise<void> {
  const file = args.find((arg) => !arg.startsWith("--"));
  if (!file) fail(["Usage: import-notes <notes.json> [--remote]"]);
  let notes;
  try {
    notes = parseNotesFile(await readJson(file));
  } catch (error) {
    if (error instanceof NotesFormatError) fail(error.issues);
    throw error;
  }
  await withClient(target, async (client) => {
    try {
      process.stdout.write(`${JSON.stringify(await importNotes(client, notes!), null, 2)}\n`);
    } catch (error) {
      if (error instanceof NotesFormatError) fail(error.issues);
      throw error;
    }
  });
}

async function runGoshoText(args: string[], target: Target): Promise<void> {
  const id = args.find((arg) => !arg.startsWith("--"));
  await withClient(target, async (client) => {
    if (!id) {
      process.stdout.write(`${JSON.stringify(await goshoList(client), null, 2)}\n`);
      return;
    }
    const text = await goshoText(client, id);
    if (!text) fail([`No gosho ${id}. Run without an id to list them.`]);
    process.stdout.write(`${JSON.stringify(text, null, 2)}\n`);
  });
}

async function main(): Promise<void> {
  const [command, ...args] = process.argv.slice(2);
  if (command === "export-schema") {
    process.stdout.write(`${JSON.stringify(exportJsonSchema(), null, 2)}\n`);
    return;
  }
  if (command === "notes-schema") {
    process.stdout.write(`${JSON.stringify(notesJsonSchema(), null, 2)}\n`);
    return;
  }
  if (command === "generate-badges") {
    await runGenerateBadges(args);
    return;
  }
  const target = { remote: args.includes("--remote") };
  const rest = args.filter((arg) => arg !== "--remote");
  if (command === "import-content") {
    await runImportContent(rest, target);
    return;
  }
  if (command === "import-notes") {
    await runImportNotes(rest, target);
    return;
  }
  if (command === "gosho-text") {
    await runGoshoText(rest, target);
    return;
  }
  if (command === "restore") {
    await runRestore(rest, target);
    return;
  }
  if (command === "import-badges") {
    await runImportBadges(rest, target);
    return;
  }
  fail([`Unknown command: ${command ?? "(none)"}`]);
}

try {
  await main();
} catch (error) {
  if (!(error instanceof CliError)) throw error;
  process.stderr.write(`${error.lines.join("\n")}\n`);
  process.exitCode = 1;
}
