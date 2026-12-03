# Multiplayer: Guilds with friends (Firebase)

Goal: Muiz can invite a few friends; each levels their own hunter; they compete and raid together. **Effort is public, the body stays private.**

## 1. Architecture
```
Phone (PWA)
 ├─ Dexie (IndexedDB)  ← source of truth for the device, works offline
 ├─ Sync engine        ← pushes/pulls to Firestore when online
 └─ Firebase SDK (modular, tree-shaken): Auth · Firestore (offline persistence on)
Firebase project (Spark / free plan is enough for a small group)
 ├─ Auth: Google sign-in (+ email link as backup)
 ├─ Firestore: private user data · public hunter cards · guilds
 └─ Hosting: the PWA (deploy from GitHub Actions on push to main)
GitHub repo: source of truth for code
```
- **No Cloud Functions in v1** (keeps it on the free plan). Leaderboards are computed client-side from guild members' public cards (groups ≤ 12).
- Firebase web config goes in `.env.local` (`VITE_FIREBASE_*`). It is not a secret, but restrict the API key to the hosting domain in Google Cloud console. **Anthropic API keys never go in the client.**
- Guest mode: the app works fully without sign-in (local only). Signing in enables backup/sync across devices and Guilds.

## 2. Privacy model (non-negotiable)
| Data | Where | Who can read |
|---|---|---|
| Weight, waist, scans, photos, conditions (gout, knee, nerve), journal, meal tags, fasting details, Claude replies | `users/{uid}/private/**` | **Only the owner** |
| Public hunter card: hunter name, emblem/frame, rank, level, title, streak, weekly XP, gates cleared (week), daily quest claimed today (bool), shadows risen (count), skill-web levels | `hunters/{uid}` | Members of a guild the owner is in |
| Optional, off by default: "% of journey to goal" (no kg) | `hunters/{uid}.journeyPct` | Guild members, only if `shareJourney = true` |
| Photos | Never uploaded in v1 | Device only |

Settings → Privacy shows exactly what friends can see, with a live preview of the public card.

## 3. Generalising for friends (each user is their own protagonist)
- Onboarding collects each user's own profile, goal type (`lose` | `recomp`), and **health flags** (gout history, knee issues, nerve tingling, other: free text, private). Guardrails read these flags instead of Muiz-specific constants.
- **Rank weight thresholds become % of the user's journey** (start → goal weight): D 15% · C 33% · B 55% · A 78% · S 100%. (For Muiz 86→58 kg this gives ≈ 81.8 / 76.8 / 70.6 / 64.2 / 58, matching the original table.) Waist thresholds scale the same way from start waist to a goal waist (default goal = height(cm) × 0.5).
- `recomp` users: rank requirements use strength steps + streak + waist only.
- `profile.seed.json` is a blank profile with neutral settings: no real person's data ships in the app.

## 4. Guild features
### 4.1 Guild basics
- Create guild → name + emblem colour → 6-character invite code (e.g. `REEF7Q`) shareable by WhatsApp/Telegram link `…/join/REEF7Q`. Max 12 members. Roles: **Guild Master** (creator), Members. GM can rename, regenerate code, remove members.
- A user can be in up to 2 guilds.

### 4.2 Leaderboards (weekly, reset Saturday 04:00 Maldives time; show each member's local reset label)
Tabs: **Weekly XP** · **Streak** · **Gates cleared** · **Daily Quests claimed (x/7)**. Rank badge + level next to each name. No weight boards, ever.
Fairness: XP from the same rules for everyone; gate XP already scales by rank, so a beginner's consistency can beat a stronger friend's.

### 4.3 Guild Raid (co-op weekly boss)
- Each week a raid boss spawns with HP = 300 × members.
- Damage: Daily Quest claimed = 10 · Gate cleared = 15 · Clean fast = 5 · Hydration target = 5 · Penalty survived = 5.
- Defeat before reset → every member who dealt ≥ 30 damage gets raid loot (gold 300 + raid title progress). Feed shows top 3 damage dealers.
- Raid bosses rotate weekly, drawn from Maldivian sea lore and places: **Rannamaari · Sea Demon** (the Malé legend), Monsoon Djinn (Hulhangu), Coral Colossus, Kandu Leviathan, Abyss Warden.

### 4.4 Rival Duels (1v1)
- Challenge a guild member to a 7-day duel on one metric: Daily Quests claimed, gates cleared, or water target days. Winner +500 gold, both get +100 XP for finishing. Ties = both win.

### 4.5 Hunter Feed
- **Auto System posts only** in v1 (no free-text posts → no moderation burden): "Muiz cleared Artificial Beach Gate", "Ali reached Rank D", "Shadow risen: Zero rotis", "Raid boss defeated".
- Reactions: ⚔️ Arise · 🔥 · 💪 (one per user per post).
- Optional v1.1: short text comments limited to guild members.

### 4.6 Nudges
- If a member hasn't claimed by 20:00 their time, others can send one "⚔️ The gate is closing" nudge per day (in-app badge; push in v2).

## 5. Firestore schema
```
users/{uid}                         // owner only
  profile, settings, game state (mirrors Dexie GameState)
users/{uid}/private/days/{date}     // DayLog
users/{uid}/private/body/{id}
users/{uid}/private/journal/{date}
users/{uid}/private/fasts/{id}
users/{uid}/private/sessions/{id}
hunters/{uid}                       // public card (see §2), updatedAt
  hunterName, emblem, frame, rank, level, title, streak, weekKey,
  weeklyXp, weeklyGates, weeklyQuests, claimedToday, shadowsRisen, skillWeb{}, journeyPct?, guildIds[]
guilds/{gid}
  name, emblemColor, inviteCode, ownerUid, memberUids[], createdAt
guilds/{gid}/raids/{weekKey}        // hp, damage{uid: n}, defeatedAt?
guilds/{gid}/feed/{postId}          // type, uid, payload, createdAt, reactions{uid: emoji}
guilds/{gid}/duels/{duelId}         // a, b, metric, weekKey, scores{}, status
inviteCodes/{code}                  // gid (lookup for joining)
```

## 6. Security rules (starting point — see `/firestore.rules`)
- `users/{uid}/**`: read/write only if `request.auth.uid == uid`.
- `hunters/{uid}`: write only by owner; read by owner or anyone sharing a guild (`guildIds` intersection check via `get()` on the reader's hunter doc).
- `guilds/{gid}`: read by members; create by any signed-in user; update by owner (members may only add/remove themselves via join/leave with a valid code).
- `raids`, `feed`, `duels`: members can create/update within bounded fields; damage increments validated to ≤ 15 per write.
- Basic plausibility bounds on public card writes (e.g. weeklyXp increase ≤ 5,000 per write, level ≤ 200). This is a trust-based friends app — no server anti-cheat in v1.

## 7. Sync rules
- Dexie is written first; a sync queue uploads changes when online (last-write-wins per document, `updatedAt`).
- Public card is recomputed from local state after every reward event and on rollover; written at most once per 30 s.
- Sign-in on a new device: pull `users/{uid}` + private subcollections into Dexie, then continue.
- Sign-out: keep local data unless the user chooses "Remove data from this device".

## 8. Setup steps (Muiz does 1–4 once; Claude Code does the rest)
1. console.firebase.google.com → **Add project** "hunter-protocol-levelingup" (Analytics off).
2. **Build → Authentication → Get started → Google** (enable).
3. **Build → Firestore Database → Create** (production mode, region `asia-south1` Mumbai: nearest to Maldives).
4. **Project settings → Your apps → Web app** → copy the config into `.env.local` (template in `.env.example`).
5. Claude Code: `npm i -g firebase-tools`, `firebase login`, `firebase init hosting firestore`, deploy rules, add the GitHub Action for deploys.
