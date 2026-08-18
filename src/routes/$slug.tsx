import { createFileRoute, notFound } from "@tanstack/react-router";

import { fetchData } from "../server-fns";

// A dynamic route the prerender never visits — like a CMS catch-all. Requesting any
// /whatever at runtime reaches the server, runs this loader, and — this is the bug —
// executes the static server function's handler at request time.
export const Route = createFileRoute("/$slug")({
  loader: async () => {
    const page = await fetchData();

    // Per the documented contract (and with the patch applied) an address the build never
    // rendered gets `undefined` here and becomes a clean 404. Without the patch the handler
    // runs, reaches for the CMS that is no longer running, and the request dies as a 500.
    if (page === undefined) throw notFound();

    return page;
  },
  component: SlugPage
});

function SlugPage() {
  return <div>Page data: {JSON.stringify(Route.useLoaderData())}</div>;
}
