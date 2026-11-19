---
name: ripe-init
description: Initializes a Ripe architecture project in the current working directory. Use when starting a new Ripe Method project. Scaffolds package.json, Vite, TypeScript, Redux store, routing, and the App component — ready to run after npm install.
---

# Ripe Init

## Before You Start

Ask the user for:
1. **Project name** — kebab-case (e.g. `my-app`). Used in `package.json` only — all files are written into the current working directory.

Then read `config-templates.md`, `store-templates.md`, `app-templates.md`, `assets-templates.md` and `monitoring-templates.md` before creating any files.

The app reports from its first commit through the error-reporting seam and the Console driver. The scaffold adds no vendor package: a vendor driver comes later, from the `setup-fe-error-monitoring` skill, behind the same seam.

---

## Substitutions

Replace these placeholders in all templates before writing:

| Placeholder | Replace with |
|-------------|-------------|
| `PROJECT_NAME` | The kebab-case project name provided by the user |

---

## File Creation Checklist

Create these files; the scaffold is done when every entry exists.

### Configuration
- [ ] `package.json` — see config-templates.md
- [ ] `tsconfig.json` — see config-templates.md
- [ ] `tsconfig.node.json` — see config-templates.md
- [ ] `eslint.config.js` — see config-templates.md
- [ ] `vite.config.ts` — see config-templates.md
- [ ] `src/vite-env.d.ts` — see config-templates.md
- [ ] `src/setupTests.ts` — see config-templates.md
- [ ] `index.html` — see config-templates.md
- [ ] `.gitignore` — see config-templates.md

### Entry Point
- [ ] `src/main.tsx` — see app-templates.md

### Components
- [ ] `src/components/App/App.tsx` — see app-templates.md
- [ ] `src/components/App/App.styled.tsx` — see app-templates.md
- [ ] `src/components/App/index.ts` — see app-templates.md
- [ ] `src/components/GlobalStyle/GlobalStyle.tsx` — see assets-templates.md
- [ ] `src/components/GlobalStyle/index.ts` — see assets-templates.md

### Assets: locale and tokens
- [ ] `src/assets/locales/en.ts` — see assets-templates.md
- [ ] `src/assets/locales/index.ts` — see assets-templates.md
- [ ] `src/assets/styles/tokens.css` — see assets-templates.md
- [ ] `src/assets/styles/localProperties.ts` — see assets-templates.md
- [ ] `src/assets/styles/__tests__/tokens.test.ts` — see assets-templates.md

### Store — Root
- [ ] `src/store/types.ts` — see store-templates.md
- [ ] `src/store/listener.ts` — see store-templates.md
- [ ] `src/store/store.ts` — see store-templates.md
- [ ] `src/store/index.ts` — see store-templates.md

### Store — app branch
- [ ] `src/store/app/types.ts` — see store-templates.md
- [ ] `src/store/app/app.actions.ts` — see store-templates.md
- [ ] `src/store/app/app.reducer.ts` — see store-templates.md

### Store — router branch
- [ ] `src/store/router/types.ts` — see store-templates.md
- [ ] `src/store/router/router.actions.ts` — see store-templates.md
- [ ] `src/store/router/router.reducer.ts` — see store-templates.md

### Router (routing config)
- [ ] `src/router/types.ts` — see app-templates.md
- [ ] `src/router/routes.tsx` — see app-templates.md
- [ ] `src/router/router.ts` — see app-templates.md

### Config & lib
- [ ] `src/config.ts` — see store-templates.md
- [ ] `src/lib/utils/.gitkeep` — empty file, just create it

### Monitoring — the error-reporting seam
- [ ] `src/lib/modules/monitoring/types.ts` — see monitoring-templates.md
- [ ] `src/lib/modules/monitoring/consoleDriver.ts` — see monitoring-templates.md
- [ ] `src/lib/modules/monitoring/driver.ts` — see monitoring-templates.md
- [ ] `src/lib/modules/monitoring/index.ts` — see monitoring-templates.md
- [ ] `src/lib/modules/monitoring/__tests__/monitoring.test.ts` — see monitoring-templates.md
- [ ] `src/lib/modules/monitoring/__tests__/monitoring.silent.test.ts` — see monitoring-templates.md

### Shared api
- [ ] `src/shared/api/monitoring.ts` — see monitoring-templates.md

### Store — monitoring branch (listener only)
- [ ] `src/store/monitoring/monitoring.listener.ts` — see monitoring-templates.md
- [ ] `src/store/monitoring/__tests__/monitoring.listener.test.ts` — see monitoring-templates.md

### Store — test seam
- [ ] `src/store/__tests__/makeTestHarness.ts` — copy from building-ripe-tests/SKILL.md → The Harness

### Context & Progress
- [ ] `CLAUDE.md` — see claude-md-template.md
- [ ] `CONTEXT.md` — glossary-only stub: a `# PROJECT_NAME — Context` heading + `## Glossary` with an empty `| Term | Meaning |` table. Terms get added as they're decided — glossary and nothing else.
- [ ] `PROGRESS.md` — initial task board (empty table, 5-7 slots)
- [ ] `TASK-ARCHIVE.md` — initial archive (header only)

---

## After Creating All Files

Run `npm install`, `npm run typecheck`, `npm run lint` and `npm test`. The scaffold is done when typecheck, lint and tests are green.

Tell the user:

```
Scaffold complete — typecheck, lint and tests are green. To start:

  npm run dev
```

## Next Steps

To add a feature end-to-end, follow `building-ripe-store` → **The Feature Loop** — it orders the whole vertical slice (state → actions → listeners → routes → components → selectors → tests → verification) and links each step to its skill.
