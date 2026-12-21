---
name: ripe-init
description: Initializes a Ripe architecture project in the current working directory. Use when starting a new Ripe Method project. Scaffolds package.json, Vite, TypeScript, Redux store, routing, and the App component — ready to run after npm install.
---

# Ripe Init

Each file of a new project is a shipped file of this package. The proof app of the package type-checks, lints and tests the same bytes. Copy each file with no change. Do not write a file of the scaffold from memory.

## Before you start

Ask the user for:

1. **The name of the project**, in kebab-case (`my-app`). The files go into the current working directory.
2. **Local persistence: on or off.** Off is the default: a reload starts the app again. On: the app saves the whole state in the storage of the browser and gives it back after a reload. Before you ask, tell the user the three facts of `building-ripe-store` → [local-persistence.md](../building-ripe-store/local-persistence.md#before-the-feature-goes-on).
3. **Reports of handled failures: on or off.** Off is the default: the app reports only a throw that no listener holds. On: the app also reports each failure action, except the outcomes that `expected.ts` lists. The failure actions are the same either way, so the operator can turn it on later with no change to a feature.

## The steps

1. Copy the files of this table, with the same relative paths.

| Copy | To |
|---|---|
| `files-root/` of this skill | the root of the project. `gitignore` becomes `.gitignore`. |
| `files/` of this skill | `src/` |
| `files/` of `building-ripe-store` | `src/` |
| `files/` of `building-ripe-components` | `src/` |
| `files/` of `building-ripe-tests` | `src/` |
| `scripts/nuance-marks.mjs` of `ripe-audit` | `scripts/` |

2. Replace `PROJECT_NAME` with the name of the project in each copied file. After the step, `rg -l PROJECT_NAME` finds nothing.
3. In `CLAUDE.md`, write each `{...}` place.
4. Run `npm install`, `npm run typecheck`, `npm run lint`, `npm test` and `npm run nuance`. The scaffold is done when each one passes.
5. Only with local persistence on: do the steps of [local-persistence.md](../building-ripe-store/local-persistence.md#to-turn-the-feature-on), then run the checks of step 4 again.
6. Only with reports of handled failures on: do the steps of [files.md → Reports of handled failures](files.md#reports-of-handled-failures), then run the checks of step 4 again.

Tell the user:

```
Scaffold complete — typecheck, lint, tests and the nuance check are green. To start:

  npm run dev
```

## What the project has after the scaffold

| Folder | Files |
|---|---|
| The root | `package.json`, `tsconfig.json`, `tsconfig.node.json`, `eslint.config.js`, `vite.config.ts`, `index.html`, `.gitignore`, `CLAUDE.md`, `CONTEXT.md`, `PROGRESS.md`, `TASK-ARCHIVE.md`, `docs/decisions.md`, `scripts/nuance-marks.mjs` |
| `src/` | `main.tsx`, `config.ts`, `setupTests.ts`, `vite-env.d.ts` |
| `src/router/` | `router.ts`, `routes.tsx`, `types.ts` |
| `src/components/` | `App/` with its test, `GlobalStyle/`, the primitives `Button/` and `Message/` |
| `src/hooks/` | `useLocationBridge.ts`, `useStartOnActivation.ts` with its test |
| `src/assets/` | `locales/en.ts`, `locales/index.ts`, `styles/tokens.css`, `styles/localProperties.ts`, the test of the tokens |
| `src/store/` | `store.ts`, `listener.ts`, `types.ts`, `index.ts`, `failure.ts`, `optimistic.ts`, `waits.ts`, `__tests__/makeTestHarness.ts`, `__tests__/settle.ts`, the tests of `failure.ts` and `listener.ts` |
| `src/store/app/` | `types.ts`, `app.actions.ts`, `app.reducer.ts`, `app.listener.ts`, two tests |
| `src/store/router/` | `types.ts`, `router.actions.ts`, `router.reducer.ts`, one test |
| `src/store/monitoring/` | `monitoring.listener.ts`, one test |
| `src/lib/modules/monitoring/` | `index.ts`, `types.ts`, `driver.ts`, `consoleDriver.ts`, two tests |
| `src/shared/api/` | `monitoring.ts` |

Why each file is as it is, and which files a builder changes: [files.md](files.md).

## Next steps

To add a feature, follow `building-ripe-store` → [creating-a-branch.md](../building-ripe-store/creating-a-branch.md): it gives the steps in order and names the guide of each step. For a journey of steps, follow `building-ripe-flows` → [creating-a-flow.md](../building-ripe-flows/creating-a-flow.md).
