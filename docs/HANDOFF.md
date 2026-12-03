# HANDOFF: resume here (cache for a new Claude session)

Read this first instead of the old build chat. Then read `CLAUDE.md`, and `BUILD_LOG.md` only if you need step history.
Updated 2026-12-03.

## PR state (2026-12-03)
- Merged into `main`: #21 (Google sign-in loop fix: popup sign-in, onboarding step kept in sessionStorage `hp-onboarding-step`, auto-advance when signed in) and #19 (meal plan + reward meals, GAME_RULES §13c).
- #20 (character) and #22 (Penalty Zone) were merged into their stacked bases, not into `main`. **#24** (`feat/character` → `main`) carries both, with the Onboarding.tsx and BLOCKERS.md conflicts already resolved. Merge #24 next.
- #23: this file.
- What #24 adds: line-art mannequin (`components/character`), GlowUp "YOUR FORM" step, @username + photo/rank portrait, Hunter Profile + Since Day 1; Penalty Marks (`engine/marks.ts`), crimson theme (`html[data-zone]`), MarksWindow, QuestAlerts (08:00/20:00/22:00/22:45), Daily Quest .ics. GAME_RULES §4.
- Lesson: with stacked PRs, merge the bottom one into `main` first, then retarget the next PR to `main` before merging it. Prefer branching new work off `main`.

## 2026-12-03 (later)
- #24 merged and deployed: main has meals, sign-in fix, character, Penalty Zone.
- `feat/onboarding-v2` (draft PR): 9-step onboarding, CHOOSE YOUR HUNTER, morphing profile figure, (i) help on fields, PAR-Q+ health flags (`engine/healthFlags.ts`), starting stats, recomp calories fix, Sabzi → Veggies.
- App audit (Playwright crawl of every screen): no runtime errors or console errors; only fix needed was the header gold chip touch area.

- #25 merged and deployed. `feat/placement` (draft PR): Placement Trial (D/C start after 7 observed days), 20-minute Baseline circuit (home/gym, safe-move chips, AMRAP timer, HunterPose art), neck/hip tape measures.

- #26–#29 merged (placement, baseline circuit, start over, indoor swap). `feat/gym-mode` (draft PR): gym Daily Quest from the hunter's own routine, Settings → Training, 12-week Rank Check (GAME_RULES §3).

## 2026-12-03 (survey + postpartum)
- #31 (no seed data) merged. `feat/survey-postpartum` (draft PR): intake survey onboarding (`engine/survey.ts`, `screens/onboarding/survey/`, step ids in `screens/onboarding/flow.tsx`), WELLNESS PROFILE, pregnancy/postpartum recovery mode (`engine/postpartum.ts`, `store/actions/postpartum.ts`, `components/postpartum/`, docs/POSTPARTUM.md), Settings → Your plan. e2e: `tests/e2e/recovery.spec.ts`.

## Working conventions (learned the hard way)
- e2e: run with blank Firebase env, then revert screenshots:
  `VITE_FIREBASE_API_KEY= VITE_FIREBASE_PROJECT_ID= VITE_FIREBASE_APP_ID= VITE_FIREBASE_AUTH_DOMAIN= VITE_FIREBASE_STORAGE_BUCKET= VITE_FIREBASE_MESSAGING_SENDER_ID= npm run test:e2e` then `git checkout -- docs/screens`.
- GitHub: GraphQL is blocked in the cloud box; use REST: `gh api repos/abdullamuiz/hunter/pulls -f title=… -f head=… -f base=… -F draft=true -F body=@file`.
- Store pattern: `begin(s)` → `award(w, xp, label, key)` (idempotent keys) → `s.commit(w)`. Background updates that run on mount must write KV only (`set({kv}); repo.putKV('state', kv)`), or they race a user action's commit.
- Zustand selectors must not return fresh `[]`/`{}` (infinite render loop); use a module constant.
- Dev renders: `/dev/components`, `/dev/character?big&pair`, `/dev/penalty?part=marks|notifications|seal|reward`. In a dev server, `await import('/src/store/useHunter.ts')` inside Playwright `page.evaluate` reaches the live store for screenshots.
- Never: push to `main`, force-push, merge, `firebase deploy/login`, `sudo`, Anthropic key in source, Solo Leveling names/art.

## Still to build (owner asked, not started)
0. Visual audit of the onboarding on a real phone after onboarding-v2 merges.
1. **Rank tiers:** E-III → E-II → E-I inside each rank, 4-week tier checks, 12-week Re-Assessment. Tie to the real-outcome rank rules (`engine/ranks.ts`, MULTIPLAYER §3 journey %).
2. **Rank unlock cards:** an original full-screen card per rank-up (crescent-and-wave emblem, rank hue from `HunterFigure` `RANK_HUE`). No "ARISE", no "Shadow Monarch".
3. **Gym Gates:** gym hunters still get calisthenics Gates (workouts); a gym version of the program is not built.
4. **Background push (FCM)**: blocked on the Blaze plan (BLOCKERS 6).

## Owner-only items
See `BLOCKERS.md` (3 Firebase console checks, 4 deploy secrets, 5 optional auth domain, 6 FCM/Blaze).
