// `npm run check` — builds nothing, judges the built output in .output/.
// Detects whether the middleware is patched and asserts the matching expectations.
// Exit 0 = behaviour matches the state, exit 1 = it does not.
import { spawn } from "node:child_process";
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";

const PORT = 3987;
const BASE = `http://127.0.0.1:${PORT}`;

const middleware = await readFile(
  "node_modules/@tanstack/start-static-server-functions/dist/esm/staticFunctionMiddleware.js",
  "utf-8"
);
const patched = middleware.includes("PATCHED");

let serverLog = "";
const server = spawn("node", [".output/server/index.mjs"], { env: { ...process.env, PORT: String(PORT) } });
server.stderr.on("data", chunk => (serverLog += chunk));
server.stdout.on("data", chunk => (serverLog += chunk));
await new Promise(resolve => setTimeout(resolve, 1500));

const status = async path => (await fetch(BASE + path).catch(() => ({ status: 0 }))).status;

const results = [];
const expect = (name, actual, wanted) =>
  results.push({ name, ok: actual === wanted, actual, wanted });

// Issue #7479 — prerendered files exist on disk but are not served (this repro leaves it
// visible in both states; fixing it needs the nitro-prerender workaround, not this patch).
const onDisk = existsSync(".output/public/page/index.html");
const directFile = await status("/page/index.html");
console.log(`\n#7479: page/index.html on disk: ${onDisk}, served: HTTP ${directFile} (404 = not in the asset manifest)`);

// Issue #6787 — does the handler execute at request time?
await fetch(BASE + "/does-not-exist").catch(() => {});
const executions = (serverLog.match(/handler executed/g) ?? []).length;

if (patched) {
  console.log("\nState: PATCHED — expecting the documented contract.");
  expect("/does-not-exist answers 404", await status("/does-not-exist"), 404);
  expect("handler executions at runtime", executions, 0);
} else {
  console.log("\nState: UNPATCHED — expecting the bug.");
  expect("/does-not-exist answers 500 (handler ran, CMS gone)", await status("/does-not-exist"), 500);
  expect("handler executed at runtime", executions > 0, true);
}

server.kill();

for (const r of results) console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name} (got ${r.actual}, wanted ${r.wanted})`);
process.exit(results.every(r => r.ok) ? 0 : 1);
