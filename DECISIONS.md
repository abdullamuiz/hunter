# Decisions

One line each: date · step · decision · reason.

- 2026-12-02 · S0 · Build runs in a Claude Code cloud session (Linux container), not on Muiz's Mac; package files were pulled from the shared Google Drive folder. · The zip couldn't be uploaded to the chat; Drive was the available route.
- 2026-12-02 · S0 · Pinned TypeScript 5.9 and ESLint 9 (not TS 7 / ESLint 10). · typescript-eslint supports TS < 6.1 and @eslint/js 10 conflicts with eslint 9 plugins.
- 2026-12-02 · S0 · `typecheck`/`build` use `tsc -p tsconfig.json --noEmit` (single tsconfig, no project references). · Simpler, same strictness.
- 2026-12-02 · S0 · No router library; a tiny in-house path router handles `/join/:code` and `/dev/components`. · react-router isn't on the approved stack and only two routes are needed.
- 2026-12-02 · S0 · `program.json` deload template has no slots; normalised to `[]` and filled from the current phase's template at runtime. · Doc says "same exercises, 2 sets".
- 2026-12-02 · S1 · Streak increments at claim (or Rest Pass use); rollover only handles misses. · Immediate feedback; same totals.
- 2026-12-02 · S1 · Unticking reverses XP but never de-levels. · Matches the prototype's `loseXP`; avoids taking back stat points.
- 2026-12-02 · S1 · Monarch: a missed Daily Quest still uses a shield / breaks the streak, but never opens the Penalty Zone. · "Daily Quest becomes optional, streaks keep counting."
- 2026-12-02 · S1 · ~4% of loot boxes add an Instance Dungeon Key as an extra drop (not in the weighted table). · system.json table sums to 100 without a key entry.
- 2026-12-02 · S1 · A hot/swollen joint flag also swaps the Daily Quest legs item to glute bridges. · G4 locks squat/lunge for 3 days; health guardrails win.
- 2026-12-02 · S2 · Risen shadows pay base XP +50% when ticked. · "+50% of their XP passively when ticked (autopilot reward)" is ambiguous; this reads as a bonus.
- 2026-12-02 · S2 · Main-boss gold 100/200/300/400/500/800 (from the prototype); side bosses pay gold = XP ÷ 2. · bosses.json has no gold values.
- 2026-12-02 · S2 · Main bosses are rescaled to each user's start→goal; side waist bosses shift by the user's start waist. · Every user is their own protagonist.
- 2026-12-02 · S2 · G6 running weight = start − 21.5% of the journey (= 80 kg for Muiz). · Generalises "7-day avg ≤ 80 kg".
- 2026-12-02 · S2 · Base-stat test = one benchmark exercise per tree; start at the benchmark step, one easier (< 50% of its unlock target) or one harder (≥ target). · Docs don't define the test; Phase 1 is "learn form, don't chase intensity".
- 2026-12-02 · S2 · Rank waist thresholds use the journey formula (C 95.2, B 90.2, A 85, S 80 cm for Muiz) rather than the table's rounded 96/90. · MULTIPLAYER.md §3 makes the formula canonical.
- 2026-12-02 · S2 · Job Change passes when at least 3 of the 5 base-stat tests improve on the last test. · No phase targets are defined in the docs.
- 2026-12-02 · S2 · Protein range = 1.6–1.9 g/kg of goal weight rounded to 5 g (95–110 g at 58 kg). · Matches the guardrail's stated range.
- 2026-12-02 · S3 · Added Dexie tables `kv` (misc state: joint-flag days, supplements, base tests, feed) and `syncQueue` in schema version 2. · Keeps DATA_MODEL v1 tables intact; cloud sync needs a queue.
- 2026-12-02 · S3 · Fasting stage XP is idempotent via `fast.stagesAwarded` (fasts cross days), other XP via `day.xpAwarded` keys. · Matches the data model.
- 2026-12-02 · S3 · Seeded profile assumes Muiz's health flags (gout, knee, nerve) on; onboarding lets him change them. · Seed is his; guardrails must be on from day 1.
- 2026-12-02 · S4 · Prototype CSS ported into `globals.css` (class names kept) with Tailwind for layout utilities. · Fastest route to visual parity; Tailwind theme still reads the same CSS variables.
- 2026-12-02 · S4 · Motion uses CSS keyframes (disabled under prefers-reduced-motion) instead of framer-motion. · Smaller bundle; same effects as the prototype.
- 2026-12-02 · S5 · Meal quick-tags (G3) live in the Journal sheet. · Keeps the Quest tab short; tags are logged at the same evening moment.
- 2026-12-02 · S5 · Side quests show the 6 shadow habits plus recovery quests, phase-gated training extras, Saturday weekly quests and guardrail-driven dynamic quests. · quests.json content needed a home; Vitals keeps the water ticks.
- 2026-12-02 · S7 · A walking finisher counts ≈ 0.1 km per minute (6 km/h brisk) toward the Daily Quest walk and AGI; stair rounds add no distance. · Docs say finisher km counts but give no conversion.
- 2026-12-02 · S7 · "Leave gate" keeps the run saved (IndexedDB `kv.activeRun`) and shows "Resume" on that gate; entering another gate replaces it. · "Leave anytime, progress kept."
- 2026-12-02 · S7 · Exercise "More on this exercise" external link omitted. · DAREBEE may only be linked, never copied; no stable per-exercise URLs exist in the data, so no link rather than a wrong one.
- 2026-12-02 · S8 · recharts is lazy-loaded inside the Body panel. · Keeps the first load small on a phone.
- 2026-12-02 · S8 · Blood-work checklist (uric acid, HbA1c, lipids, kidney, liver, vitamin D, B12) is a dated reminder list only. · Spec names the checklist but not its items; the app never interprets results.
- 2026-12-02 · S9 · Frames kept as PNG (sharp not available); 2.99 MB total. · BUILD_STEPS allows PNG when sharp isn't already installed.
- 2026-12-02 · S10 · Private Firestore docs live at `users/{uid}/private/{kind}/entries/{id}` (MULTIPLAYER.md's `users/{uid}/private/days/{date}` has an odd segment count, i.e. a collection, not a document). · Still under the owner-only `users/{uid}/**` rule.
- 2026-12-02 · S10 · firebase-tools and @firebase/rules-unit-testing@6 installed as local devDependencies (not global). · Same capability, nothing installed outside the project.
- 2026-12-02 · S10 · New-device pull happens only when the local device has (almost) no history; otherwise the local copy is queued and pushed. · Dexie is the device source of truth.
- 2026-12-02 · S11 · Raid damage is each member's absolute weekly total computed from their own logs and written idempotently (`damage.{uid}`), instead of per-event increments. · Survives offline/retries without double counting.
- 2026-12-02 · S11 · Demo guild (no cloud) uses the prototype's sample friends plus the user's real weekly numbers, labelled DEMO; nudges/reactions there are local only. · BUILD_STEPS S11.
