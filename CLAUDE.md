# CLAUDE.md: Hunter Protocol

Project memory for Claude Code. Read on every session.

## What this is
A single-user, offline-first PWA that turns a fat-loss + calisthenics plan into a Solo-Leveling-style "System". The user, **Muiz**, is the protagonist: title **"Shadow Hunter · Rank E"**, starting as the weakest hunter and rising E → D → C → B → A → S → National Level → Monarch through **real** results.

User: 35, male, 160 cm (5'3"), Malé, Maldives. Start: 86 kg, ~35.5% body fat, visceral fat level 13, waist 102.7 cm. Goal: ~58 kg, flat stomach, calisthenics-lean. Gout history (right knee), meralgia paresthetica (right thigh), OMAD-style eating.

## Read before coding
`docs/BUILD_STEPS.md` (the step plan, S0–S12) → `docs/PRODUCT_SPEC.md` → `docs/GAME_RULES.md` → `docs/HEALTH_GUARDRAILS.md` → `docs/DESIGN_SYSTEM.md` → `docs/DATA_MODEL.md` → `docs/AI_NIGHTLY_CHECK.md` → `docs/ROADMAP.md` → `data/*.json` → `prototype/index.html` (working visual mock — match its look and flows).

## Non-negotiables
1. **Health guardrails override game rules.** Never reward what a guardrail flags.
2. **Ranks come from real outcomes** (7-day avg weight, waist, strength steps, streak, skills). XP/gold can't buy rank. The Shop never sells XP, stat points or stats.
3. **Daily Quest is fixed per rank** (`daily_quest.json`), the quest day runs 00:00–23:59 and only the hunter's committed quest days count (3/5/6/7 a week); missing one → Penalty Zone (15 min walk, never food restriction), escapable with a weekly Penalty Escape Shield (5 days → 1, 6–7 → 2). Gates open after 14 kept days in a row + 1,500 XP.
4. **Local-first + Firebase.** Dexie (IndexedDB) is the device source of truth and the app works fully offline and signed-out (guest mode). Signing in (Google) syncs to Firestore and unlocks **Guilds** with friends (`docs/MULTIPLAYER.md`). No analytics.
5. **Privacy: effort is public, the body stays private.** Weight, waist, scans, photos, health flags, journal, meal and fasting details live only under `users/{uid}/private` (owner-only rules). Friends see only the public hunter card. Never add a leaderboard on body metrics.
6. **Every user is their own protagonist.** Guardrails read each user's own health flags; rank weight thresholds are % of each user's journey (see MULTIPLAYER.md §3). The app ships with no one's data: `profile.seed.json` is a blank profile (numbers 0, no flags); every hunter enters their own in onboarding and each account keeps its own data.
7. **No secrets in the client.** Firebase web config in `.env.local` is fine; an Anthropic API key is never shipped. AI nightly check is copy/paste in v1.
8. **Original art only.** No Solo Leveling logos, character names, character art or screenshots in the UI. Use the crescent-and-wave emblem, CSS and Material Symbols icons. Gate/boss/raid names are our own (Maldives-themed).
9. **Kind tone.** The System is firm, never shaming, also in guild feeds (auto System posts only in v1).
10. **Not medical advice** disclaimer in onboarding + Settings.
11. **Third-party workout content:** DAREBEE must not be copied into the app (link out only). Exercise pose frames come from `@bryllim/workout-guide` (CC BY-SA 4.0): copy only the frames we use into `public/exercises/`, keep a Credits screen with attribution, never bundle the whole 34 MB package.

## Stack (approved; anything else only if truly required, logged in DECISIONS.md)
Vite + React 18 + TypeScript (strict) · Tailwind 3 (theme from CSS variables) · Zustand · Dexie · vite-plugin-pwa · date-fns · framer-motion (respect reduced motion) · **Material Symbols** icons (`@material-symbols/svg-400`, dev-time source only; see Design sources) · recharts · **@fontsource/play**, @fontsource-variable/manrope, @fontsource/share-tech-mono · **firebase** (modular: auth + firestore only) · **@bryllim/workout-guide** (dev-time asset source only) · Vitest + Testing Library + fake-indexeddb + @firebase/rules-unit-testing (emulator) + Playwright (smoke) · ESLint + Prettier · tsx (scripts) · GitHub repo + **Firebase Hosting** deployed by GitHub Actions on push to `main`.

## Design sources (owner's standing choices: use these in every build)
- **Fonts: Google Fonts** (https://github.com/google/fonts, SIL OFL). Self-host through the matching `@fontsource/*` package, never a Google Fonts `<link>` (the app must work offline and make no third-party requests).
  - **Play** (https://fonts.google.com/specimen/Play, 400 + 700) for the display role: big headings, HUD titles, rank letters, level numbers, and item names in lists (quests, gates, shop, counters). Token `--f-d`.
  - Manrope stays for body text and buttons (`--f-b`); Share Tech Mono stays for System messages and numbers (`--f-m`).
- **Icons: Material Symbols** from https://github.com/google/material-design-icons (Apache 2.0), outlined, weight 400. `npm run icons` copies only the icons we use into `src/components/icons/paths.ts`; import them from `@/components/icons`. Add a new icon to the map in `scripts/make-material-icons.ts`, then re-run. Never bundle the whole set and never use the icon web font.
- **Emoji:** none in the UI yet. The Noto 3D emoji from Google's design article (https://design.google/library/noto-3d-emoji-design) are not used until an official asset download with a clear licence is confirmed. If emoji are ever needed, use Noto Emoji (github.com/googlefonts/noto-emoji) and copy only the images we use.
- Keep the Credits screen up to date with every font and icon source.

## Folder conventions
```
src/
  engine/   xp.ts ranks.ts dailyQuest.ts penalty.ts streak.ts fasting.ts hydration.ts buffs.ts
            attributes.ts skillWeb.ts shadows.ts loot.ts shop.ts bosses.ts gates.ts program.ts
            guardrails.ts nutrition.ts rollover.ts report.ts time.ts  (+ *.test.ts each)
  data/     JSON copied from /data (typed)
  db/       Dexie schema + repositories
  cloud/    firebase.ts (init from env) auth.ts sync.ts publicCard.ts guilds.ts raids.ts feed.ts duels.ts
  store/    Zustand stores (thin: call engine + db)
  screens/  Onboarding, Quest, Gates, GateSession, Vitals, Guild, Hunter, Shop, Journal, Settings, Credits
  components/ SystemWindow, Tab, PortalRing, Counter, ClaimButton, PenaltyWindow, StealthCard,
            BossCard, GateCard, Timer, SetDots, LicenseCard, AttributeBar, SkillWeb, ShadowRow,
            RankPath, ShopItem, Overlay, Toast, BottomNav, Header, Sheet
  styles/   tokens.css, globals.css
  lib/      ics.ts clipboard.ts backup.ts wakeLock.ts haptics.ts
```

## Time & schedule
- Timezone `Indian/Maldives` (UTC+5). Game day resets **00:00** (quest window 00:00–23:59; owner decision 2026-12-03, was 04:00). The kitchen day still runs to 04:00 for an overnight fast. Week starts Saturday.
- Work 13:00–21:00 (classes 16:00–20:00, Sun–Thu). Mornings free. Training default Sat/Mon/Wed 09:30.
- Eating window 12:30–14:00, hard cut-off 20:00 (Stealth auto-starts then). Phone off 23:00.
- Equipment default: chair + table, **no pull-up bar** (pull tree uses `no_bar` track until changed).

## Coding style
Functional React + hooks · engine = pure typed functions with tests · components < 200 lines · tap targets ≥ 44px · labels on inputs · colour never the only signal · commit per step (`S<n>: …`).

## Unattended build rules
The owner runs this build hands-off (see `CLAUDE_CODE_PROMPT.md`). Never wait for input: decide, log in `DECISIONS.md`, continue. Log anything only the owner can do in `BLOCKERS.md`. Keep `BUILD_LOG.md` current so a new session can resume. Push only to feature branches and open draft PRs for the owner to review: never push to `main`, never force-push, never merge or approve PRs. No `firebase deploy/login`, no `sudo`, no writes outside the project folder.
