# Kickoff Prompt: autonomous full build

> **How to use:** double-click `hunter-protocol-build.zip`, open Terminal inside the new `hunter-protocol` folder, run `claude`, and paste everything below the line. Then walk away. Claude Code works through every step in `docs/BUILD_STEPS.md` without stopping and writes `BUILD_REPORT.md` when finished.

---

Build the **Hunter Protocol** app end-to-end, autonomously, in this folder.

## 0. Setup
- If `hunter-protocol-build.zip` is here and not yet extracted, unzip it and move the contents of its `hunter-protocol/` folder into this folder's root (so `CLAUDE.md` sits at the root). Then delete the extracted empty folder (keep the zip).
- Read, in order: `CLAUDE.md`, `docs/BUILD_STEPS.md`, `docs/PRODUCT_SPEC.md`, `docs/GAME_RULES.md`, `docs/HEALTH_GUARDRAILS.md`, `docs/DESIGN_SYSTEM.md`, `docs/DATA_MODEL.md`, `docs/MULTIPLAYER.md`, `docs/AI_NIGHTLY_CHECK.md`, `data/*.json`, and open `prototype/index.html` (the working visual mock to match).

## 1. Operating mode: UNATTENDED
The owner (Muiz) is away from the laptop. **Do not ask questions and do not wait for confirmation.** Work through every step in `docs/BUILD_STEPS.md` from S0 to S12 in order, in this single session.
- **Decisions:** when the docs are silent or contradict each other, choose the option that best matches (1) `HEALTH_GUARDRAILS.md`, (2) `prototype/index.html`, (3) `GAME_RULES.md`, then record it in `DECISIONS.md` (one line: date, step, decision, reason) and continue.
- **Progress log:** keep `BUILD_LOG.md` current. Tick each step's checkboxes as they pass, note test counts, and write the commit hash. If this session is interrupted, the next session continues from the first unticked step (the owner will just say "continue from BUILD_LOG.md").
- **Blockers:** if something fails after 3 genuine fix attempts, or needs something only the owner can provide (Firebase project keys, GitHub remote, a paid service, Java for emulators), write it in `BLOCKERS.md` with exactly what the owner must do, stub or feature-flag around it so the build still passes, and **move on to the next step**. Never stop the whole build for one blocker.
- **Quality gate per step:** `npm run typecheck`, `npm run lint`, `npm test` and `npm run build` must pass before ticking a step. Fix forward; never disable tests to pass.
- **Git:** run `git init` at S0 (branch `main`). Commit at the end of every step with message `S<n>: <summary>`. **The remote is `abdullamuiz/hunter`. Push only to feature branches and open draft PRs; never push to `main`, never force-push, never merge.**
- **Firebase:** no project exists yet. Build all cloud code behind `isCloudConfigured()` (true only when `.env.local` has `VITE_FIREBASE_*` values). Without it the app runs in full guest/local mode. Test cloud logic with unit tests and mocks; run Firestore rules tests in the Emulator Suite only if `java -version` succeeds, otherwise log that in `BLOCKERS.md`. **Never run `firebase deploy` or `firebase login`.**
- **Safety:** never use `sudo`, never write outside this folder, never put any API key in source, never install global packages except `firebase-tools` if needed for emulators. Only add dependencies that `CLAUDE.md` approves; if one is truly required, add it, note it in `DECISIONS.md`, and continue.
- **Context:** if your context gets long, make sure `BUILD_LOG.md` is up to date before compacting so nothing is lost.

## 2. Finish
After S12, write `BUILD_REPORT.md` for the owner in plain language:
- what was built (per screen), test totals, Lighthouse PWA score if measured
- how to run it (`npm install`, `npm run dev -- --host` to open on the phone over the same Wi-Fi, `npm run build && npm run preview`)
- everything in `BLOCKERS.md` turned into a short "What Muiz needs to do next" checklist (create GitHub repo + `git remote add origin … && git push -u origin main`; create Firebase project + fill `.env.local`; `firebase login` + deploy; install Java if emulator tests were skipped)
- the list of `DECISIONS.md` entries worth reviewing.

Start now with S0.
