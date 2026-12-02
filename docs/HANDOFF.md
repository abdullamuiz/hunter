# HANDOFF: resume here (cache for a new Claude session)

Read this first instead of the old build chat. Then read `CLAUDE.md`, and `BUILD_LOG.md` only if you need step history.
Updated 2026-12-03.

## Open draft PRs (owner reviews and merges; Claude never merges)
| PR | Branch → base | What |
|---|---|---|
| #21 | `fix/google-signin-loop` → `main` | Google sign-in loop on phones: popup sign-in (redirect only if the popup is blocked), onboarding step kept in sessionStorage (`hp-onboarding-step`), auto-advance to PROFILE when signed in. **Merge first.** |
| #19 | `feat/meal-plan` → `main` | Meal plan: dish builder from `foods.json`, plan +10 / eat +25 / on-plan day +30, flexible meals 2/week, reward meals (5 on-plan days in a week → 1 token, max 2, +40 XP), desi starter plates. GAME_RULES §13c. |
| #20 | `feat/character` → `feat/meal-plan` | Line-art mannequin (`components/character`), shaped by sex/BMI/rank; GlowUp onboarding step "YOUR FORM"; @username + photo or rank portrait; Hunter Profile + Since Day 1. Final onboarding button "Enter the System". |
| #22 | `feat/penalty-zone` → `feat/character` | Penalty Marks (`engine/marks.ts`), crimson theme (`html[data-zone]`), MarksWindow, QuestAlerts (08:00/20:00/22:00/22:45), Daily Quest .ics. GAME_RULES §4. |

Merge order: **#21 → #19 → #20 → #22**. After #21 merges, `feat/character` will conflict in `src/screens/Onboarding.tsx` (both edit it): keep #21's `STEP_KEY` / sessionStorage step + `signedIn` auto-advance, and #20's 11-step flow with FormStep and the "Enter the System" button. In `BLOCKERS.md`, #21 adds item 5 and #22 adds item 6, so keep both.
When GitHub retargets a stacked PR after its base merges, rebase it onto `main` (no force-push by Claude: create a new branch name if history must change).

## Working conventions (learned the hard way)
- e2e: run with blank Firebase env, then revert screenshots:
  `VITE_FIREBASE_API_KEY= VITE_FIREBASE_PROJECT_ID= VITE_FIREBASE_APP_ID= VITE_FIREBASE_AUTH_DOMAIN= VITE_FIREBASE_STORAGE_BUCKET= VITE_FIREBASE_MESSAGING_SENDER_ID= npm run test:e2e` then `git checkout -- docs/screens`.
- GitHub: GraphQL is blocked in the cloud box; use REST: `gh api repos/abdullamuiz/hunter/pulls -f title=… -f head=… -f base=… -F draft=true -F body=@file`.
- Store pattern: `begin(s)` → `award(w, xp, label, key)` (idempotent keys) → `s.commit(w)`. Background updates that run on mount must write KV only (`set({kv}); repo.putKV('state', kv)`), or they race a user action's commit.
- Zustand selectors must not return fresh `[]`/`{}` (infinite render loop); use a module constant.
- Dev renders: `/dev/components`, `/dev/character?big&pair`, `/dev/penalty?part=marks|notifications|seal|reward`. In a dev server, `await import('/src/store/useHunter.ts')` inside Playwright `page.evaluate` reaches the live store for screenshots.
- Never: push to `main`, force-push, merge, `firebase deploy/login`, `sudo`, Anthropic key in source, Solo Leveling names/art.

## Still to build (owner asked, not started)
1. **Rank tiers:** E-III → E-II → E-I inside each rank, 4-week tier checks, 12-week Re-Assessment. Tie to the real-outcome rank rules (`engine/ranks.ts`, MULTIPLAYER §3 journey %).
2. **Rank unlock cards:** an original full-screen card per rank-up (crescent-and-wave emblem, rank hue from `HunterFigure` `RANK_HUE`). No "ARISE", no "Shadow Monarch".
3. **Background push (FCM)**: blocked on the Blaze plan (BLOCKERS 6).

## Owner-only items
See `BLOCKERS.md` (3 Firebase console checks, 4 deploy secrets, 5 optional auth domain, 6 FCM/Blaze).
