# tanstack-start-issue-6787-v2

Minimal reproducer for [TanStack/router#6787](https://github.com/TanStack/router/issues/6787):
**a static server function's handler still executes at request time**, against the documented
contract ("static server functions are executed at build time",
[docs](https://tanstack.com/start/latest/docs/framework/react/guide/static-server-functions)).

v2 of [tanstack-start-static-server-function-build-workaround](https://github.com/fullheart/tanstack-start-static-server-function-build-workaround):
current versions, and the Docker `http-server` replaced by a plain Node script
([`scripts/cms.mjs`](./scripts/cms.mjs)) that serves demo data **only during the build** —
like a CMS that is not reachable from production.

The same build also shows
[#7479](https://github.com/TanStack/router/issues/7479) and the precondition of
[#7630](https://github.com/TanStack/router/issues/7630) — see below.

## Setup

- `/page` is prerendered; its static server function fetches `remote-data/data.json` from the
  mock CMS during the build.
- `/$slug` is a dynamic route (like a CMS catch-all) the prerender never visits.
- The handler logs `[6787] handler executed …` to stderr on every execution. After the build,
  that line must never appear again.

## Reproduce the bug

```sh
npm install
npm run build     # starts the mock CMS, prerenders, stops the CMS
npm start
```

In a second terminal:

```sh
curl -i http://localhost:3000/does-not-exist
```

**Expected:** 404 — the build never rendered this address, and the handler must not run.

**Actual:** `500` — and the server log prints:

```
[6787] handler executed (NODE_ENV=production, TSS_CLIENT_OUTPUT_DIR=unset)
```

The `.server()` half of `staticFunctionMiddleware` calls `ctx.next()` unconditionally —
`TSS_CLIENT_OUTPUT_DIR` only gates *writing* the cache file, not *executing* the handler. So
the handler runs at request time, reaches for the CMS that is only alive during builds, and
the request dies. `curl -i http://localhost:3000/page` shows the same 500 — **the prerendered
page itself** depends on the CMS at request time, because a document request is server-side
and only the *client* half of the middleware ever reads the cache.

`npm run check` asserts all of this and exits non-zero if the behaviour does not match.

## The fix

[`patches/@tanstack+start-static-server-functions+1.167.29.patch`](./patches/@tanstack+start-static-server-functions+1.167.29.patch) —
in `.server()`, a production call arriving **without** `TSS_CLIENT_OUTPUT_DIR` (i.e. not
during a build) answers `{ result: undefined }` instead of executing the handler, and the
route decides. Not applied automatically (no postinstall) so a fresh clone shows the bug:

```sh
npx patch-package   # apply the fix
npm run build
npm start
curl -i http://localhost:3000/does-not-exist   # 404 in ~2 ms, no handler execution
npm run check                                  # PASS
```

The patch's second hunk is the client-side guard for
[#7630](https://github.com/TanStack/router/issues/7630): don't `r.json()` a cache miss that
the app's catch-all answered as HTML.

## What else this build shows

- **#7479:** `.output/public/page/index.html` exists on disk, but
  `curl -i http://localhost:3000/page/index.html` answers **404** — TanStack's prerender runs
  after nitro's asset manifest is sealed, so nothing the prerender wrote is served, and every
  page request is re-rendered on the server.
- **#7630 precondition:** the static cache file
  `/__tsr/staticServerFnCache/<sha1>.json` also answers **404 with `content-type: text/html`**
  — which is exactly what the unpatched client middleware then feeds to `r.json()`.
