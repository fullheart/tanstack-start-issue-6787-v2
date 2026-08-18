// The "CMS": the smallest possible stand-in for the Docker http-server of the v1 repro.
// Serves remote-data/data.json on port 18090. Runs during `npm run build`, and only then.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";

const data = await readFile(new URL("../remote-data/data.json", import.meta.url), "utf-8");

createServer((req, res) => {
  if (req.url === "/data.json") {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(data);
  } else {
    res.writeHead(404).end();
  }
}).listen(18090, "127.0.0.1", () => console.log("[cms] serving data.json on http://127.0.0.1:18090"));
