// `npm run build`: start the mock CMS, run `vite build` (which prerenders and executes the
// static server function — the only time it should ever run), stop the CMS again.
// After this script exits, nothing is listening on 8090 — exactly like production, where the
// CMS is not reachable from the running site.
import { spawn } from "node:child_process";

const cms = spawn("node", ["scripts/cms.mjs"], { stdio: "inherit" });

await new Promise(resolve => setTimeout(resolve, 300));

const vite = spawn("npx", ["vite", "build"], { stdio: "inherit", shell: true });

vite.on("close", code => {
  cms.kill();
  process.exit(code ?? 1);
});
