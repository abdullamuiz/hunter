# Hunter Protocol: Build Report

All 13 steps (S0–S12) are done. Every step passed its tests and a production build before it was committed. The app works fully offline on your phone as a guest. Sign-in and Guilds are built too, but stay switched off until you add your Firebase settings.

**Where it was built:** in a Claude Code cloud session, not on your Mac. The package files came from your shared Google Drive folder. The code is on GitHub at **`abdullamuiz/hunter`** as 13 draft pull requests, one per step (S0 → S12). Review and merge them in order.

---

## What was built, screen by screen

**Awakening (first launch).** Ten short System screens:
- the alert
- hunter name, with guest or Google sign-in
- your numbers (prefilled with yours)
- private health flags: gout, knee, nerve
- your Why and the Bad Ending
- frame check
- equipment (default: chair + table, no bar)
- base-stat test, which sets your starting step on each skill tree
- optional photos, which stay on the phone and are never uploaded
- how it works, plus the not-medical-advice disclaimer, then **Arise**

**Quest tab (home)**
- System messages, with the "Joint hot/swollen?" switch.
- The red Penalty Zone window with its 15-minute timer (10 minutes of seated mobility if your knee is bad).
- The Daily Quest HUD:
  - portal ring with the countdown to 04:00
  - four counters with +small/+big buttons
  - automatic safe swaps (knee → glute bridges, thigh → plank, running locked → brisk walk)
  - claim button in every state
  - loot box and the hidden-quest line
- Stealth Mode: fasting ring, water-during-fast counter, 12/16/18/20 h stage XP that only pays once 4 cups are logged, a 24 h "break your fast" warning, Last bite / Break fast / Hunger SOS.
- Weight boss with weight logging.
- Side quests: six habits that rise as shadows after 30 days, plus recovery, weekly and guardrail quests.
- Nightly Report → Journal (energy, mood, knee, thigh, lights-out, meal tags, 1% win, tomorrow) → **Copy report**, in the exact format your "System Analyst" Claude project expects. Last-7-days export too.

**Gates tab**
- Gate list E→S across the atolls, with sealed, cleared and closed states. Red Gates, Instance Dungeons (only when you hold a key), Safe Zone in deload weeks, Kandu Trial (job change), Hidden Lagoon (double dungeon).
- Gate session:
  - warm-up checklist
  - big timer (GO / gold rest countdown, vibration and beep when rest ends)
  - set dots, rep stepper, mission list
  - guide sheet with setup, cues, mistakes, safety and animated pose pictures
  - skill-tree view with an evolve prompt
  - finisher walk, which counts toward the Daily Quest km
  - cool-down
  - Leave (progress kept → Resume)
  - Red Gates: no leave or skip, but the **emergency exit is always there**
  - the screen stays awake while you're in a gate

**Vitals tab**
- Cup grid and target (12 on training days, 10 on rest days), status line, training/rest switch, morning 500 ml and lemon-water ticks, XP rules.
- Reminders:
  - an in-app water check every 90 min (09:00–20:00) when you're behind
  - optional notifications
  - **"Add reminders to my phone calendar"**, which downloads a `.ics` file of daily reminders
- Last 14 fasts.

**Hunter tab**
- Hunter License with gold, streak, shields and active buffs (HYDRATED, STEALTH, ON FIRE, RANK REWARD, PENALTY).
- The five attributes, with stat-point buttons and what each focus does.
- Skill Web (tap a node to see what it means).
- Shadow Army.
- Rank Path, with live ✓/○ progress for your next rank.
- Body log with charts (weight with 7-day average, waist), calorie and protein targets, PR board, active guardrails, and a blood-work checklist.
- Settings: schedule, eating window, cut-off, equipment and pull track, water targets, supplements, backup export/import, re-run onboarding, reset.
- Privacy, with a live preview of what friends can see.
- Credits.

**Shop** (from the gold chip or the License)
- Rest Day Pass (max 1 a week) and Streak Shield (max 2).
- Titles, frame and emblem cosmetics.
- Your real rewards: seeded, plus add-your-own.
- Inventory, with Use, "Claimed in real life ✓" and Equip title.
- XP, stat points and ranks are never for sale.

**Guild tab.** With no Firebase yet it shows a demo guild, labelled **DEMO**, built from the prototype's sample friends plus your real weekly numbers:
- weekly raid boss
- leaderboards (XP, streak, gates, quests; no weight boards)
- rival duel
- feed with reactions
- nudges after 20:00

Once Firebase is set up, it becomes the real thing: Google sign-in, create a guild or join with a code or a `/join/CODE` link, raids, leaderboards, duels, feed, nudges, and leave or remove.

**Installable app.** It can be added to your home screen with the crescent-and-wave icon, works offline (screens, fonts and exercise pictures are all cached), and shows an "Update now" card when a new version is ready.

## Tests and scores

| Check | Result |
|---|---|
| Unit + component tests (`npm test`) | **199 passing** (game engine, store + database, every screen's key flows) |
| Firestore security rules in the Firebase emulator (`npm run test:rules`) | **13 passing**: your private data is owner-only, guild-mates see only the public card, strangers see nothing, no body metrics on cards, people can only add or remove themselves from a guild |
| End-to-end smoke test on a 390×844 phone (`npm run test:e2e`) | **passing**: onboarding → reps → claim → gate → water → Hunter → Shop → Guild demo. Screenshots are in `docs/screens/` |
| Lighthouse (mobile, production build, first screen) | **Performance 95 · Accessibility 100 · Best practices 100 · PWA 100** |
| Typecheck, lint, production build | clean |

Checked against your numbers: rank weights come out at **81.8 / 76.8 / 70.6 / 64.2 / 58 kg**, and your calorie target at 86 kg is about **1,850 kcal**.

## How to run it

After the PRs are merged, on your Mac (Terminal):

```bash
cd ~/Documents && git clone https://github.com/abdullamuiz/hunter.git && cd hunter
```

```bash
npm install
```

Open it on your phone over the same Wi-Fi:

```bash
npm run dev -- --host
```

Then open the `Network:` address it prints (for example `http://192.168.x.x:5173`) in your phone's browser.

Run the real production build (this is the version that installs and works offline):

```bash
npm run build && npm run preview -- --host
```

Other useful commands: `npm run check` runs typecheck, lint, tests and build together. `npm run test:rules` runs the Firestore rules tests and needs Java (`brew install openjdk`). `npm run test:e2e` runs the phone smoke test and needs `npx playwright install chromium` once.

> To install it on your iPhone as a real app, it has to be served over HTTPS, so do it after the Firebase Hosting deploy below. Over local Wi-Fi it works fine in Safari, but it won't cache for offline use.

## What Muiz needs to do next

1. **Review and merge the 13 PRs in order (S0 first).** For each one: **Ready for review**, then **Merge**, then delete the branch. Turning on *Automatically delete head branches* in the repo settings does this for you, and the next PR then switches its target to `main` by itself.
2. **Create the Firebase project** (only when you want sign-in and Guilds with friends), following `docs/MULTIPLAYER.md §8`:
   - Add project "hunter-protocol" (Analytics off).
   - Authentication → Google on.
   - Firestore → production mode, region `asia-south1`.
   - Project settings → add a Web app.
   - Copy `.env.example` to `.env.local` and paste the six `VITE_FIREBASE_…` values.
   - Restrict the API key to your website's domain in Google Cloud console.
3. **Log in to Firebase and deploy:**
   ```bash
   npx firebase login
   ```
   ```bash
   npx firebase use --add
   ```
   ```bash
   npm run build && npx firebase deploy --only firestore:rules,hosting
   ```
4. **Automatic deploys (optional).** Add the GitHub secrets listed in `BLOCKERS.md` (`FIREBASE_SERVICE_ACCOUNT_HUNTER_PROTOCOL` and the six `VITE_FIREBASE_*` values). The workflow in `.github/workflows/firebase-hosting.yml` then deploys on every push to `main`.
5. **Java** is only needed if you want to re-run the rules tests on your Mac. They already passed during the build.

## Decisions worth a quick look

All 40 are in `DECISIONS.md`. These are the ones that change how the game feels:

- **Waist thresholds use the journey formula:** C 95.2 · B 90.2 · A 85 · S 80 cm (the table said 96/90/85/80).
- **Base-stat test:** one benchmark exercise per tree. You start at that step, one easier if you scored under half its target, or one harder if you hit it. It never jumps further, because Phase 1 is about form.
- **Kandu Trial (job change):** passes when 3 of 5 re-tests improve. If not, you repeat 2 weeks, with no penalty.
- **Risen shadows** pay +50% XP when ticked.
- **Boss gold** is 100 → 800 for the weight bosses, and half the XP for side bosses.
- **Running unlocks** at about 80 kg (the guardrail G6 rule, scaled for friends), and only with knee pain ≤ 1 for 14 days and Phase 2+.
- **A walking finisher** counts as about 0.1 km per minute toward the Daily Quest walk.
- **Monarch:** a missed day never opens the Penalty Zone, but shields and the streak still apply.
- **A hot or swollen joint** also swaps the Daily Quest legs item to glute bridges for the 3-day lock.
- **Guild raid damage** is each member's weekly total calculated from their own logs, so retries never double-count.

*Hunter Protocol is a personal tracking tool, not medical advice. If you have joint swelling, chest pain, dizziness, or worsening numbness, stop and see a doctor.*
