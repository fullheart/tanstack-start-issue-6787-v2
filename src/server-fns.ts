import { createServerFn } from "@tanstack/react-start";
import { staticFunctionMiddleware } from "@tanstack/start-static-server-functions";

interface User {
  id: number;
  name: string;
  email: string;
  role: "admin" | "user";
}

export interface Page {
  users: User[];
}

// Fetch data during build-time (static generation)
// See 'Static Server Functions': https://tanstack.com/start/latest/docs/framework/react/guide/static-server-functions
//
// The mock CMS (scripts/cms.mjs, plain Node http server) only runs during `npm run build`.
// So every execution of this handler after the build violates the documented contract
// ("executed at build time") — and announces itself on stderr.
export const fetchData = createServerFn({ method: "GET" })
  .middleware([staticFunctionMiddleware])
  .handler(async () => {
    console.error(
      `[6787] handler executed (NODE_ENV=${process.env.NODE_ENV}, ` +
        `TSS_CLIENT_OUTPUT_DIR=${process.env.TSS_CLIENT_OUTPUT_DIR ?? "unset"})`
    );

    const res = await fetch("http://127.0.0.1:18090/data.json");

    if (!res.ok) throw new Error("Failed to fetch page");

    return (await res.json()) as Page;
  });
