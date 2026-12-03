# Health Guardrails (override game rules)

The app is not medical advice. These rules keep the game from rewarding things that could hurt the user. Implement in `src/engine/guardrails.ts`; each returns `{ id, level: 'info'|'warn'|'stop', message, action? }` shown in the System message box and the Status guardrail panel.

## User conditions
- **Gout history** (right knee flare early 2026, recovered Oct 2026).
- **Meralgia paresthetica** (right outer thigh — nerve compression at the hip crease; worsened by abdominal fat, tight waistbands, prolonged deep hip flexion).
- **Knee** — previous gout site; keep impact low at current weight.
- **Insulin resistance markers** — visceral fat level 13; OMAD-style eating.
- Supplements: Neurobion B-complex (morning), Uprise D3 (with meal), magnesium 400 mg (2 × 200 mg effervescent, night).

## Health screening flags (every user; `engine/healthFlags.ts`)
Onboarding step HEALTH CHECK and Settings ask PAR-Q+-style questions. Each flag says in the UI exactly what it changes, and only these effects are claimed:
- **Heart condition, chest pain on effort, dizziness/fainting, medication for heart/BP/sugar, pregnancy** → doctor-clearance notice (onboarding, base test, Hunter guardrails) and a stop rule on every gate.
- **Dizziness, medication** → Stealth Mode fasting capped at 14 h (stage XP above 14 h is not paid; G7 stop message at 14 h).
- **Diabetes, history of disordered eating, pregnancy** → Stealth Mode fasting off: no auto-start, no fasting XP, Last bite only records food time.
- **High blood pressure** → breathing reminder on every gate (breathe out on effort, no breath-holding).
- **Lower back pain** → deep hip-flexion core steps held back in Phase 1 (same rule as the nerve flag) + gate reminder.
- **Shoulder/wrist, asthma** → gate reminders (incline push-ups / fists; 10-min warm-up, inhaler nearby).
- Gout, knee and nerve keep their existing rules (G3–G6).
Flags are private (`users/{uid}/private`), never on the public card.

## G1 — Weight-loss rate (gout + muscle protection)
- Compute 7-day avg vs previous 7-day avg.
- Loss > **1.2 kg/week** for 2 weeks → `warn`: "Losing too fast raises uric acid. Eat at maintenance today, +2 cups water." Add quest "Eat a full protein meal today".
- Target band shown on Status: **0.5–0.9 kg/week**.
- Bosses still take damage, but no extra XP for fast loss.

## G2 — Hydration
- Training day target 3.0 L, rest day 2.5 L. If G1 is active, +0.5 L.
- If by 17:00 < 50% target → System line: "Uric acid clears with water. Drink 2 cups now."

## G3 — Purines (gout)
- Meal quick-tags: `chicken`, `eggs`, `fish`, `red meat`, `organ meat`, `shellfish`, `sugary drink`.
- ≥ 3 days with `red meat`/`organ meat`/`shellfish` in the last 7 → `warn`.
- Any `sugary drink` (fructose) → `info` reminder.
- Never recommend high-red-meat "testosterone" diets.
- Meal builder: foods marked `purine: high` in `data/foods.json` (tuna, shrimp, lean beef, bone broth) show ⚠ and a `[GOUT]` line for users with the gout flag. They are allowed, never rewarded extra, and eating them adds the matching meal tag so the 7-day check above still sees them.

## G4 — Gout/knee symptom check
- Journal knee pain 0–10, plus a quick "Joint hot/swollen?" yes/no on Today.
- Hot/swollen = yes → `stop`: lock all squat/lunge/jump/run quests for 3 days, swap to upper-body + seated mobility, show "If a joint is hot, swollen and very painful, see a doctor."
- Knee pain ≥ 4 → leg exercises regress one step; no running.
- Pain during an exercise must stay ≤ 2/10 (shown in guides).

## G5 — Meralgia (thigh nerve)
- Journal tingling 0–10. Rising 3 days in a row → `warn`: "Loosen waistband/belt, avoid long periods of deep hip flexion, break up sitting."
- Exercises tagged `meralgiaCaution` (deep hip flexion under load, hanging leg raises, V-ups) show a caution chip and are not auto-prescribed in Phase 1.

## G6 — Running gate
- Running/jogging/sprints locked until: 7-day avg ≤ 80 kg AND knee pain ≤ 1 for 14 days AND Phase ≥ 2. Before that, cardio = brisk walking, post-meal walks, stair/incline walking (from Phase 2).
- Sprints (from the source research) only from Rank B and only as uphill walk-sprints first.

## G7 — Fasting & food
- Eating window default 12:30–14:00; hard cut-off 20:00.
- No quest ever asks for > 24 h without food. No "skip meal" penalties.
- If the user logs a pre-class hunger emergency, the System suggests: 1 date or a boiled egg + water — never "push through".
- Protein target: ~1.6 g/kg of goal weight ≈ **95–110 g/day** (goal 58–60 kg); protein first in the meal.
- Calorie target from `nutrition.ts` (Mifflin-St Jeor): BMR = 10×kg + 6.25×cm − 5×age + 5; TDEE = BMR × activity (default 1.4); target = TDEE − 500, floor at 1,500 kcal. Recalculate weekly from the 7-day avg weight. At 86 kg ≈ 1,850 kcal.

## G7b — Stealth Mode (fasting XP)
- Stage XP at 12/16/18/20 h only; **no XP beyond 20 h**.
- At **24 h**: System line + banner "Break your fast now". No quest, boss, or reward may require > 24 h.
- Stage XP requires **≥ 4 cups logged during the fast** (dry fasting raises uric acid).
- Hunger SOS ends a fast without penalty and keeps earned XP.
- If G1 (fast weight loss) is active, fasting stage XP above 16 h is paused and the System suggests a full protein meal.

## G7c — Daily Quest safety
- Daily Quest volume is fixed per rank and only increases on rank-up (never auto-scales up).
- Substitutions (same target, safer move) apply automatically: knee pain ≥ 4 → legs item becomes glute bridges; thigh tingling > 2 (14-day max) → sit-ups become plank seconds; running locked (G6) → run items become brisk walk.
- Hidden Quest (200%) max once per week, from C-Rank, never on legs when knee pain ≥ 3.
- Penalty Zone never adds training volume beyond 15 min walking (or 10 min mobility).
- Penalty Marks only halve XP and seal gold. They never remove meals, never add training volume (the optional Penalty Quest is the same 15 min walk / 10 min mobility, and knee pain or a joint flag picks mobility), and never block the Daily Quest. "Extra effort" (150%) is optional and still respects the knee and thigh substitutions.

## G8 — Sleep
- Lights out after 01:00 three nights in a row → `info`: "Most recovery hormones release in deep sleep. Tonight: phone off 23:00."

## G9 — Supplements
- Supplement quests are reminders only; no dosage changes by the app.
- Creatine, zinc and other additions: show "Ask a doctor first (gout/kidney)" if the user adds them.

## Disclaimer copy
"Hunter Protocol is a personal tracking tool, not medical advice. If you have joint swelling, chest pain, dizziness, or worsening numbness, stop and see a doctor."
