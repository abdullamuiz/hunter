# Game Rules: the System (v2)

All rules live as pure functions in `src/engine/` with unit tests. Defaults below; constants in `src/engine/constants.ts` and `data/system.json`.
**Health guardrails (`HEALTH_GUARDRAILS.md`) override every rule here.**

The fantasy: the user starts as the weakest hunter. Every other hunter is locked at their awakening rank; only he levels, because he has the System. Ranks move with **real** results. The System is training wheels. At Monarch tier it "steps back".

---

## 1. Progress tracks
| Track | Earned by | Grindable? | Purpose |
|---|---|---|---|
| **XP → Level** | quests, gates, vitals, journal | Yes, via consistency | Daily dopamine |
| **Gold** | Daily Quest claim, gates, bosses, loot | Yes | Spend on real rewards in the Shop |
| **Rank E→S→National Level→Monarch** | weight (7-day avg), waist, strength, streak, skills | **No** | Honest transformation |
| **Attributes** | real logs (base) + stat points (focus) | Base no / focus yes | Character sheet |

Levels: `xpToNext(level) = 400 + 100 × level`. Each level-up: +2 stat points. XP multiplier from buffs applies to all gains (see §8).

## 2. Ranks (user: 160 cm, start 86 kg, waist 102.7 cm, VFL 13)
| Rank | Title | Requirements (ALL) |
|---|---|---|
| E | Awakened | Finish onboarding |
| D | Gate Walker | 7-day avg ≤ 81 kg · 14-day streak · Phase 1 complete |
| C | Dungeon Raider | ≤ 76 kg · waist ≤ 96 cm · push tree at "Push-up" |
| B | Raid Leader | ≤ 70 kg · waist ≤ 90 cm · 60-day streak once · squat tree at "Split squat" (**"the wall"**) |
| A | Shadow Elite | ≤ 64 kg · waist ≤ 85 cm (or scan VFL ≤ 8) · hollow hold 30 s |
| S | S-Rank Hunter | ≤ 58 kg · waist ≤ 80 cm · frog stand 15 s **or** chair L-sit 10 s · **S Daily Quest completed once** |
| N | National Level | Hold S requirements 6 months (monthly reassessment) · a second skill · 5 km continuous run |
| M | Monarch | 12 months at S or above. UI: "The System is no longer needed." Daily Quest becomes optional, streaks keep counting |

- **Multi-user generalisation:** the kg values above are Muiz's. In code, weight thresholds = start − p × (start − goal) with p = D 0.15 · C 0.33 · B 0.55 · A 0.78 · S 1.0; waist thresholds scale the same way toward goal waist (default height cm × 0.5). `recomp` users skip weight requirements. See `MULTIPLAYER.md §3`.
- A rank once earned is never removed. Regain triggers a guardrail message and a "Reassessment warning" but not demotion.
- **Reassessment** (monthly, 1st Saturday): weight, waist, photos, base-stat test → rank-up check → full-screen "RE-ASSESSMENT · RANK X" overlay.

### 2b. Placement (fit hunters can start at D or C) — `engine/placement.ts`
- Everyone starts at Rank E. If the onboarding **Hunter Assessment** and body numbers estimate D or C, a **7-day Placement Trial** starts (max 14 days). Rank is assigned only after the System observes the hunter:
  - weigh in on 4 days (7-day average used), log the waist (neck and hips optional), claim 5 Daily Quests, and redo the **20-minute circuit inside the app** from day 5. The retest results are used, not the onboarding claims. A fit body that skipped the circuit at onboarding still gets the trial.
- **Body tier** (all must hold): body fat ≤ 24% men / 31% women for D, ≤ 17% / 24% for C; waist ÷ height < 0.55 (D) / < 0.50 (C); waist ÷ hip < 0.95/0.90 (D) and < 0.90/0.85 (C) when hips are logged.
  - Body fat = scan if logged; else the US Navy tape method (waist, neck, height; **hips for women**) averaged with the BMI estimate, so fat stored on hips, thighs or arms is not missed; else BMI estimate.
- **Strength tier: the 20-minute Baseline circuit** (`engine/baseline.ts`). The hunter picks **No equipment** (home) or **Gym**, then one **Push**, one **Legs** and one **Core** move (+1 optional **Extra**). One round = each move once; repeat as many rounds as possible in 20 minutes (built-in timer, rest any time).
  - Only moves safe for the hunter's own body are offered: BMI ≥ 30 hides jumping and (home) level-3 moves; BMI ≥ 35 also hides floor work; BMI ≥ 40 hides floor and bench work. Knee → no deep knee bends; back → no spine curls; thigh nerve → no sit-ups; gout/age 60+ → no jumping; pregnancy → nothing on the back; doctor-check flags → no level-3 moves; shoulder → incline push-ups only. Held-back moves are listed with the reason.
  - Reps per round shrink for bigger bodies (BMI ≥ 30 ×0.8, ≥ 35 ×0.6) and doctor-check flags (×0.7).
  - Score = Σ reps × points per rep (gym: × load ÷ (body weight × reference), 0.4–1.6; women × 1.25 on upper-body moves). **D** = 120+ points with a level-2 push and legs move. **C** = 220+ points with floor push-ups or dumbbell bench (or a heavy machine press) and level-2+ legs and core. 10 rounds of 5 push-ups / 12 squats / 10 sit-ups ≈ C.
  - The baseline also sets starting steps (≥ 8 rounds → one step past the move, 4–7 → the move, fewer → one easier). Unobserved onboarding numbers never set a step a rank requirement checks (floor push-ups); the observed trial retest can, only when it places the hunter at C.
- Placement = the **lower** of body and strength tier, **capped at C** (B+ needs time-proven results: 60-day streak, skills, phases). No XP, gold or stat points. Skip any time to start at E. Unfinished after 14 days → stays at the current rank.

## 3. Daily Quest: "Preparation to Become Powerful"
Arrives every game day (window **00:00–23:59 local**, Indian/Maldives; unfinished quests are judged at 23:59). Cannot be declined. **Fixed per rank**; it never scales inside a rank, so it gets visibly easier as he gets stronger (habit becomes automatic). Steps up only on rank-up. Table in `data/daily_quest.json`:

| Rank | Push | Core | Legs | Engine |
|---|---|---|---|---|
| E | 30 incline push-ups | 180 s plank / dead bug | 40 sit-to-stands | 3 km walk |
| D | 50 incline push-ups | 240 s | 60 squats | 5 km walk |
| C | 50 push-ups | 300 s plank / hollow | 80 squats | 6 km brisk walk |
| B | 75 push-ups | 75 sit-ups* | 100 squats | 5 km run-walk |
| A | 100 push-ups | 100 sit-ups* | 100 squats | 8 km run |
| S | **100 push-ups** | **100 sit-ups** | **100 squats** | **10 km run** |
\* sit-ups only if thigh tingling ≤ 2 for 14 days; otherwise plank seconds substitute (G5).

**Counters** are cumulative across the day (+1/+5 reps, +10/+30 s, +0.5/+1 km). Walk km from gates/finishers and step imports also count. Guardrail swaps (knee, joint) replace an item with a safe alternative for the day; it still counts.

**Claim**: when all four reach 100%, the claim button unlocks. Rewards are only granted on **manual claim before reset** (habit moment):
1. **Status Recovery** → +1 streak shield (max 2). If full: +30 gold.
2. **+3 stat points**
3. **+60 XP, +40 gold**
4. **Random loot box** (`data/system.json → lootTable`): 70% gold 50–200 · 15% Rest Day Pass · 10% XP Potion (+100 XP) · 5% bonus shield.

**Hidden Quest** (from C-Rank): all four counters ≥ 200% the same day → rare loot (500 gold + rare cosmetic title). Max once per week. Disabled on legs if knee pain ≥ 3. The UI shows "??? Hidden quest" until unlocked; it never says what triggers it until first discovered (after discovery, show it).


### Indoor swap for the walk (`engine/indoorSwap.ts`)
- Any day before claiming, the hunter can skip the walk and swap it for indoor work with the **same energy** (MET-minutes, Compendium values): brisk walk 3.8 MET × 12 min/km ≈ 45.6 per km, run-walk ≈ 52, run ≈ 59; indoor cardio ≈ 4 MET. km already walked count.
- **Indoor cardio:** walk energy ÷ 4 MET in minutes (E: 3 km ≈ 35 min). Ideas are filtered for the body: no jumping with knee, gout or BMI 30+, no stairs with a knee flag.
- **More reps:** the hunter picks quest moves that get +50% (rounded to 5 reps / 10 s); their energy (push-ups ≈ 0.33, squats/sit-to-stands ≈ 0.21, sit-ups ≈ 0.25 MET-min per rep, holds 3.8 MET) comes off the cardio. Reps cost far less than walking, so cardio gets shorter but never disappears.
- Indoor minutes never count as km (boss/feat counters). "Back to the walk" restores the km walked before the swap. A swapped day is a full Daily Quest claim (recorded in `substitutions`).

### Gym mode (`engine/gymQuest.ts`)
- The hunter chooses **Home (bodyweight)** or **Gym routine** in onboarding (step 10, after the baseline; the home/gym card choice preselects it) and can switch any time in **Settings → Training**.
- Gym routine: 1–3 moves the hunter already does for each of **Upper body** (presses, rows, pulldowns), **Legs** and **Core**, from the gym move list. Moves are filtered by the same body/health rules as the baseline; a move a newer health flag holds back drops out of the routine, and if a slot empties the quest falls back to the home set.
- Gym set targets are **fixed per rank** (`daily_quest.json → gymRanks`, reps at a load the hunter could lift ~15 times): E 30/30/30 · D 40/40/40 · C 60/60/50 · B 80/80/60 · A 100/100/80 · S 120/120/100 (upper/legs/core). The walk is the home set's walk (a treadmill counts; the indoor swap still works).
- Guardrails: knee pain ≥ 4 or a hot joint → legs line becomes leg curls or glute bridges, same target. Thigh tingling > 2 with a hip-flexion core move → Pallof press or woodchops.
- **At home today:** a gym hunter can switch a single day to the home set (until the claim). Counts in the same unit carry over; a line whose unit changes (core reps ↔ seconds) restarts.

### Rank Check every 12 weeks (`engine/rankCheck.ts`)
- 12 weeks after the program start, and every 12 weeks after each check, the Quest tab offers the **Rank Check**: the 20-minute circuit again (home or gym, the last circuit's moves prefilled), or **Keep training** (next offer in 12 weeks). Settings shows the countdown.
- The check raises strength steps only (same mapping as the baseline; a C-tier circuit may reach rank-gated steps because 12 weeks of logged training are the observation). It gives no XP or gold and never sets rank directly: rank still comes from `evaluateRank` (body, streak, steps). The result shows points vs. the last check.

### Pregnancy & postpartum recovery (`engine/postpartum.ts`, docs/POSTPARTUM.md)
Health guardrails override the fixed rank set: the Daily Quest becomes the gentle recovery set (timed walk, breathing, pelvic floor; rep targets grow by program week after clearance), the penalty is 10 min seated mobility, Gates are sealed, no indoor swap or hidden quest, and weight/waist rank targets pause until graduation.

### Session timer and moves (`engine/questSession.ts`)
The Daily Quest can be timed as one session: Start → Rest/Resume → Finish (a claim also ends it). After rating it (Easy / Just right / Hard / Too hard) the System gives feedback on pace and breaks. Too hard → easier moves are offered; three easy sessions in a row → harder moves are offered. Moves change along fixed ladders (max ±2), targets never change, no XP is given for timing. Health swaps win; not used in recovery or gym mode.

### Form Coach (`engine/form.ts`, `components/form/`)
Every quest row, Gate mission and recovery move has a how-to: an animated original mannequin (good form), red "avoid" animations for common faults, steps, cues, breathing, and stop signs.

## 4. Streak, shields, Penalty Zone
- **Committed quest days** (`engine/commitment.ts`, Settings → QUEST DAYS, onboarding step "YOUR QUEST DAYS"): the hunter commits to 3, 5, 6 or 7 days a week (at least 3; days can be picked). Only those days need the Daily Quest. Other days are **rest days**: no miss, no penalty, the streak and marks are untouched, and the gate run keeps going. Older saves without a choice = every day.
- **Penalty Escape Shields:** 5 days → 1 a week, 6–7 days → 2, fewer → 0. Refill every Saturday 00:00. When the Penalty Zone is open the hunter may spend one instead of walking: the zone closes with **no rewards**, and the missed day becomes a rest day (streak and gate run restored; a streak shield used on that miss comes back). Separate from **streak shields** (earned by claims, max 2, used automatically on a miss).
- **Menu deviation:** 4 honest "I ate off plan" days in a row → Penalty Zone the next day (the walk; never less food). A day with a Reward meal eaten is never off plan. Logging off plan never costs XP by itself. Off for pregnancy, postpartum/breastfeeding, an eating-disorder history and diabetes. An escape shield can close it.
- **Gate unlock:** Gates stay sealed until **14 days in a row** with every committed quest day kept (rest and escaped days count) **and 1,500 total XP**. Once open they stay open. Hunters who cleared a gate or ranked above E before this rule keep them.
- A quest day **counts** if the Daily Quest was claimed **or** a Rest Day Pass was used.
- On rollover, if a quest day did not count:
  - If shields > 0 → consume 1 shield, streak frozen.
  - Else → streak resets to 0 ("Dungeon break").
  - Either way, **Penalty Zone** activates for the new day.
- Two consecutive misses always break the streak, even with shields (shield can't cover back-to-back days).
- **Penalty Zone:** Home turns red. Penalty Quest = **survive 15 min brisk walking** (timer; button enables at 00:00). Knee pain ≥ 4 or joint flag → **10 min seated mobility** instead. While active: Daily Quest claim is locked. On survival: +3 stat points + loot box + 40 XP, **no recovery** (no shield). Never food restriction, never extra-hard training, never shaming copy.
- **Whole-app theme:** while the Penalty Zone is open the whole app turns crimson (`html[data-zone="penalty"]`); while a Penalty Mark is pending it keeps a red edge (`data-zone="marked"`).
- **Penalty Marks** (`engine/marks.ts`): a Penalty Zone not survived by the 00:00 reset becomes **1 Penalty Mark** (max 3). The normal Daily Quest resumes the next day; the Penalty Zone does not chain.
  - While any mark is pending: **WEAKENED** debuff, all XP ×0.5 (after buffs). Gold earned is **sealed** (kept aside, not spendable).
  - Sealed gold is released when the **last** mark is cleared. Sealed gold older than **7 days** is lost.
  - **3 marks:** the Shop closes until one is cleared.
  - Clear one mark by any of: survive the optional **Penalty Quest** again (same 15 min walk / 10 min mobility, never locks the Daily Quest); a **redemption streak** of 3 claimed Daily Quests in a row (a miss resets it); or **extra effort**: every Daily Quest counter at 150% when claiming (once a day).
  - Marks never take rank, level, streak shields, items or stat points, and never touch food.
- **Reminders** (`lib/questAlerts.ts`, while the app is open; mirrored to a system notification when allowed): Daily Quest at 08:00, 20:00, 22:00 and 22:45 until claimed; Penalty Zone at 08:00 and 20:00; a mark reminder at 12:00. Each shows once per game day. Vitals → Reminders exports the Daily Quest warnings as a calendar file (.ics) so they fire with the app closed. Real push while closed needs Firebase Cloud Messaging (see BLOCKERS).

## 5. Gates (workouts) — `data/gates.json`
Every training session is a **gate**, ranked by threat E→S and named after Maldivian places (Artificial Beach → Villimalé → Maafushi/Thoddoo → Dhiffushi → Hanifaru → Vaadhoo "Sea of Stars"). Gates above the user's rank are **sealed**.

| Type | Rule |
|---|---|
| **Normal Gate** | Opens on training days, open 48 h. Leave anytime, progress kept. Window missed → **Dungeon Break**: gate closes, no reward, guild raid boss heals 15 HP. Streak unaffected. |
| **Red Gate** (B+) | Fuvahmulah (B), Addu (A). Seals on entry: no pause/leave, rests enforced, ×2 XP + gold, max 1/week. **Emergency exit (pain or safety) always available**, ending the run with no reward and no penalty. |
| **Instance Dungeon** | Invisible until an Instance Dungeon Key is held (≈4% of loot boxes, guaranteed from the Hidden Quest). Sinamalé Bridge Run (E), Kuda Bandos (D), Banana Reef (C). Solo bonus, 2× gold, key consumed. |
| **Double Dungeon** (C+) | 10% chance after clearing a normal gate: "The Hidden Lagoon" secret chamber with one optional bonus mission and rare loot. Never offered when knee pain ≥ 3 or a joint flag is active. |
| **Job Change Quest** | "Kandu Trial" at the end of each phase: re-test base stats; pass → next phase gates + Re-Assessment overlay; miss → repeat last 2 weeks (no penalty). |
| **Safe Zone** | "Hulhumalé Central Park": the deload gate every 8th week. |

Inside a gate: HUD header ("GATE · E-RANK" / "RED GATE · B-RANK"), `[gate name]`, mission x of n, big timer (WORK "GO" / REST countdown), set dots, rep stepper, Log set / Skip rest (disabled in Red Gates), guide (setup/cues/safety + pose frames), mission list, finisher, leave or emergency exit. All sets done → "GATE CLEARED" → XP + gold (× rank-reward buff).

## 6. Bosses — `data/bosses.json`
- **Main boss** = weight milestone; HP in kg; damage = drop of 7-day average. Weight up = "boss regenerated" (no shame copy).
- **Side boss** rotates: streak (days), waist (cm), strength (reps/seconds).
- Defeat → overlay "BOSS DEFEATED" + XP + gold. Real rewards are bought with gold in the Shop (no direct loot pick anymore).

## 7. Vitals XP
### Hydration
| Action | XP |
|---|---|
| Each 250 ml cup up to daily target | +5 |
| 500 ml on waking (tick) | +10 |
| Lemon water (tick) | +5 |
| Target hit (12 cups training day / 10 rest day) | +30 |
| Target hit **before 17:00** | **HYDRATED** buff: +10% XP for the rest of the game day |
Cups above target earn 0 XP. Hard cap logging at target + 8 with a gentle "that's plenty" message.

### Stealth Mode (fasting)
- Fast starts on **"Last bite"**, or auto at the 20:00 cut-off if no meal logged after it. Ends on **"Break fast"** or **"Hunger SOS"**.
- Stage XP, awarded once per fast:

| Hours | Stage | XP |
|---|---|---|
| 12 | Stealth I | +20 |
| 16 | Stealth II | +40 |
| 18 | Stealth III | +60 |
| 20 | Stealth Max | +80 |
| Break inside eating window (12:30–14:00) after ≥ 12 h | | +20 |
- **XP stops at 20 h.** At 24 h → System message "Break your fast now"; no XP or quest ever rewards > 24 h.
- **Stage XP only unlocks once ≥ 4 cups were logged during the fast** (gout: dry fasting raises uric acid). Pending stages pay out the moment the 4th cup is logged.
- **Hunger SOS** (1 date or 1 boiled egg + water) ends the fast with no penalty; earned XP is kept.
- Eating after 20:00 → timer resets, Stealth XP for that night lost.
- A fast ≥ 16 h with water condition met counts as a "clean fast" (feeds SEN attribute + Stealth skill).

## 8. Buffs (shown on Hunter License)
| Buff | Trigger | Effect |
|---|---|---|
| HYDRATED | water target before 17:00 | +10% XP today |
| STEALTH | fast ≥ 12 h active | cosmetic, shows hours |
| ON FIRE | streak ≥ 7 | +5% gold |
| RANK REWARD | rank ≥ C | gate XP ×1.10 (C) / ×1.15 (B+) |
| PENALTY | penalty active | debuff: claim locked |
Multipliers stack multiplicatively, total cap ×1.3.

## 9. Attributes
`value = 10 + base(real) + focus(points)`
| Attr | Base from real data | Focus effect of allocated points (applied next program week) |
|---|---|---|
| STR Strength | +2 per gate cleared, +5 per push/pull skill evolution | every 3 pts → +1 set on push/pull missions |
| AGI Agility | +1 per 3 km walked/run | every 3 pts → +5 min walk finisher |
| VIT Vitality | +2 per day hydration target hit, +1 per night lights-out ≤ 23:30 | every 3 pts → +1 cup daily target |
| INT Intelligence | +2 per journal saved | 3 pts → weekly report auto-generated |
| SEN Sense | +2 per clean fast, +1 per full nutrition side-quest day | every 3 pts → one extra nutrition side quest |
Stat points come from: Daily Quest claim (+3), Penalty survival (+3), level-up (+2).

## 10. Skill Web (hex graph, 7 nodes, levels 0–5) — `data/system.json`
| Node | Levels from |
|---|---|
| Shadow Extraction | number of shadows risen (habits kept 30 days) |
| Persistence | streak ÷ 7 |
| Dash | cardio tree step / km walked ÷ 15 |
| Quicksilver | run unlocks (locked until B-Rank + G6) |
| Stealth | clean fasts ÷ 6 |
| Iron Body | gates cleared ÷ 6 + strength evolutions |
| Ruler's Authority (centre) | display skills: frog stand, L-sit, hollow hold (locked until A) |
Tapping a node opens its real-world meaning and next level requirement.

## 11. Shadow Army (habit extraction)
- Side quests are habits: zero rotis, nothing after 20:00, protein first, post-meal walk, phone off 23:00, supplement stack.
- A habit done on **30 consecutive days** → "ARISE" overlay → becomes a **shadow** (purple glow). Risen shadows still show daily but give +50% of their XP passively when ticked (autopilot reward) and level Shadow Extraction.
- Missing a habit day resets its counter to 0 unless already risen; a risen shadow that is missed 3 days in a row "fades" (back to 0) with a calm message.

## 12. Shop (gold) — `data/shop.json`
- Utility: Rest Day Pass 800 (excuse one Daily Quest: streak kept, no rewards; max 1/week), Streak Shield 600 (max 2 held).
- Cosmetic: titles, license frames, emblem colours.
- **Real rewards** (user-defined, gold price set by user). Bought items land in Inventory; real rewards are marked "claimed in real life" with date.
- **Never** sold: XP, stat points, ranks, attribute boosts.

## 13. Gold economy (rough targets)
Daily quest 40 + loot ~100 avg · gate 60–400 · boss 100–800. A disciplined month at E/D ≈ 5,000–6,500 gold → one big real reward per month.

## 13b. Guild play (see `MULTIPLAYER.md §4`)
- Weekly leaderboards: XP, streak, gates, Daily Quests claimed. Never body metrics.
- Guild Raid: HP 300 × members; damage Daily Quest 10 · gate 15 · clean fast 5 · hydration target 5 · penalty survived 5. Defeat → +300 gold to members with ≥ 30 damage.
- Rival Duel (7 days, one effort metric): winner +500 gold, both +100 XP on completion, ties = both win.
- Guild activity never bypasses guardrails (e.g. no duel on fasting hours or weight).

## 13c. Meal plan (Vitals tab) — `data/foods.json`
- Build dishes from five groups: **protein** (≥ 1), **volume** foods (≥ 1), exactly **one measured fat serving**, an optional **measured carb** (≤ 1: 150 g cooked rice, 1 roti or 1 roshi) and free extras. A **flexible (treat)** dish has no food rules.
- Starter plates (one tap): tandoori chicken plate, tandoori chicken without rice, dal + veggies bowl, chicken/potato/broccoli, fish curry + roshi, egg-white veg omelette.
- Plan a dish for today: **+10 XP** (reversed if removed). Eat a planned meal: **+25 XP**. Flexible meals: 0 XP, kind note instead.
- Up to **3 planned meals a day** (no snacking between meals).
- **19 of 21:** **2 flexible meals a week** (Sat–Fri) are always part of the plan (family dinner, takeaway, dessert). They never get taken away, not even by the Penalty Zone.
- **Reward Meal:** a week with **≥ 5 on-plan days** earns 1 Reward Meal token (bank max 2), checked once when the next week starts. Once both flexible meals are used, planning another treat dish spends a token (refunded if removed). Eating it as planned: **+40 XP**.
- **On plan +30 XP**: honest self-check, once per day, after every planned meal is eaten: "nothing else was eaten outside the plan". Also counts one nutrition day. Undoing an eaten meal takes it back.
- Never rewards skipping meals or eating less; there is no XP for an empty plan. Year view from the desi framework: ~300 good days, ~65 for weddings, festivals and holidays.

## 14. XP balance (strong training day, E-Rank)
Daily Quest ~60 + side quests ~85 + hydration ~110 + stealth ~100 + gate 100 + journal 25 ≈ **480 XP** (≈ one level/day early, slowing later). Fasting + water ≈ 40% of the day; gate + quest remain the biggest single wins.
