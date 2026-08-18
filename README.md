# tanstack-start-issue-6787-v2

Reproduces [TanStack/router#6787](https://github.com/TanStack/router/issues/6787): a static
server function's handler **executes at request time**, though the
[docs](https://tanstack.com/start/latest/docs/framework/react/guide/static-server-functions)
say "executed at build time". v2 of
[the original repro](https://github.com/fullheart/tanstack-start-static-server-function-build-workaround),
current versions, Docker replaced by a plain Node script.

The mock CMS ([`scripts/cms.mjs`](./scripts/cms.mjs)) only runs during `npm run build`.
So every handler execution after the build is the bug — and it logs itself to stderr.

## Reproduce

```sh
npm install
npm run build
npm start
```

```sh
curl -i http://localhost:3000/does-not-exist
```

**Expected:** 404. **Actual:** 500, and the server logs:

```
[6787] handler executed (NODE_ENV=production, TSS_CLIENT_OUTPUT_DIR=unset)
```

Even the prerendered `/page` answers 500: document requests always execute the handler —
only the *client* half of the middleware reads the cache, and `TSS_CLIENT_OUTPUT_DIR` only
gates *writing* it.

## Fix

```sh
npx patch-package
npm run build
npm start
```

`curl -i http://localhost:3000/does-not-exist` → **404** in ~2 ms, no handler execution.

The patch ([`patches/`](./patches)): in production without `TSS_CLIENT_OUTPUT_DIR`, return
`undefined` instead of executing — the route decides. Not applied automatically, so a fresh
clone shows the bug. `npm run check` verifies either state.

## Also visible in this build

- [#7479](https://github.com/TanStack/router/issues/7479): `.output/public/page/index.html`
  exists on disk, HTTP answers 404 — written after nitro sealed its asset manifest.
- [#7630](https://github.com/TanStack/router/issues/7630): the cache JSON answers 404 as
  `text/html` — exactly what the unpatched client feeds to `r.json()`.
