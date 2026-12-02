// Copies only the pose frames we use from @bryllim/workout-guide (CC BY-SA 4.0) into public/exercises/{slug}/.
// Run: npx tsx scripts/copy-exercise-frames.ts   (the package is a devDependency; never bundle the whole thing)
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pkg = join(root, 'node_modules/@bryllim/workout-guide');
const exercises = JSON.parse(readFileSync(join(root, 'data/exercises.json'), 'utf8')) as { media: { map: Record<string, string> } };
const slugs = [...new Set(Object.values(exercises.media.map))].sort();
let bytes = 0;
const missing: string[] = [];
for (const slug of slugs) {
  for (const n of [1, 2, 3]) {
    const src = join(pkg, 'assets', slug, `frame-${n}.png`);
    if (!existsSync(src)) { missing.push(`${slug}/frame-${n}`); continue; }
    const dst = join(root, 'public/exercises', slug, `frame-${n}.png`);
    mkdirSync(dirname(dst), { recursive: true });
    copyFileSync(src, dst);
    bytes += statSync(dst).size;
  }
}
for (const f of ['LICENSE-ASSETS', 'ATTRIBUTION.md']) if (existsSync(join(pkg, f))) copyFileSync(join(pkg, f), join(root, 'public/exercises', f));
writeFileSync(join(root, 'public/exercises/manifest.json'), JSON.stringify({ source: '@bryllim/workout-guide', license: 'CC BY-SA 4.0', slugs }, null, 1));
console.log(`Copied ${slugs.length} exercises (${(bytes / 1024 / 1024).toFixed(2)} MB).${missing.length ? ` Missing: ${missing.join(', ')}` : ''}`);
if (bytes > 6 * 1024 * 1024) { console.error('Frames exceed the 6 MB budget'); process.exit(1); }
