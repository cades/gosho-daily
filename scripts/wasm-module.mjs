// Lets Node run the Prisma client generated for Workers, which imports its
// query compiler as `*.wasm?module`. Used by `pnpm content`.
import { register } from "node:module";

register(
  "data:text/javascript," +
    encodeURIComponent(`
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
export async function load(url, context, next) {
  if (!url.includes(".wasm?module")) return next(url, context);
  const path = fileURLToPath(url.split("?")[0]);
  const bytes = (await readFile(path)).toString("base64");
  return {
    format: "module",
    shortCircuit: true,
    source: "export default new WebAssembly.Module(Buffer.from(" + JSON.stringify(bytes) + ", 'base64'));",
  };
}`),
);
