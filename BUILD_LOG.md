# Build Log

Claude Code updates this file as it works. A new session resumes from the first unticked step.
Each step's commit hash is recorded in the following step's commit (a commit can't contain its own hash).

| Step | Status | Tests | Commit | Notes |
|---|---|---|---|---|
| S0 Repo & scaffold | ☑ | 11 | 74f11af | Vite 8 + React 18 + TS 5.9 strict, Tailwind 3 on CSS vars, fonts, typed data + sanity test |
| S1 Engine core | ☑ | 65 | e8435c6 | time (04:00 / Sat week), xp, dailyQuest, loot (seeded), buffs, streak, penalty, shadows, rollover |
| S2 Engine: vitals, ranks, progression | ☑ | 134 | (next) | hydration, fasting, ranks (journey %), bosses, program, gates, attributes, skillWeb, shop, guardrails G1–G9, nutrition, report |
| S3 Persistence & stores | ☐ | | | |
| S4 App shell & components | ☑ | 147 | d5cc1ec | Header, BottomNav (cream pill), SystemWindow/HudHeader/Tab (blue+red), PortalRing, QuestRow, Stepper, Button, Sheet, Segmented, Toggle, ProgressBar/HpBar, Overlay host (7 kinds + evolve), toasts, path router, 60 s clock + visibility rollover; /dev/components checked at 375 px |
| S5 Onboarding + Quest tab | ☑ | 151 | (next) | 10-screen Awakening (alert, registration w/ disabled Google until cloud, profile, private health flags, why/bad ending, frame, equipment, base-stat test, photos→IndexedDB, how-it-works + disclaimer); Quest tab: System lines + joint toggle, Penalty window, Daily Quest HUD + claim states + hidden quest, Stealth card, Boss + weight log, side quests→shadows, Journal sheet + copy report (clipboard fallback) |
| S6 Vitals tab | ☐ | | | |
| S7 Gates & session | ☐ | | | |
| S8 Hunter tab & Shop | ☐ | | | |
| S9 Exercise media | ☐ | | | |
| S10 Firebase layer (flagged) | ☐ | | | |
| S11 Guilds | ☐ | | | |
| S12 PWA, polish, verification | ☐ | | | |

Quality gate per step: `npm run typecheck` · `npm run lint` · `npm test` · `npm run build`.
