import { createFileRoute } from "@tanstack/react-router";

import { fetchData } from "../server-fns";

// Prerendered at build time; its static server function answer is written to
// /__tsr/staticServerFnCache/<sha1>.json during the build. This part works since ~1.167.42.
export const Route = createFileRoute("/page")({
  loader: async () => await fetchData(),
  component: PageWithStaticServerFunction
});

function PageWithStaticServerFunction() {
  const page = Route.useLoaderData();
  return <div>Page data: {JSON.stringify(page)}</div>;
}
