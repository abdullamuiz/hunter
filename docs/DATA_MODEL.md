# Data Model (v2)

Dexie (IndexedDB) database `hunter-protocol`. Game-day keys `YYYY-MM-DD` with boundary **00:00** Indian/Maldives. Settings `questDays?`; GameState `escapes?`, `lastMiss?`, `cleanRun?`, `gatesUnlocked?`, `menuRun?`; DayLog `offPlan?`; PenaltyState `reason?`, `escaped?`.

```ts
type Rank = 'E'|'D'|'C'|'B'|'A'|'S'|'N'|'M';
type AttrId = 'STR'|'AGI'|'VIT'|'INT'|'SEN';
type Equipment = 'pullup_bar'|'park_bar'|'table'|'chair'|'backpack'|'band';

interface Profile {
  id: 'me'; hunterName: string; age: number; sex: 'male'|'female';
  heightCm: number; startWeightKg: number; goalWeightKg: number; startWaistCm: number; startNeckCm?: number; startHipCm?: number;
  activityFactor: number; frame: 'V'|'H'|'A'; equipment: Equipment[]; goalType: 'lose'|'recomp';
  healthFlags: { gout; knee; nerve; other: string;   // private; booleans unless noted
    heart?; chestPain?; dizziness?; bloodPressure?; medication?; back?; shoulder?; diabetes?; eatingHistory?; pregnancy?; asthma? };
  why: string; badEnding: string; onboardingDone: boolean; createdAt: string;
  username?: string;          // public @handle
  avatarPhoto?: string;       // 256px JPEG data URL, device only (stripped from cloud sync)
  training?: { mode: 'home'|'gym'; routine?: { push: string[]; legs: string[]; core: string[] } }; // gym move ids (engine/gymQuest.ts); missing = home
  questLevel?: { push?: number; legs?: number; core?: number }; // easier(-)/harder(+) Daily Quest moves, ±2
  survey?: SurveyAnswers;     // intake survey (engine/survey.ts), private; lifeStage 'none'|'pregnant'|'postpartum'
  postpartum?: Postpartum;    // recovery program state (engine/postpartum.ts, docs/POSTPARTUM.md), private
}

interface Settings {
  id: 'settings'; trainingDays: number[]; trainingTime: string;
  eatWindow: { start: string; end: string }; cutoff: string; phoneOff: string;
  hydroTargetTraining: number; hydroTargetRest: number;
  hydroReminderEveryMin: number; hydroReminderWindow: { start: string; end: string };
}

interface GameState {
  id: 'game';
  level: number; xp: number; totalXp: number; gold: number;
  rank: Rank; rankHistory: { rank: Rank; date: string }[];
  statPoints: number; focus: Record<AttrId, number>;
  streak: number; bestStreak: number; shields: number;           // max 2
  lastRestPassWeek?: string;
  bossIndex: number; sideBossId: string; defeatedBosses: { id: string; date: string }[];
  hiddenQuestDiscovered: boolean; lastHiddenQuestWeek?: string;
  programStartDate: string;
  counters: { gates: number; km: number; hydroDays: number; journals: number; cleanFasts: number; lightsOutNights: number; nutritionDays: number };
  prs: Record<string, { reps?: number; seconds?: number; date: string }>;
  // Baseline = { mode: 'home'|'gym'; picks: { id; reps; loadKg? }[]; rounds; extraReps; date? } (engine/baseline.ts); kv.baseline keeps the onboarding one
  placement?: { status: 'trial'|'done'|'skipped'; startDay: string; estimate: Rank; retest?: Baseline; retestDay?: string; result?: Rank; endDay?: string };
  rankCheck?: { nextDay: string; history: { date; mode; points; rounds; tier }[]; last?: Baseline }; // missing = due programStartDate + 84 days
  marks?: { count: number; redemption: number; sealed: { gold: number; day: string }[]; effortDay?: string }; // Penalty Marks, max 3
}

interface DayLog {
  date: string;
  dailyQuest: { push: number; core: number; legs: number; walk: number; claimed: boolean; excused: boolean; substitutions: string[];
    session?: { startedAt; state: 'work'|'rest'|'done'; since; workMs; restMs; rests; endedAt?; feel? };  // quest timer
    walkSwap?: { mode: 'cardio'|'reps'; minutes: number; extra: { push?; core?; legs? }; walkedKm: number };   // walk counts minutes while swapped
    where?: 'home'|'gym' }; // gym hunters' per-day choice; missing = profile.training.mode
  penalty: { active: boolean; startedAt?: number; done: boolean; mode: 'walk'|'mobility' };
  markQuest?: { active: boolean; startedAt?: number; done: boolean; mode: 'walk'|'mobility' }; // optional, clears one mark
  cups: number; trainingDay: boolean;
  ticks: Record<string, boolean>;          // quests.json ids + shadow habit ids
  hydratedBuff: boolean;
  jointHotSwollen: boolean;
  mealTags: string[];
  meals?: PlannedMeal[];                   // today's meal plan (max 3)
  onPlan?: boolean;                        // "I ate only what I planned" claimed
  xpAwarded: Record<string, number>;       // idempotency per source key
}

// Dish book lives in KV state (kv.dishes). Foods come from data/foods.json.
// kv.questSessions: last 14 rated quest sessions { date, workMs, restMs, rests, done, feel, verdict } (engine/questSession.ts).
interface Dish { id: string; name: string; foods: string[]; treat?: boolean; createdAt: string; eatenCount: number }
interface PlannedMeal { id: string; dishId: string; name: string; foods: string[]; treat?: boolean; plannedAt: number; eatenAt?: number }

interface Fast {                            // separate table: fasts can cross day boundaries
  id?: number; startedAt: number; endedAt?: number;
  cupsDuring: number; stagesAwarded: number[];   // [12,16,18,20]
  endedBy?: 'break'|'sos'|'late_food'; inWindowBonus: boolean; clean: boolean;
}

interface Habit { id: string; streakDays: number; risen: boolean; risenAt?: string; missedInRow: number }

interface BodyEntry { id?: number; date: string; weightKg?: number; waistCm?: number; scan?: { bodyFatPct?: number; vfl?: number; smmKg?: number } }

interface JournalEntry { date: string; energy: number; mood: number; kneePain: number; thighTingling: number; win: string; tomorrow: string; lightsOut?: string; claudeReply?: string }

interface SessionLog {               // a gate run
  id?: number; date: string; gateId: string; startedAt: number; finishedAt?: number;
  missions: { exerciseId: string; sets: { reps?: number; seconds?: number }[] }[];
  rewarded: boolean;
}

interface SkillProgress { treeId: string; track?: 'bar'|'no_bar'; currentStepId: string; mastered: string[]; unlockHits: number }

interface InventoryItem { id?: number; itemId: string; name: string; boughtAt: string; usedAt?: string; realLifeClaimedAt?: string }
interface CustomReward { id: string; name: string; price: number }
```

```ts
db.version(1).stores({
  profile: 'id', settings: 'id', game: 'id',
  days: 'date', fasts: '++id, startedAt', habits: 'id',
  body: '++id, date', journal: 'date', sessions: '++id, date, gateId',
  skills: 'treeId', inventory: '++id, itemId', rewards: 'id',
  photos: '++id, date, pose'
});
```

**Rollover job** (`engine/rollover.ts`, run on app open + every minute): finalise previous day (streak/shield/penalty, habit counters, hydration day counter), create new DayLog, apply guardrail-driven dynamic quests.

**Backup**: export/import JSON of all tables (photos optional, base64), `schemaVersion: 2`, in-page confirm before overwrite.
