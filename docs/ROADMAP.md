# Roadmap

> **The executable plan is `docs/BUILD_STEPS.md` (S0–S12).** This file is the product-level summary kept for reference. Mapping: M0→S0 · M1→S1–S2 · (persistence)→S3 · (shell)→S4 · M2→S5 · M3→S6 · M4→S7 · M5–M6→S8 · M10→S9 · M8→S10 · M9→S11 · M7→S12.


Each milestone ends with `npm run build` ✓, `npm test` ✓, a commit, and a plain-language "check it on your phone" note.

## M0: Scaffold
Vite/React/TS, Tailwind with tokens, self-hosted fonts, Zustand, Dexie, PWA, Vitest. Header + 5-tab bottom nav (Quest, Gates, Vitals, Hunter, Guild), empty screens in the navy/rounded style. Data JSON typed + sanity test. Firebase Hosting workflow (created, not run).

## M1: Engine + tests (≥ 60 tests)
`time` (04:00 boundary, Maldives tz) · `xp` (curve, multipliers, cap 1.3) · `dailyQuest` (rank set, counters, claimable, substitutions) · `rollover` (streak, shields, back-to-back rule, penalty, habit counters) · `penalty` · `loot` (seedable RNG) · `fasting` (stages, water gate, 20 h cap, 24 h break, SOS, window bonus, clean fast) · `hydration` (cup XP, target, buff before 17:00) · `buffs` · `attributes` (base + focus) · `skillWeb` · `shadows` (rise at 30, fade after 3 misses) · `bosses` · `ranks` (requirements incl. N/M) · `gates` (sealing, one reward/day) · `program` (phase/week/deload) · `guardrails` (G1–G9) · `nutrition` · `report`.

## M2: Onboarding + Quest tab
Awakening flow (9 steps). System window, Penalty Zone window, Daily Quest portal + counters + claim + loot overlay, Stealth Mode card, Boss card + weight log, habit side quests, Nightly Report → Journal sheet. Level-up overlay, toasts.

## M3: Vitals
Hydration cups/targets/buff, ticks, XP rules card, reminders (in-app + Notification API) and `.ics` export, fasting history.

## M4: Gates
Gate list with sealing, session view (timer, rest, set logging, guide, mission switching, leave/keep progress), gate-cleared rewards, warm-up/cool-down, skill-tree view + evolve prompt, Safe Zone deload gate, wake lock + haptics.

## M5: Hunter
License card + buffs, attributes with stat-point allocation, Skill Web (SVG) + node sheets, Shadow Army + ARISE overlay, Rank Path with live requirement progress + Re-Assessment flow, body log + charts, PR board, guardrail panel, blood-work checklist.

## M6: Shop + Journal export + Settings
Shop items, custom rewards, inventory use (Rest Day Pass rules, Shield cap, XP Potion, Instant Dungeon Key), real-life claimed marking. Journal report export (today / 7 days). Settings + backup export/import + disclaimer.

## M7: Polish
All overlays (Quest Complete, Boss Defeated, Re-Assessment, Arise, Penalty Cleared), reduced motion, empty states, accessibility pass, Lighthouse PWA ≥ 90, real-phone test.

## M8: Firebase account + sync
Firebase init from env, Google sign-in + guest mode, Dexie → Firestore sync queue, pull on new device, public hunter card writer, Privacy settings with card preview, `firestore.rules` deployed with emulator tests (owner-only private data proven), Firebase Hosting + GitHub Action deploy.

## M9: Guilds
Create/join (invite code + deep link), guild header, weekly leaderboards, Guild Raid boss with damage events, Rival Duels, auto System feed with reactions, nudges after 20:00, leave/remove member. Test with 2–3 accounts in the emulator.

## M10: Exercise media
Script `scripts/copy-exercise-frames.ts` copies only mapped frames from `@bryllim/workout-guide` (`exercises.json → media`) into `public/exercises/`; 3-frame loop in the guide sheet and gate session; Credits screen (CC BY-SA 4.0 attribution incl. Everkinetic).

## v2 ideas
Cloud Functions for server-side raid/duel tallies + anti-cheat, background push reminders and nudges (FCM), in-app Claude via serverless proxy, step-count import (Health/Google Fit), photo comparison slider, past-self ghost rival.
