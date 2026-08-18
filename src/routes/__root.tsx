import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import type React from "react";

export const Route = createRootRoute({
  head: () => ({
    meta: [{ charSet: "utf-8" }, { name: "viewport", content: "width=device-width, initial-scale=1" }]
  }),
  shellComponent: RootShell,
  component: () => <Outlet />,
  notFoundComponent: () => <p>404 — this address was never built.</p>
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}
