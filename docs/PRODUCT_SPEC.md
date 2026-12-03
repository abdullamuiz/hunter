# Product Spec: Hunter Protocol v1

Visual + behavioural reference: **`prototype/index.html`** (open in a browser; it is a working single-file mock with localStorage). Match its look and flows; rebuild properly per `CLAUDE.md`.

## 1. Purpose
Make daily fat-loss work (move, drink, fast safely, train, sleep) feel like levelling up from the weakest E-Rank hunter. Habit first, then intensity. Streaks over outcomes. Real results move rank.

## 2. Navigation
Bottom bar (6 tabs, pill highlight): **Quest · Gates · Meals · Hunter · Guild · Settings**. Vitals (water, water ticks, reminders, XP rules, fasting history) live inside the Hunter page, under the Hunter License and the profile; old `/vitals` links open the Hunter page. The **Shop** opens from the gold chip in the header, the button on the Hunter License and Settings → SYSTEM.
Sticky header on every screen: emblem (with rank letter badge), Hunter name, title **"Shadow Hunter · Rank E"** (rank text updates: "… · Rank National Level", "… · Rank Monarch"), XP bar + "x / y XP", "Next: {next rank title}", Level number, gold chip, streak chip.

## 3. Onboarding ("Awakening"), first launch
1. **[SYSTEM ALERT] You have been chosen.** Emblem, short lore, Continue.
2. **[HUNTER REGISTRATION]** Hunter name (default "Muiz"). Optional "Sign in with Google" (sync + Guilds) or "Continue as guest".
3. **Profile**: height, weight, waist, goal weight, goal type (lose / recomp), activity. Empty for a new install (the seed is blank); a re-run starts from the hunter's own saved numbers.
3b. **Health flags (private)**: gout history, knee issues, nerve tingling/numbness, other. Drives guardrails for this user only.
4. **Your Why** + **The Bad Ending** (free text; Why banner shows after misses; Bad Ending shown when a streak breaks).
5. **Frame check** (collarbone vs hip-bone) → V/H/A frame.
6. **Equipment** toggles (pull-up bar, park bar, table, chair, backpack, band). Default: chair + table (no bar).
7. **Base stats test** (max reps/seconds) → starting step per skill tree.
8. **Episode 1 photos** (optional, IndexedDB only).
9. **[QUEST SYSTEM ACTIVATED] How it works** (Daily Quest · Gates · Vitals · Rank up for real) → **Arise**.
Disclaimer line on the last step.

## 4. Quest tab (Home)
Order top→bottom:
1. **System window**: 1–3 dynamic lines (`[SYSTEM]`, `[ALERT]`, `[WATER]`, `[GUARD]`, `[BUFF]`, `[RANK]`).
2. **Penalty Zone window** (only when active): red theme, 15:00 timer, "Enter the Penalty Zone" → walking countdown → "I survived — return".
3. **Daily Quest window**: portal ring (% complete + countdown to the 00:00 reset), title "Preparation to Become Powerful", rank set note, reward line; 4 counters with +small/+big buttons and mini progress bars; **Claim** button (gold) with states: incomplete / claimable / claimed / locked by penalty / rest pass used; hidden-quest line.
4. **Stealth Mode window**: violet ring (hours, 20 h = full), state, next stage, start time, water-during-fast counter (x/4), 4 stage tiles (12/16/18/20 h), Last bite / Break fast / Hunger SOS.
5. **Boss window**: name, XP+gold, lore, HP bar, HP text, 7-day avg, weight input + Log.
6. **Side quests** (habits → shadows): tick rows with XP.
7. **Nightly Report** card → Journal sheet (energy/mood 1–5 segmented, knee 0–10, thigh tingling 0–10, 1% win, future-me tomorrow) → Save (+25 XP once/day) / Copy report (clipboard, fallback select-text box).
Plus: "Joint hot/swollen?" quick toggle in the System window menu (G4).

## 5. Gates tab
- System window explaining gates.
- Gate list E→S (`gates.json`): orb with rank letter, name, description, XP+gold, Enter or SEALED.
- **Session view** (replaces list while inside): rank tab, gate name, mission x of n, big timer (WORK "GO" / REST countdown in gold), set dots, mission name, rep stepper, Log set / Skip rest, guide (setup / cues / safety / link "More on this exercise" optional external), mission list (tap to switch), finisher row, "Leave gate (progress kept)". All sets done → "GATE CLEARED" → collect XP + gold.
- Skill tree view per pattern reachable from a mission ("View skill tree"): node path mastered/current/locked, evolve prompt when unlock target hit in 2 sessions.
- Deload weeks show the **Safe Zone** gate instead.
- Screen wake lock while in a gate (tolerate rejection); vibrate at rest end; sound after first tap.

## 6. Vitals (inside the Hunter page)
- Hydration: big cup count, target (12/10), bar + status, cup grid (tap to add), + / − buttons, Training/Rest day toggle, ticks for 500 ml on waking and lemon water.
- XP rules card (water, buff, fasting stages, guard rules).
- Reminders: in-app banners every 90 min 09:00–20:00 while open; Notification API if granted; **"Add reminders to my phone calendar" (.ics)**.
- Fasting history list (last 14 fasts: hours, water, clean ✓).

## 7. Hunter tab
1. **Hunter License** card: emblem ring (cyan→violet→gold), name, "LV x · SHADOW HUNTER", "RANK: E · AWAKENED", tiles Gold / Streak / Shields, Active buffs chips.
2. **Attributes**: 5 bars (STR red, AGI teal, VIT gold, INT cyan, SEN violet), value, + buttons when stat points available, focus explanation line.
3. **Skill Web**: hex SVG, 6 outer nodes + centre, glow when level > 0, lock icons, LVL x/5; tap node → sheet with meaning + next requirement.
4. **Shadow Army**: habits with x/30 bars; risen = "ARISEN" purple glow.
5. **Rank Path**: E, D, C, B, A, S, National Level, Monarch rows (done/current "YOU"/locked) with requirement text and live progress per requirement.
6. **Body**: weight & waist log + charts (7-day avg), scan entries, PR board, guardrail panel, blood-work checklist.
7. **Settings** entry (schedule, eating window, cut-off, equipment, targets, backup export/import, re-run onboarding, disclaimer).

## 7b. Guild tab (details in `MULTIPLAYER.md`)
- **Signed out**: System window "Hunters grow faster together" + "Sign in with Google" (guest mode keeps working).
- **No guild**: Create guild (name, emblem colour) or Join with code (6 chars / deep link `/join/CODE`).
- **Guild view** (top→bottom): guild header (emblem, name, members x/12, invite code with Copy/Share) · **Raid boss** window (weekly boss, HP bar, my damage, top 3, time to reset) · **Leaderboard** segmented (Weekly XP · Streak · Gates · Quests x/7), rows with rank badge, level, name, value, "YOU" highlight, "claimed today ✓" dot · **Duels** (active duel card with both scores; "Challenge" button per member) · **Hunter Feed** (auto System posts with ⚔️ 🔥 💪 reactions) · **Nudge** button on members who haven't claimed after 20:00.
- Settings → Privacy: public card preview + toggle "Share % of journey" (off by default).

## 8. Shop (opened from gold chip / License)
Gold balance; item cards (icon, name, rarity pill COMMON/UNCOMMON/RARE/LEGENDARY/UTILITY, description, price, Buy); add-your-own reward (name + gold); Inventory with Use (Rest Day Pass, Shield, XP Potion) or "Claimed in real life ✓".

## 9. Global
- Game day boundary **00:00** (quest window 00:00–23:59), timezone Indian/Maldives, week starts Saturday.
- Overlays: Level Up, Quest Complete (rewards + loot reveal), Boss Defeated, Re-Assessment (rank up), Arise (shadow risen), Penalty Cleared.
- Toasts: "+20 XP · source" rising in gold.
- Offline-first; all writes persisted immediately; reduced-motion respected.

## 10. Out of scope v1
Public/global leaderboards (guilds only), free-text posts/chat, body-metric competitions, background push, in-app Claude API (v2 via proxy), food database/barcode scanning, buying stats.
