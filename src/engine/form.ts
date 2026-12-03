// Form Coach: maps any exercise name (Daily Quest, Gates, gym moves, recovery moves) to a movement pattern,
// and gives a written guide: steps, cues, breathing, faults (each animated where a side view can show it) and stop signs.
import { EXERCISES } from '@/data';

export type FormPattern =
  | 'pushup' | 'pike' | 'press' | 'overhead' | 'plank' | 'sidePlank' | 'deadbug' | 'hollow' | 'squat' | 'lunge' | 'bridge'
  | 'situp' | 'walk' | 'run' | 'row' | 'hang' | 'hinge' | 'clamshell' | 'birddog' | 'breathing' | 'pallof' | 'curl';

/** Where the hands or feet rest: changes the drawing, not the pattern. */
export type FormProp = 'none' | 'wall' | 'table' | 'chair' | 'bench' | 'bar' | 'feetUp';

export interface Fault { id: string; label: string; fix: string; animated: boolean }
export interface PatternGuide { title: string; tempo: string; breathe: string; steps: string[]; cues: string[]; faults: Fault[]; stop: string[] }

const f = (id: string, label: string, fix: string, animated = true): Fault => ({ id, label, fix, animated });

/** Order matters: the first match wins (e.g. "side plank" before "plank", "pike push-up" before "push-up"). */
const RULES: [RegExp, FormPattern][] = [
  [/side plank/i, 'sidePlank'],
  [/pike/i, 'pike'],
  [/push-?ups?|press-?ups?/i, 'pushup'],
  [/bench press|chest press|dumbbell press|db press|floor press/i, 'press'],
  [/overhead|shoulder press|landmine|reach/i, 'overhead'],
  [/plank|bear hover/i, 'plank'],
  [/dead ?bug|heel slide|heel tap/i, 'deadbug'],
  [/hollow|l-sit|frog stand/i, 'hollow'],
  [/lunge|split squat|bulgarian|step-?up/i, 'lunge'],
  [/squat|sit-to-stand|leg press/i, 'squat'],
  [/bridge|thrust|kickback/i, 'bridge'],
  [/sit-?ups?|crunch|knee raise/i, 'situp'],
  [/run/i, 'run'],
  [/walk|march|carry|stair|bike/i, 'walk'],
  [/hang|pull-?ups?|chin-?ups?|pulldown|scapular/i, 'hang'],
  [/row|face pull|pull-apart|y-t-w|ytw/i, 'row'],
  [/deadlift|good morning|hinge|rdl|pull-through/i, 'hinge'],
  [/clam/i, 'clamshell'],
  [/bird-?dog|cat-cow/i, 'birddog'],
  [/breath|pelvic tilt|open-book|mobility/i, 'breathing'],
  [/pallof|woodchop|pushdown/i, 'pallof'],
  [/curl/i, 'curl'],
];

export function patternFor(name: string): FormPattern | null {
  for (const [re, p] of RULES) if (re.test(name)) return p;
  return null;
}

export function propFor(name: string, pattern: FormPattern | null): FormProp {
  if (pattern === 'pushup' || pattern === 'pike') {
    if (/wall/i.test(name)) return 'wall';
    if (/decline|feet on|feet-elevated/i.test(name)) return 'feetUp';
    if (/incline|counter|table|chair|bench/i.test(name)) return 'table';
    return 'none';
  }
  if (pattern === 'squat' && /sit-to-stand|chair|box|bench/i.test(name)) return 'chair';
  if (pattern === 'hang' || pattern === 'row') return pattern === 'hang' ? 'bar' : 'table';
  if (pattern === 'press') return 'bench';
  return 'none';
}

const STOP = [
  'Sharp or joint pain above 2 out of 10, or pain that grows rep by rep.',
  'Chest pain, unusual breathlessness, dizziness or a racing heart.',
  'Numbness, tingling or burning (for example down the outer thigh).',
];
export const RECOVERY_STOP = 'Leaking, heaviness or a bulge, doming down the middle of the tummy, bleeding, or a C-section scar that pulls.';

export const GUIDES: Record<FormPattern, PatternGuide> = {
  pushup: {
    title: 'Push-up', tempo: 'Down 2 s · pause · up 1 s', breathe: 'Breathe in on the way down, out as you push up.',
    steps: ['Hands just wider than your shoulders, fingers spread.', 'Step back until your body is one straight line from head to heels.', 'Lower your chest towards your hands, elbows about 45° from your body.', 'Push the floor away until your arms are straight.'],
    cues: ['Squeeze your glutes and brace your tummy like a plank.', 'Chest, not chin, leads the way down.', 'Too hard? Raise your hands (table, counter, wall).'],
    faults: [f('sag', 'Hips sagging', 'Squeeze glutes and tuck the tailbone; raise your hands if you cannot hold the line.'), f('pike', 'Hips piked up', 'Lower the hips into one straight line.'), f('headDrop', 'Head dropping first', 'Keep your neck long; look at the floor just ahead of your hands.'), f('flare', 'Elbows flared straight out', 'Tuck the elbows to about 45°: an arrow, not a T.', false)],
    stop: ['Wrist or shoulder pain: use fists or a raised surface, or stop.'],
  },
  pike: {
    title: 'Pike push-up', tempo: 'Down 2 s · up 1 s', breathe: 'In on the way down, out as you press.',
    steps: ['Hands on the floor (or a chair), hips high like an upside-down V.', 'Walk your feet in until your hips are over your shoulders.', 'Bend the elbows and lower the top of your head towards the floor in front of your hands.', 'Press back up until your arms are straight.'],
    cues: ['Elbows point back, not out.', 'Keep the hips high the whole time.'],
    faults: [f('drop', 'Hips dropping into a push-up', 'Walk the feet closer and keep the hips stacked over the shoulders.'), f('headDrop', 'Crashing on the head', 'Lower slowly and stop a fist above the floor.')],
    stop: ['Shoulder pinching at the top of the head position.'],
  },
  press: {
    title: 'Press (lying)', tempo: 'Down 2–3 s · up 1 s', breathe: 'Breathe in as you lower, out as you press.',
    steps: ['Lie on the bench, eyes under the handles or bar, feet flat.', 'Squeeze the shoulder blades back and down.', 'Lower to the middle of the chest, forearms vertical.', 'Press up over the shoulders without locking hard.'],
    cues: ['Feet stay planted.', 'Light enough for 15 clean reps.'],
    faults: [f('arch', 'Big lower-back arch, hips lifting', 'Keep your hips on the bench and ribs down.'), f('bounce', 'Bouncing off the chest', 'Pause lightly before pressing.', false)],
    stop: ['Shoulder pain at the bottom: shorten the range.'],
  },
  overhead: {
    title: 'Overhead press', tempo: 'Up 1 s · down 2 s', breathe: 'Breathe out as you press up.',
    steps: ['Stand or kneel tall, ribs down, glutes squeezed.', 'Hands at shoulder height, elbows slightly in front.', 'Press straight up until your arms are by your ears.', 'Lower with control to the shoulders.'],
    cues: ['Move your head back a little to let the weight pass, then through.', 'Kneeling on one knee keeps the back honest.'],
    faults: [f('arch', 'Leaning back and arching', 'Squeeze the glutes and keep the ribs down; use a lighter weight.')],
    stop: ['Pinching in the shoulder or pain in the lower back.'],
  },
  plank: {
    title: 'Plank', tempo: 'Hold · breathe slowly', breathe: 'Slow breaths in and out; never hold your breath.',
    steps: ['Forearms on the floor, elbows under shoulders.', 'Step the feet back, body in one straight line.', 'Squeeze glutes, brace the tummy, push the floor away.', 'Hold in sets (for example 4 × 45 s) until the total is done.'],
    cues: ['Too hard? Drop to the knees, or put your forearms on a bench.', 'Stop the set when the line breaks, not when you collapse.'],
    faults: [f('sag', 'Hips sagging', 'Tuck the tailbone and squeeze the glutes; take a short break and restart.'), f('pike', 'Hips too high', 'Lower the hips until your body is straight.')],
    stop: ['Lower-back pain during the hold.'],
  },
  sidePlank: {
    title: 'Side plank', tempo: 'Hold · breathe', breathe: 'Slow breaths; out as you lift the hips.',
    steps: ['Lie on your side, elbow under the shoulder, knees bent (easier) or legs straight.', 'Lift the hips until your body is straight from knees (or feet) to head.', 'Hold, then switch sides.'],
    cues: ['Push the floor away with the forearm.', 'Hips forward, not rolled back.'],
    faults: [f('sag', 'Hips dropping', 'Lift the hips back into line, or shorten the hold.')],
    stop: ['Shoulder pain on the supporting side.'],
  },
  deadbug: {
    title: 'Dead bug', tempo: 'Reach 2 s · return 2 s', breathe: 'Breathe out as you reach, in as you return.',
    steps: ['Lie on your back, arms to the ceiling, knees above hips at 90°.', 'Press the lower back gently into the floor.', 'Slowly reach one arm back and the opposite leg out.', 'Return and switch sides.'],
    cues: ['Only go as low as you can keep the back down.', 'Heel taps are an easier version.'],
    faults: [f('arch', 'Lower back lifting off the floor', 'Shorten the reach and breathe out as you move.')],
    stop: ['Doming down the middle of the tummy: make the move smaller.'],
  },
  hollow: {
    title: 'Hollow hold', tempo: 'Hold · breathe', breathe: 'Short calm breaths; keep the ribs down.',
    steps: ['Lie on your back, press the lower back into the floor.', 'Lift shoulders and legs a little, arms long by your ears.', 'Hold. Tuck the knees to make it easier.'],
    cues: ['Lower back stays glued to the floor.'],
    faults: [f('arch', 'Lower back arching up', 'Bend the knees or raise the legs higher until the back stays down.')],
    stop: ['Lower-back pain or hip-flexor cramp.'],
  },
  squat: {
    title: 'Squat', tempo: 'Down 2 s · up 1 s', breathe: 'In on the way down, out as you stand.',
    steps: ['Feet shoulder-width apart, toes turned out a little.', 'Sit the hips back and down, knees following the toes.', 'Go to chair height or as deep as you can keep heels down and back flat.', 'Drive through the whole foot to stand tall.'],
    cues: ['Chest proud, weight in mid-foot and heels.', 'Use a chair to tap and stand (sit-to-stand) if your knees complain.'],
    faults: [f('heels', 'Heels lifting', 'Sit back more and shorten the depth; keep weight in the heels.'), f('rounded', 'Back rounding, chest falling forward', 'Lift the chest and only go as deep as you can stay flat.'), f('cave', 'Knees caving inwards', 'Push the knees out over the toes (front view).', false)],
    stop: ['Knee pain above 2/10: use sit-to-stands or glute bridges today.'],
  },
  lunge: {
    title: 'Split squat / lunge', tempo: 'Down 2 s · up 1 s', breathe: 'In on the way down, out as you rise.',
    steps: ['Long split stance, back heel up.', 'Lower the back knee straight down towards the floor.', 'Front shin stays fairly upright, weight in the front heel.', 'Push up through the front foot. Count both legs.'],
    cues: ['Hold a wall or chair for balance.', 'Torso tall and slightly forward.'],
    faults: [f('kneeForward', 'Front knee shooting forward, heel lifting', 'Lengthen the stance and sink the back knee straight down.'), f('cave', 'Front knee falling inwards', 'Keep the knee over the middle toes (front view).', false)],
    stop: ['Pain in the front of the knee.'],
  },
  bridge: {
    title: 'Glute bridge', tempo: 'Up 1 s · squeeze 2 s · down 2 s', breathe: 'Breathe out as you lift.',
    steps: ['Lie on your back, knees bent, feet flat, hip-width apart.', 'Press through the heels and lift the hips.', 'Stop when knees, hips and shoulders form a straight line.', 'Squeeze the glutes, then lower slowly.'],
    cues: ['Ribs down; the glutes do the work, not the lower back.', 'A band above the knees helps you push the knees out.'],
    faults: [f('arch', 'Over-arching the lower back at the top', 'Lift only to a straight line and tuck the tailbone.'), f('cave', 'Knees falling in', 'Push the knees out gently (front view).', false)],
    stop: ['Lower-back or hamstring cramp: move the feet closer.'],
  },
  situp: {
    title: 'Sit-up / crunch', tempo: 'Up 1 s · down 2 s', breathe: 'Breathe out as you curl up.',
    steps: ['Lie on your back, knees bent, feet flat.', 'Arms crossed on the chest (or fingertips lightly at the ears).', 'Curl up one vertebra at a time.', 'Lower slowly with control.'],
    cues: ['Chin a fist away from the chest.', 'Anchor the feet if needed.'],
    faults: [f('neck', 'Yanking on the neck', 'Cross the arms on the chest and lead with the ribs.'), f('swing', 'Using momentum', 'Slow it down: 2 s on the way down.', false)],
    stop: ['Neck pain or tingling in the thigh: use a plank instead.'],
  },
  walk: {
    title: 'Walk', tempo: 'Brisk: you can talk but not sing', breathe: 'Relaxed, steady breathing.',
    steps: ['Stand tall, eyes ahead, shoulders relaxed.', 'Land softly on the heel and roll through to the toes.', 'Swing the arms naturally, opposite to the legs.', 'Break it up through the day if you need to: it all counts.'],
    cues: ['Comfortable shoes; water in the heat.', 'A walk after meals helps blood sugar.'],
    faults: [f('slouch', 'Slouching, head forward', 'Grow tall: ears over shoulders, chest open.')],
    stop: ['Joint swelling, chest pain or dizziness.'],
  },
  run: {
    title: 'Run / run-walk', tempo: 'Easy: you could still talk in short sentences', breathe: 'Rhythmic, relaxed breathing.',
    steps: ['Tall posture, slight forward lean from the ankles.', 'Short, quick steps landing under your hips.', 'Arms bent about 90°, swing front to back.', 'Walk breaks are part of the plan.'],
    cues: ['Soft, quiet feet.', 'Build distance slowly.'],
    faults: [f('overstride', 'Over-striding onto the heel', 'Shorten the step and land under your hips.')],
    stop: ['Joint pain, shin pain that grows, or a gout flare.'],
  },
  row: {
    title: 'Row', tempo: 'Pull 1 s · squeeze 1 s · lower 2 s', breathe: 'Breathe out as you pull.',
    steps: ['Hold the edge (or handles) with arms straight.', 'Keep the body in one line, glutes squeezed.', 'Pull the chest to the hands, elbows close to your sides.', 'Squeeze the shoulder blades, then lower slowly.'],
    cues: ['Bend the knees to make it easier.', 'Make sure the table is sturdy and will not tip.'],
    faults: [f('sag', 'Hips sagging', 'Squeeze the glutes and keep one straight line.'), f('neck', 'Poking the chin forward', 'Lead with the chest; keep the neck long.')],
    stop: ['Elbow or shoulder pain.'],
  },
  hang: {
    title: 'Hang / pull-up', tempo: 'Up 1–2 s · down 3 s', breathe: 'Breathe out as you pull.',
    steps: ['Grip the bar shoulder-width apart.', 'Pull the shoulders down away from the ears first.', 'Pull the chest towards the bar, elbows down to the ribs.', 'Lower slowly all the way.'],
    cues: ['Feet on a chair or a band makes it easier.', 'A dead hang builds grip first.'],
    faults: [f('swing', 'Swinging and kicking', 'Squeeze glutes, legs together, slow the lowering.')],
    stop: ['Shoulder or elbow pain.'],
  },
  hinge: {
    title: 'Hip hinge', tempo: 'Down 2–3 s · up 1 s', breathe: 'In on the way down, out as you stand.',
    steps: ['Feet hip-width, soft knees.', 'Push the hips back as if closing a door with your bottom.', 'Keep the back flat; lower until you feel the hamstrings.', 'Squeeze the glutes to stand tall.'],
    cues: ['A broomstick on your back should touch head, upper back and tailbone.', 'Weights stay close to the legs.'],
    faults: [f('rounded', 'Rounded back', 'Shorten the range and keep the chest proud.')],
    stop: ['Lower-back pain.'],
  },
  clamshell: {
    title: 'Clamshell', tempo: 'Open 1 s · close 2 s', breathe: 'Breathe out as the knee opens.',
    steps: ['Lie on your side, hips and knees bent, feet together.', 'Keep the feet touching and lift the top knee.', 'Lower slowly. Count each side.'],
    cues: ['Small and controlled beats big.', 'A band above the knees adds load.'],
    faults: [f('rollBack', 'Rolling the hips back', 'Stack the hips and only open as far as you can without rolling.')],
    stop: ['Hip pain or a pinch at the front of the hip.'],
  },
  birddog: {
    title: 'Bird-dog', tempo: 'Reach 2 s · hold 2 s · return', breathe: 'Breathe out as you reach.',
    steps: ['Hands under shoulders, knees under hips.', 'Brace lightly, back flat like a table.', 'Reach one arm forward and the opposite leg back.', 'Hold, return, switch sides.'],
    cues: ['Imagine a cup of water on your lower back.'],
    faults: [f('arch', 'Back sagging, leg too high', 'Lift the leg only to hip height and keep the back flat.')],
    stop: ['Wrist pain: use fists or forearms.'],
  },
  breathing: {
    title: 'Breathing & pelvic floor', tempo: 'In 4 s · out 6 s', breathe: 'In through the nose into the sides of the ribs; long breath out.',
    steps: ['Lie on your back, knees bent, one hand on the ribs, one on the belly.', 'Breathe in: ribs widen, belly softens, pelvic floor relaxes.', 'Breathe out: gently lift the pelvic floor and draw the lower belly in.', 'Add a small pelvic tilt as you breathe out.'],
    cues: ['Gentle: about 30 % effort, never a strain.'],
    faults: [f('doming', 'Tummy doming or bearing down', 'Make the effort smaller and breathe out before you move.'), f('hold', 'Holding your breath', 'Count out loud to keep breathing.', false)],
    stop: [],
  },
  pallof: {
    title: 'Pallof press / chop', tempo: 'Press 1 s · hold 2 s · return', breathe: 'Breathe out as you press.',
    steps: ['Stand side-on to the band or cable, feet hip-width.', 'Hands at the chest, brace lightly.', 'Press straight out and resist the pull to turn.', 'Return to the chest with control.'],
    cues: ['Hips and shoulders stay square.'],
    faults: [f('lean', 'Leaning or twisting', 'Step closer to the anchor or use a lighter band.')],
    stop: ['Lower-back pain.'],
  },
  curl: {
    title: 'Hamstring curl', tempo: 'Curl 1 s · lower 3 s', breathe: 'Breathe out as you curl.',
    steps: ['Set the pad just above the heels.', 'Curl the heels towards your bottom.', 'Lower slowly to almost straight.'],
    cues: ['Hips stay down on the pad.'],
    faults: [f('hips', 'Hips lifting off the pad', 'Use a lighter weight and press the hips down.')],
    stop: ['Cramping or pain behind the knee.'],
  },
};

export interface FormGuide {
  name: string; pattern: FormPattern | null; prop: FormProp; guide: PatternGuide | null;
  /** The matching skill-tree step, when the name is one (its own setup, cues and mistakes come first). */
  step?: { setup: string; cues: string[]; mistakes: string[]; safety: string };
  /** A how-to line from a gym move or a recovery cue. */
  note?: string;
  stop: string[];
}

const STEPS = EXERCISES.trees.flatMap((t) => t.steps);

/** Everything the Form Coach shows for an exercise. `recovery` adds the pelvic-floor stop signs. */
export function guideFor(name: string, opts: { stepId?: string; note?: string; recovery?: boolean } = {}): FormGuide {
  const step = STEPS.find((s) => s.id === opts.stepId) ?? STEPS.find((s) => s.name.toLowerCase() === name.toLowerCase());
  const pattern = patternFor(step?.name ?? name) ?? patternFor(name);
  const guide = pattern ? GUIDES[pattern] : null;
  return {
    name: step?.name ?? name, pattern, prop: propFor(step?.name ?? name, pattern), guide,
    step: step ? { setup: step.setup, cues: step.cues, mistakes: step.mistakes, safety: step.safety } : undefined,
    note: opts.note,
    stop: [...(guide?.stop ?? []), ...STOP, ...(opts.recovery ? [RECOVERY_STOP] : [])],
  };
}

/** Split a gym slot label ("Upper body: Lat pulldown, Chest press") or a combined label ("Plank / dead bug") into moves. */
export function movesIn(label: string): string[] {
  const gymSlot = label.includes(':');
  const body = gymSlot ? label.slice(label.indexOf(':') + 1) : label;
  const parts = body.split(gymSlot ? /,| or /i : / \/ /).map((x) => x.trim()).filter(Boolean);
  // Split only when every part is a move we know; "Leg press, feet high" or "Barbell or Smith squat" stay whole.
  return parts.length > 1 && parts.every((x) => patternFor(x)) ? parts : [body.trim() || label];
}
