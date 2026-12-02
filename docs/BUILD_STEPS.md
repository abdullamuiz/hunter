# Build Steps: autonomous plan (S0 → S12)

Each step: do the tasks, pass the **Done when** checks plus the quality gate (`typecheck`, `lint`, `test`, `build`), tick it in `BUILD_LOG.md`, commit `S<n>: …`. Don't skip ahead; don't stop for questions (see `CLAUDE_CODE_PROMPT.md §1`).

---

## S0: Repo & scaffold
- Unzip if needed (prompt §0). `git init -b main`. Add `.gitignore` (node_modules, dist, .env.local, coverage, .firebase, *.log).
- Vite + React 18 + TypeScript strict. ESLint (typescript + react-hooks) + Prettier. Scripts: `dev`, `build`, `preview`, `test`, `test:watch`, `typecheck`, `lint`, `format`.
- Tailwind 3 wired to CSS variables in `src/styles/tokens.css` (copy tokens from `DESIGN_SYSTEM.md §1`). Self-hosted fonts: Michroma, Manrope (variable), Share Tech Mono via @fontsource.
- Folder tree from `CLAUDE.md`. Copy `data/*.json` → `src/data/` with TypeScript types (`src/data/types.ts`) and a sanity test that every cross-reference resolves (gate templates → program, side bosses → exercise steps, media map → steps).
- Create `BUILD_LOG.md` (steps S0–S12 with checkboxes), `DECISIONS.md`, `BLOCKERS.md`.
- **Done when:** `npm run dev` serves a navy page with the three fonts; data sanity test green.

## S1: Engine core (pure TS + Vitest, target ≥ 80 tests by S2)
- `time.ts`: game-day key with 04:00 boundary in `Indian/Maldives` (use `Intl.DateTimeFormat` with timeZone; no heavy tz lib), week key (Saturday start), helpers for 20:00 cut-off and eating window.
- `xp.ts`: `xpToNext`, apply gain with buff multipliers (cap 1.3), level-ups (+2 stat points each), reverse gain on untick.
- `dailyQuest.ts`: rank set lookup (N/M use S), counters, `isClaimable`, `applySubstitutions(flags)`, claim rewards.
- `loot.ts`: weighted table from `system.json`, **seedable RNG** for tests.
- `rollover.ts` + `streak.ts` + `penalty.ts`: finalize day → streak/shield/back-to-back rule/penalty activation; penalty timer + survive rewards; knee-mode alternative.
- **Done when:** rollover edge cases tested: 03:59 vs 04:00, shield use, two misses in a row break even with shields, rest pass counts, penalty locks claim.

## S2: Engine: vitals, ranks, progression
- `hydration.ts` (cup XP to target, target bonus, HYDRATED buff before 17:00, logging cap), `fasting.ts` (stages 12/16/18/20, ≥4 cups gate with deferred payout, 20 h XP cap, 24 h break-now flag, SOS, window bonus, clean fast, late-food reset), `buffs.ts`.
- `ranks.ts` (requirements from `system.json`, **journey-% thresholds** per `MULTIPLAYER.md §3`, N/M holds, never demote), `bosses.ts` (7-day avg damage, regeneration, side-boss rotation), `program.ts` (phase/week/deload/template fill from skill steps + equipment track), `gates.ts` (sealing, types, Red Gate rules, Double Dungeon chance w/ guardrail, instance keys, one reward/day, Dungeon Break after 48 h), `attributes.ts`, `skillWeb.ts`, `shadows.ts` (rise 30, fade after 3 misses, passive XP share), `shop.ts` (purchase rules, Rest Pass 1/week, shield cap).
- `guardrails.ts` G1–G9 reading **per-user health flags**; `nutrition.ts` (Mifflin-St Jeor, −500, floor 1,500, protein); `report.ts` (nightly report text exactly per `AI_NIGHTLY_CHECK.md`, 7-day summary).
- **Done when:** ≥ 80 engine tests pass; for Muiz's seed (86→58 kg) the computed rank thresholds ≈ 81.8 / 76.8 / 70.6 / 64.2 / 58.

## S3: Persistence & stores
- Dexie schema (`DATA_MODEL.md`), repositories, Zustand stores that call engine functions only. Rollover job on app start + every 60 s + on visibility change. Seed Muiz profile on first run (editable). Backup export/import JSON (schemaVersion 2) with in-page confirm.
- **Done when:** integration tests with `fake-indexeddb`: claim → reload → state persists; rollover across simulated days.

## S4: App shell & design system components
- Header (emblem SVG, name, "Shadow Hunter · Rank X", XP bar, level, gold chip → Shop, streak chip), bottom nav (Quest · Gates · Vitals · Hunter · Guild; cream active pill), safe-area handling, toasts, overlay system (Level Up, Quest Complete + loot reveal, Boss Defeated, Re-Assessment, Arise, Penalty Cleared, Gate Cleared).
- Components: `SystemWindow` (HUD frame, corner dots, top notch, red variant), `HudHeader`, `Tab`, `PortalRing`, `QuestRow`, `Stepper`, `Button` variants, `Sheet`, `Segmented`, `ProgressBar`. Respect `prefers-reduced-motion`.
- **Done when:** a `/dev/components` route (dev-only) renders every component in both blue and red System variants; visual parity with the prototype at 375 px.

## S5: Onboarding + Quest tab
- Awakening flow (9 steps, `PRODUCT_SPEC.md §3`) incl. private health flags, equipment, base-stat test → starting skill steps, optional photos (IndexedDB blobs), disclaimer, guest vs sign-in choice (sign-in button disabled with note when cloud not configured).
- Quest tab: System messages, Penalty Quest window, Daily Quest HUD window (QUEST INFO, rows `[x/y]`, +small/+big, claim states, hidden-quest line, caution footer), Stealth Mode card, Boss card + weight log, habit side quests → shadows, joint-flag toggle, Nightly Report card → Journal sheet (save + copy report with clipboard fallback).
- **Done when:** RTL tests for: claim flow with loot overlay, penalty lock/unlock, fasting water gate, journal XP once/day.

## S6: Vitals tab
- Cups grid/targets/status, training/rest toggle, ticks, XP rules card, fasting history (14), reminders: in-app banner scheduler, Notification API opt-in, **`.ics` export** of recurring hydration reminders (RFC 5545 valid, tested).
- **Done when:** ICS output validated by a unit test; HYDRATED buff shows on header/license.

## S7: Gates tab & gate session
- Gate list (normal/red/special/instance sections, sealed states, type legend) from `gates.json`; session view per `GAME_RULES.md §5` (HUD header, timer with rest countdown + vibration + sound after first interaction, wake lock, set logging, mission switching, guide sheet with setup/cues/safety, warm-up & cool-down checklists, finisher, leave vs Red Gate emergency exit, Gate Cleared rewards), skill-tree view + evolve prompt (unlock hit in 2 sessions), Double Dungeon chamber, Safe Zone in deload weeks, Job Change (Kandu Trial) re-test flow.
- **Done when:** full E-gate session completes in a component test with fake timers; Red Gate disables skip/leave but keeps emergency exit.

## S8: Hunter tab & Shop
- License card + buffs + Shop button, attributes with stat-point allocation and focus explanation, Skill Web SVG (7 nodes, tap → sheet), Shadow Army + Arise overlay, Rank Path with live requirement progress, Body log (weight/waist/scan) + recharts (7-day avg), PR board, guardrail panel, blood-work checklist, Settings (schedule, window, cut-off, equipment/track, targets, privacy, backup, re-run onboarding, disclaimer, **Credits**).
- Shop: items from `shop.json`, custom rewards, inventory use rules, "claimed in real life".
- **Done when:** tests for allocation, purchase limits, rank-up overlay trigger from body log.

## S9: Exercise media
- `scripts/copy-exercise-frames.ts`: install `@bryllim/workout-guide` as a devDependency, copy only slugs in `exercises.json → media.map` into `public/exercises/{slug}/frame-{1,2,3}.png` (optionally convert to WebP if `sharp` is already available; otherwise keep PNG). Commit the copied frames, not the package.
- 3-frame loop (respect reduced motion: show frame 2 static) in guide sheet + gate session; fallback icon for `noFrames`.
- Credits screen: CC BY-SA 4.0 attribution (Bryl Lim; Everkinetic for derived frames) with links.
- **Done when:** total copied frames < 6 MB; credits visible in Settings.

## S10: Firebase layer (feature-flagged)
- `cloud/firebase.ts` init only when `isCloudConfigured()`. Google sign-in (popup on desktop, redirect on mobile), guest mode default. Sync queue Dexie → Firestore (`users/{uid}/…`), pull on new device, public hunter card writer (≤ 1 write / 30 s, never body metrics), Privacy screen with live card preview + "share % of journey" toggle.
- `firestore.rules` (root) + `firebase.json` + `.firebaserc` placeholder (`hunter-protocol`), Hosting config for SPA (rewrite to `/index.html`), GitHub Actions workflow file for Firebase Hosting deploy **(created, not run; needs secrets — note in BLOCKERS)**.
- Rules tests with `@firebase/rules-unit-testing` (owner-only private data; guild-mates can read public cards; non-members cannot; join/leave only self). Run only if Java is available; else mark skipped in BLOCKERS.
- **Done when:** app builds and runs with no `.env.local` (cloud UI shows "Cloud not configured"); unit tests for sync queue + public-card mapper pass.

## S11: Guilds
- Guild tab per `PRODUCT_SPEC.md §7b` / `MULTIPLAYER.md §4`: signed-out state, create/join (code + `/join/:code` route), header with invite share (Web Share fallback → copy), weekly Raid boss (Rannamaari etc.) with damage events from engine, leaderboards (XP/Streak/Gates/Quests), Rival Duels, auto System feed + reactions, nudges after 20:00, leave/remove.
- With cloud not configured: show the prototype's **demo guild** (sample friends) clearly labelled "Demo".
- **Done when:** guild engine tests (raid HP/damage, duel winner/tie, weekly reset) pass; demo guild renders.

## S12: PWA, polish, verification
- vite-plugin-pwa (manifest: name "Hunter Protocol", short_name "Hunter", theme `#232a47`, background `#232a47`, icons generated from the emblem SVG at 192/512 + maskable), offline caching of app shell + fonts + exercise frames, update prompt.
- Accessibility pass (labels, focus rings, 44 px targets, colour not sole signal), empty states, reduced motion.
- Playwright (already available or add as devDependency) smoke test at 390×844: onboarding → add reps → claim → gate session → Vitals cup → Hunter → Shop → Guild demo; screenshots saved to `docs/screens/`.
- Lighthouse (if available via `npx lighthouse` with Chromium) → record PWA/perf/a11y scores in `BUILD_REPORT.md`; otherwise note.
- Write `BUILD_REPORT.md` (prompt §2). Final commit `S12: release candidate`.
- **Done when:** all gates green, report written, `BUILD_LOG.md` fully ticked (or blockers listed).
