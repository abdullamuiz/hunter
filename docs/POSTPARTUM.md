# Postpartum & pregnancy mode (`engine/postpartum.ts`, `engine/survey.ts`)

Based on the owner's "28-Day Postpartum Recovery Workout Plan v2", checked against public guidance:
CDC (pregnant/postpartum activity), NHS (exercise after birth), ACOG Committee Opinion 804, the 2019 UK
return-to-running guideline (Goom, Donnelly & Brockwell) and the BJSM postpartum infographic. Not medical advice.

## Who gets it
Women only, from the **Life stage** survey page (onboarding) or Settings → Your plan.
- **Pregnant** → gentle mode: Daily Quest = timed walk, breathing, stretches, water (`recoveryItems`, units `min`);
  no fasting (`pregnancy` health flag), no baseline tests, Gates sealed, gym routine off.
- **Given birth** → asks months since birth (decimals for weeks), delivery type, doctor/midwife clearance,
  breastfeeding, sessions per day (1–3), home or gym, and an acknowledgement of the stop signs (required).

## Status (`ppStatus`)
`early` (< 6 weeks vaginal, < 8 weeks C-section) → `awaiting` (no clearance) → `check` (cleared, no baseline) →
`active` (28-day program) → `graduated` (normal Hunter plan). Until `active`: walks and breathing only.

## Custom baseline (RECOVERY CHECK, `PpCheckForm`)
Tummy-gap self-check (fingers + firm/soft), pelvic floor symptom screen, comfortable walking time, and once
cleared and past the minimum weeks: glute bridges in 60 s, knee side plank hold, single-leg balance.
- Any symptom, or a gap > 2½ fingers that feels soft → plan **holds at Week 2**, physio suggested, no graduation test.
- Strong, symptom-free, ≥ 12 weeks after birth → starts at Week 2.

## Session limits (the owner's "2–3 × 30 min" request, adjusted to guidance)
- Every session ≤ **30 min** including a 3-min warm-up (`fitWorkout` trims sets to fit). Tested for every workout, week, track.
- **Max 3 sessions a day**, but only **one** is a strength workout; the others are walks, breathing or mobility.
  Guidance favours spreading ~150 min/week of moderate activity and short bouts over long hard days.
- Slept under 5 hours → **one session, a set fewer** on each move.

## Progression
4 × 7-day calendar (A/B/C/D, walk, mobility, rest), home or gym moves from the owner's plan with cues.
Day 27+: graduation test (5 checks). Pass → graduated. Fail → weeks 3–4 repeat (programStart = today − 14).

## Game rules in recovery (health guardrails override game rules)
- Daily Quest is the gentle recovery set (overrides "fixed per rank"). No indoor swap, no hidden "do double" quest.
- Penalty Zone = 10 min seated mobility, never a hard walk, never food.
- Gates sealed; missed training days are not Dungeon Breaks.
- Rank: weight and waist targets are hidden and paused; rank-ups wait until graduation. XP, level and streak still grow.
- Ticking a session done: +15 XP once per session per day (reversible).
- Calories: breastfeeding = max(1,800, maintenance + 400 − 300); otherwise the normal target.
- Privacy: `survey` and `postpartum` never leave `users/{uid}/private` (blocked in `publicCard.ts`).
