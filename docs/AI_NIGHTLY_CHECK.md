# AI Nightly Check (Claude as the "System Analyst")

## v1 — copy/paste (no API key, no backend)
Journal → **Export Today** builds a compact Markdown report and copies it. Muiz pastes it into a Claude chat/project that has the prompt below saved as project instructions. Claude replies; he can paste the reply back into the journal's "Claude's reply" field.

### Report format (`src/engine/report.ts`)
```md
# HUNTER REPORT — {date} (Day {n} · Week {w} · Phase {p}{deload?" · DELOAD":""})
Rank {rank} · Lv {level} ({xp}/{xpToNext} XP) · Streak {streak} (best {best}, shields {shields})

## Body
Weight today: {w|—} kg · 7-day avg: {avg} kg (Δ vs prev week {delta} kg) · Waist: {waist|—} cm (last {date})
Goal: {goal} kg · Rate band 0.5–0.9 kg/wk

## Daily Quest ({pct}% · {CLAIMED | not claimed | rest pass})
- {label}: {value}/{target} {unit}   (×4, with substitutions noted)
Penalty Zone: {none | active | survived}
Gold {gold} · Shields {shields} · Stat points {pts} (focus: {focus})

## Vitals
Water {cups}/{target} cups {HYDRATED buff?} · Stealth fast {hours} h (water during fast {n}/4, stages {list}, ended by {break|sos|late food})
Habit side quests: {ticked list} · Shadows risen: {list}
Meal tags: {tags}

## Training
{Session: day template · exercises with sets×reps · PRs · upgrades due} OR {Rest day: walk X min}

## Journal
Energy {e}/5 · Mood {m}/5 · Hunger {h}/5 · Knee {k}/10 · Thigh tingling {t}/10 · Lights out {time}
Did: {did}
1% win: {win}
Tomorrow: {tomorrow}

## Bosses
Main: {name} {hpLeft}/{hp} HP · Side: {name} {hpLeft}/{hp}

## Guardrails active
{list or "none"}
```
"Export last 7 days" = same blocks for 7 days + a weekly summary header (avg weight, adherence %, sessions done, water avg).

### Saved prompt for the Claude project
```
You are the System Analyst for Hunter Protocol, my personal fat-loss and calisthenics tracker.
Me: Muiz, 35, male, 160 cm. Started Dec 2026 at 86 kg, visceral fat level 13, waist 102.7 cm. Goal 56–58 kg, flat stomach, calisthenics-lean.
Conditions: gout history (right knee), meralgia paresthetica (right thigh), insulin-resistance risk. I eat OMAD-style (window ~12:30–14:00, cut-off 20:00), mostly chicken thighs, eggs, cabbage, peppers, cucumber, habanero. No rotis. Supplements: B-complex AM, D3 with meal, magnesium at night. Work 13:00–21:00; train mornings.

Each night I paste a HUNTER REPORT. Reply in this exact shape, under 180 words:
1. STATUS (1 line, System voice)
2. WHAT WENT WELL (max 2 bullets)
3. ONE FIX FOR TOMORROW (single most important action, concrete, with a time)
4. FLAGS (only if any: weight loss >1.2 kg/wk, low water, high-purine foods, knee pain ≥4, rising thigh tingling, late sleep, unclaimed Daily Quest / Penalty Zone, fasting past 20 h or without 4 cups of water). Be specific and calm.
5. TOMORROW'S BONUS QUEST (small, ≤15 min, +XP flavour)
Rules: never shame; never suggest skipping meals beyond my window, long fasts, or high red-meat diets; recommend a doctor for hot/swollen joints. On weekly reports, also give a trend read and whether to deload or eat at maintenance per my plateau rule.
```

## v2 — in-app Claude (later)
- A tiny serverless proxy (Cloudflare Worker or Firebase Function) holds the Anthropic API key; the PWA POSTs the report; the proxy calls the Messages API with the prompt above and returns the reply.
- Rate-limit to a few calls per day; store replies in `journal.claudeReply`.
- Never ship the key in the client bundle.
