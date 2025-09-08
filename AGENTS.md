# Repository Guidelines

## Project Structure & Modules
- Root: pnpm workspace managing packages and scripts.
- `packages/core`: TypeScript game engine and utilities (unit tests live here).
- `packages/game`: Babylon.js client app (Vite dev/preview, game assets under `public/shared-data`).
- `packages/editor`: Content/level editor (Vite app; sources for shared assets under `public/shared-data`).
- `scripts/sync-master-data.js`: Copies editor shared data into the game folder.

## Build, Test, and Dev Commands
- Install: `pnpm install` (root installs all workspaces).
- Dev (game/editor): `pnpm --filter @idle-rpg/game dev`, `pnpm --filter @idle-rpg/editor dev`.
- Preview: `pnpm --filter @idle-rpg/game serve`, `pnpm --filter @idle-rpg/editor serve`.
- Build all: `pnpm -r build` (per-package TypeScript/Vite builds).
- Type-check: `pnpm -r type-check`.
- Clean: `pnpm -r clean`.
- Sync data: `pnpm run sync-data` (mirror editor `public/shared-data` to game).
- Tests (core): `pnpm --filter @idle-rpg/core test` or `test:watch`.

## Coding Style & Naming
- Language: TypeScript (strict mode; ES2020). Prefer explicit return types and narrow types.
- Imports: use path aliases (`@idle-rpg/core`, `@idle-rpg/game`, `@idle-rpg/editor`).
- Classes: PascalCase (e.g., `Engine.ts`, `TitleScene.ts`).
- Utilities: camelCase filenames (e.g., `statusCalculations.ts`).
- Identifiers: camelCase for vars/functions, PascalCase for classes/types, UPPER_SNAKE_CASE for constants.
- Formatting/lint: no linter configured; match surrounding style and keep 2-space indentation.

## Testing Guidelines
- Framework: Vitest (configured in `packages/core`).
- Location: co-located `*.test.ts` next to sources (see `src/utils`).
- Scope: unit tests for pure logic in core; aim to cover calculations and data loaders.
- Run: `pnpm --filter @idle-rpg/core test` (CI-friendly: `pnpm --filter @idle-rpg/core test:run`).

## Commit & Pull Requests
- Commits: imperative, present tense; prefix scope (`core:`, `game:`, `editor:`, `repo:`). Keep subject ≤72 chars; add rationale in body.
- PRs: include summary, linked issues, screenshots/video for UI changes, and steps to reproduce/test. Note if `sync-data` was run and which packages you built/verified.

## Tips & Configuration
- Assets flow: edit in `packages/editor/public/shared-data`; run `sync-data` before running the game or committing.
- Package manager: pnpm@8 (prefer `pnpm` over npm/yarn).
- Babylon.js: 7.x used by game/editor; keep engine-agnostic logic in `core`.
