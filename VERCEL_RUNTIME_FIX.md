# TutorFlow v1.34.1 — Vercel API startup fix

## Confirmed failure

The production Runtime Logs for commit `4dee9d5cdc5ffc49521d49114e67bea936376423` report:

```text
Error [ERR_MODULE_NOT_FOUND]: Cannot find module '/var/task/src/server/apiRoutes'
imported from /var/task/api/index.js
```

This affects both `/api/server-time` and `/api/generate-quiz`. The API fails while loading its modules, before reaching the quiz handler. The successful frontend build and `dist/server.cjs` build do not verify this separate Vercel API entrypoint.

## Change

Relative imports in the API entrypoint and its backend dependency graph now explicitly reference `.js`, matching the JavaScript emitted for Node ESM. TypeScript, Vite and tsx resolve these specifiers back to the `.ts` source during development. The standalone server entry uses the same convention. Existing Firebase configuration and quiz behavior are preserved.

UI version labels and package metadata are updated to `1.34.1`.

## Regression check

```sh
npm run test:vercel-runtime
```

The new test emits the API's complete runtime dependency graph as ESM JavaScript, then launches it using plain Node **without tsx or bundler resolution hooks**. It starts the Express app and checks that `/api/server-time` returns JSON with HTTP 200. No AI provider is called.

This test reproduces the exact missing-module error before the fix and passes after the fix. Run the existing quiz tests, TypeScript check and build as well:

```sh
npm run lint
npm run test:quiz-ai
npm run build
```

## Deployment verification

After deploying this change, check `/api/server-time` first. It must return JSON containing `epochMs` instead of `FUNCTION_INVOCATION_FAILED`. Then test a small quiz using the configured provider key. A successful local runtime test does not replace checking the actual deployed endpoint.

If development continues in AI Studio, pull/sync this branch's changes back into the AI Studio project so a later export does not restore extensionless backend imports.
