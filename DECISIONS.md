# Decisions

One line each: date · step · decision · reason.

- 2026-12-02 · S0 · Build runs in a Claude Code cloud session (Linux container), not on Muiz's Mac; package files were pulled from the shared Google Drive folder. · The zip couldn't be uploaded to the chat; Drive was the available route.
- 2026-12-02 · S0 · Pinned TypeScript 5.9 and ESLint 9 (not TS 7 / ESLint 10). · typescript-eslint supports TS < 6.1 and @eslint/js 10 conflicts with eslint 9 plugins.
- 2026-12-02 · S0 · `typecheck`/`build` use `tsc -p tsconfig.json --noEmit` (single tsconfig, no project references). · Simpler, same strictness.
- 2026-12-02 · S0 · No router library; a tiny in-house path router handles `/join/:code` and `/dev/components`. · react-router isn't on the approved stack and only two routes are needed.
- 2026-12-02 · S0 · `program.json` deload template has no slots; normalised to `[]` and filled from the current phase's template at runtime. · Doc says "same exercises, 2 sets".
