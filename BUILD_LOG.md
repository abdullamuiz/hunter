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
| S5 Onboarding + Quest tab | ☑ | 151 | a7709d0 | 10-screen Awakening (alert, registration w/ disabled Google until cloud, profile, private health flags, why/bad ending, frame, equipment, base-stat test, photos→IndexedDB, how-it-works + disclaimer); Quest tab: System lines + joint toggle, Penalty window, Daily Quest HUD + claim states + hidden quest, Stealth card, Boss + weight log, side quests→shadows, Journal sheet + copy report (clipboard fallback) |
| S6 Vitals tab | ☑ | 161 | 2cf6360 | Cup grid/target/status, training-rest toggle, water ticks, XP rules, fasting history (14), in-app reminder banner (90 min, 09–20, behind pace), Notification opt-in, RFC 5545 .ics export (CRLF, folding, escaping, VTIMEZONE, VALARM — unit tested); HYDRATED on header |
| S7 Gates & session | ☑ | 165 | 0d08542 | Gate list (normal/red/special/instance, sealed/cleared/closed, legend); session: HUD header, rest countdown (gold) + vibration + beep after first tap, wake lock, set logging, mission switching, guide + skill-tree sheets, warm-up/cool-down checklists, finisher → walk km, leave (resume) vs Red Gate emergency exit, Gate Cleared; evolve prompt; Double Dungeon chamber; Safe Zone in deload; Kandu Trial sheet. Fake-timer component tests |
| S8 Hunter tab & Shop | ☑ | 169 | a5f8a00 | License (buffs, cosmetics, title), attributes + allocation + focus effects, Skill Web SVG (tap → sheet), Shadow Army, Rank Path with live requirement progress, Body log + lazy recharts (7-day avg), calorie/protein targets, PR board, guardrail panel, blood-work checklist, Settings (schedule, window, cut-off, equipment/track, targets, supplements, backup export/import w/ in-page confirm, re-run onboarding, reset, disclaimer), Shop (items, real rewards, custom, inventory use / claimed in real life / equip title) |
| S9 Exercise media | ☑ | 174 | 3c1db08 | `npm run frames` copies only the 31 mapped slugs (93 PNG frames, 2.99 MB) + licence/attribution into public/exercises; 3-frame loop in guide sheet + gate session (reduced motion → frame 2 static), fallback icon for noFrames; Credits screen (linked from Settings) |
| S10 Firebase layer (flagged) | ☑ | 184 + 13 rules | 855c8ed | `isCloudConfigured()` gate; lazy Firebase (auth + firestore, persistent cache) in its own chunk; Google sign-in (popup desktop / redirect mobile); Dexie sync queue → Firestore (LWW, stops when offline), pull on a new device; public card mapper (effort only, opt-in journey %) + ≤1 write/30 s; Privacy screen with live card preview; firebase.json (SPA rewrite), .firebaserc, GitHub Actions deploy workflow (not run); Firestore rules tested in the emulator (Java present) |
| S11 Guilds | ☑ | 199 + 13 rules | (next) | Guild engine (raid HP 300×members, weekly damage from own logs, ≥30 dmg loot, dungeon-break heal, boss rotation, leaderboards, duels w/ ties, invite codes, nudges after 20:00, one reaction per post) + tests; Guild tab: signed-out / create-join (code + /join/:code) / live view (header + Web Share→copy, raid, boards, duels, feed, nudges, leave/remove) via Firestore; without cloud → labelled DEMO guild |
| S12 PWA, polish, verification | ☐ | | | |

Quality gate per step: `npm run typecheck` · `npm run lint` · `npm test` · `npm run build`.
