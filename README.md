# Hunter Protocol: Claude Code build package (v2)

Personal offline-first fitness PWA. You are **Shadow Hunter · Rank E**, and the System levels you up E → S → National Level → Monarch through real results.

## How to start (hands-off build)
1. **Double-click `hunter-protocol-build.zip`** in Finder. It creates a folder called `hunter-protocol`.
2. Open Terminal **inside that `hunter-protocol` folder** (in Finder: right-click the folder → Services → New Terminal at Folder), then run `claude`.
   Starting inside the unzipped folder matters: it loads `.claude/settings.json` (pre-approved safe commands) from the first minute.
3. Paste everything below the line in `CLAUDE_CODE_PROMPT.md`, or simply type:
   `Follow CLAUDE_CODE_PROMPT.md exactly. Work unattended through all steps S0–S12.`
4. Walk away. It builds S0 → S12 (`docs/BUILD_STEPS.md`), commits each step, and writes `BUILD_REPORT.md` at the end.
5. If it stops early (laptop sleep, session limit), run `claude` again in the same folder and say: **"continue from BUILD_LOG.md"**.

**Keep it running:** plug in the laptop and stop it sleeping (on Mac: `caffeinate -dims` in a second Terminal tab, or System Settings → Battery → prevent sleep). The project's `.claude/settings.json` pre-approves routine commands (npm, git commit, node) and blocks `git push`, `firebase deploy`, `sudo`. If a permission prompt still appears, approving it once with "don't ask again" keeps things moving.

**Later (you):** create the GitHub repo and push; create the Firebase project and fill `.env.local`. `BUILD_REPORT.md` lists the exact steps.

## Files
| File | Purpose |
|---|---|
| `CLAUDE_CODE_PROMPT.md` | Kickoff prompt (unattended mode) |
| `docs/BUILD_STEPS.md` | The executable build plan S0–S12 with done-checks |
| `BUILD_LOG.md` · `DECISIONS.md` · `BLOCKERS.md` | Progress, choices made, things only you can do |
| `.claude/settings.json` | Pre-approved safe commands for an unattended run |
| `CLAUDE.md` | Project memory: rules, stack, schedule, conventions |
| `docs/PRODUCT_SPEC.md` | Screens & flows (Quest, Gates, Vitals, Hunter, Shop, onboarding, journal) |
| `docs/GAME_RULES.md` | Every rule & number: ranks incl. National Level/Monarch, Daily Quest, Penalty Zone, gates, bosses, Stealth fasting, hydration XP, buffs, attributes, Skill Web, Shadow Army, gold Shop |
| `docs/HEALTH_GUARDRAILS.md` | Gout, knee, thigh-nerve, fasting & weight-rate safety (overrides the game) |
| `docs/DESIGN_SYSTEM.md` | Navy palette, rounded corners, fonts, signature elements |
| `docs/DATA_MODEL.md` | TypeScript types + IndexedDB schema |
| `docs/MULTIPLAYER.md` | Firebase setup, privacy model, Guilds: leaderboards, raids, duels, feed |
| `firestore.rules` | Starting Firestore security rules (private data owner-only) |
| `.env.example` | Firebase config template → copy to `.env.local` |
| `docs/AI_NIGHTLY_CHECK.md` | Nightly report + prompt for your Claude "System Analyst" project |
| `docs/ROADMAP.md` | Product roadmap summary (maps to build steps) |
| `data/system.json` | Identity, ranks, level curve, loot, buffs, hydration & fasting rules, attributes, skill web, shadow habits |
| `data/daily_quest.json` | "Preparation to Become Powerful" per rank + Penalty Zone |
| `data/gates.json` | Workout gates E→S (+ Safe Zone, Instant Dungeon) |
| `data/program.json` | Training phases, day templates, deloads, techniques |
| `data/exercises.json` | Exercise guide: skill trees with setup, cues, mistakes, safety, unlock targets |
| `data/quests.json` | Vitals/training/recovery ticks, weekly and guardrail quests |
| `data/bosses.json` | Weight bosses & side bosses |
| `data/shop.json` | Gold shop items, real-reward seeds, loot-only items |
| `data/profile.seed.json` | Blank first-run profile and neutral default settings (no personal data) |
| `prototype/index.html` | Working visual mock (design reference) |

## Nightly AI check
Create a Claude project "Hunter Protocol: System Analyst", paste the prompt from `docs/AI_NIGHTLY_CHECK.md` into its instructions, and paste the app's **Copy report** output each night.

*Not medical advice. Joint swelling, chest pain, dizziness or worsening numbness → stop and see a doctor. Third-party workout sites (e.g. DAREBEE) may be linked to, not copied into the app.*
