// Smoke test at 390×844: onboarding → add reps → claim → gate session → Vitals cup → Hunter → Shop → Guild demo.
import { expect, test, type Page } from '@playwright/test';

const shot = (page: Page, name: string) => page.screenshot({ path: `docs/screens/${name}.png`, fullPage: false });

test('full hunter loop', async ({ page }) => {
  // Saturday 09:00 in the Maldives (UTC+5) = a training day, so the E gate is open.
  await page.clock.install({ time: new Date('2026-12-05T04:00:00Z') });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto('/');
  // Launch intro: wordmark → HP monogram → flame. Screenshot the monogram, then skip.
  await expect(page.getByRole('img', { name: 'Hunter Protocol' })).toBeAttached();
  await page.waitForTimeout(2400);
  await shot(page, '00-intro');
  await page.getByRole('button', { name: 'Skip' }).click();
  await expect(page.getByText('SYSTEM ALERT', { exact: true })).toBeVisible();
  await shot(page, '01-awakening');
  await page.getByRole('button', { name: 'Continue as guest' }).click();
  await page.getByRole('button', { name: 'Continue', exact: true }).click(); // choose your hunter
  // The intake survey: five short pages; each needs its core answers before Continue.
  const next = () => page.getByRole('button', { name: 'Continue', exact: true }).click();
  const pick = (q: string, a: string) => page.getByRole('radiogroup', { name: q }).getByRole('radio', { name: a, exact: true }).click();
  await expect(page.getByRole('button', { name: 'Continue', exact: true })).toBeDisabled();
  await pick('What is your main goal?', 'Lose weight Drop body fat steadily and keep it off.');
  await shot(page, '01a-survey-goal');
  await next();
  await pick('How would you describe your build now?', 'Plus-sized');
  await pick('What body are you working towards?', 'Athletic');
  await pick('How does your weight usually change?', 'I gain fast and lose slowly');
  await pick('When were you last in your best shape?', 'Not yet');
  await next();
  await pick('How often do you exercise now?', 'Rarely or never');
  await pick('How often do you walk for 15+ minutes?', 'About once a month');
  await pick('How do you feel after climbing stairs?', 'Very out of breath');
  await pick('How flexible are you?', 'Not very');
  await pick('What is a normal day like?', 'Mostly sitting');
  await pick('What are your working hours?', 'Regular daytime');
  await pick('How much time can you train most days?', '20 minutes');
  await next();
  await pick('How is your energy during the day?', 'Slump after lunch');
  await pick('How much do you usually sleep?', '5–6 hours');
  await pick('How much water do you drink a day?', 'About 2 glasses');
  await next();
  await pick('When do you usually have breakfast?', 'I skip it');
  await pick('And lunch?', 'Noon–2 pm');
  await pick('And dinner?', '6–8 pm');
  await pick('How do you eat?', 'I eat everything Meat, fish, eggs, dairy, grains.');
  await next();
  // A new install has no one's data: the profile starts empty and Continue waits for real numbers.
  await expect(page.getByLabel('Height (cm)', { exact: true })).toHaveValue('');
  await expect(page.getByRole('button', { name: 'Continue', exact: true })).toBeDisabled();
  for (const [l, v] of [['Height (cm)', '165'], ['Age', '35'], ['Weight (kg)', '92'], ['Waist (cm)', '100'], ['Goal weight (kg)', '68']]) await page.getByLabel(l, { exact: true }).fill(v);
  await next(); // profile
  await next(); // health check
  await expect(page.getByText('YOUR WELLNESS PROFILE', { exact: true })).toBeVisible();
  await expect(page.getByText('Beginner', { exact: true })).toBeVisible();
  await shot(page, '01c-wellness');
  for (let i = 0; i < 4; i++) await next(); // wellness, form, why, setup
  // Commit to quest days: 6 days earns 2 Penalty Escape Shields a week.
  await expect(page.getByText('YOUR QUEST DAYS', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Continue', exact: true })).toBeDisabled();
  await page.getByRole('group', { name: 'Days per week' }).getByRole('button', { name: '6 days' }).click();
  await expect(page.getByText('Penalty Escape Shields a week')).toBeVisible();
  await shot(page, '01d-commit');
  await next();
  // Baseline: home or gym, then a 20-minute circuit built from moves that are safe for this body.
  await page.getByRole('radio', { name: /No equipment/ }).click();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByRole('button', { name: /^Push-ups/ })).toHaveCount(0); // held back for a BMI ~34 body
  for (const m of ['Table push-ups', 'Sit-to-stand', 'Crunches']) await page.getByRole('button', { name: new RegExp('^' + m) }).click();
  await page.getByLabel('Full rounds', { exact: true }).fill('6');
  await shot(page, '01b-baseline');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  // Daily Quest set: home by default (follows the baseline choice); the gym routine is one tap away.
  await expect(page.getByText('YOUR DAILY QUEST', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await shot(page, '02-how-it-works');
  await page.getByRole('button', { name: 'Enter the System' }).click();
  // The PWA's first install shows "OFFLINE READY" at the top. It hides itself after 4 s, but the clock is frozen here.
  const offline = page.getByRole('status').filter({ hasText: 'OFFLINE READY' });
  if (await offline.waitFor({ timeout: 3000 }).then(() => true, () => false)) await offline.getByRole('button', { name: 'OK' }).click();

  // Quest tab: fill the E-Rank Daily Quest and claim.
  await expect(page.getByText('QUEST INFO', { exact: true })).toBeVisible();
  const add = (label: string, times: number) => async () => { for (let i = 0; i < times; i++) await page.getByRole('button', { name: label }).click(); };
  // Water straight from the Quest tab.
  await page.getByRole('button', { name: 'Add a cup of water (250 ml)' }).click();
  await expect(page.getByLabel(/^1 of \d+ cups$/)).toBeVisible();
  // One timed session for the whole quest; the how-to opens without leaving it.
  await page.getByRole('button', { name: '▶ Start' }).click();
  await expect(page.getByRole('timer', { name: 'Session running' })).toBeVisible();
  await page.getByRole('button', { name: 'How to do Incline push-ups' }).click();
  await expect(page.getByText('HOW TO · INCLINE PUSH-UPS')).toBeVisible();
  await expect(page.getByRole('img', { name: /good form, animated/ })).toBeVisible();
  await shot(page, '03a-form-coach');
  await page.getByRole('button', { name: 'Avoid', exact: true }).click();
  await expect(page.getByText('✕ Hips sagging')).toBeVisible();
  await shot(page, '03b-form-avoid');
  // Pain check traffic light, and a link out to the matching DAREBEE guide (never copied into the app).
  await expect(page.getByRole('link', { name: /DAREBEE/ })).toHaveAttribute('href', 'https://darebee.com/fitness/pushups-guide.html');
  await page.getByRole('link', { name: /DAREBEE/ }).scrollIntoViewIfNeeded();
  await shot(page, '03c-form-pain-check');
  await page.keyboard.press('Escape');
  await add('Add 5 reps to Incline push-ups', 3)();
  await page.getByRole('button', { name: '❚❚ Rest' }).click();
  await expect(page.getByRole('timer', { name: 'Resting' })).toBeVisible();
  await page.getByRole('button', { name: '▶ Resume' }).click();
  await add('Add 5 reps to Incline push-ups', 3)();
  await add('Add 30 sec to Plank / dead bug', 6)();
  await add('Add 5 reps to Sit-to-stands', 8)();
  await add('Add 1 km to Walk', 3)();
  await shot(page, '03-quest-ready');
  await page.getByRole('button', { name: 'Claim rewards' }).click();
  await expect(page.getByText('CLEARED', { exact: true })).toBeVisible();
  await shot(page, '04-quest-complete');
  while (await page.getByRole('button', { name: 'Continue' }).isVisible()) await page.getByRole('button', { name: 'Continue' }).click();
  // The claim ended the session: rate it and get the System's feedback.
  await expect(page.getByText('SESSION COMPLETE')).toBeVisible();
  await page.getByRole('group', { name: 'How did that feel?' }).getByRole('button', { name: 'Just right' }).click();
  await expect(page.getByText('[SYSTEM] JUST RIGHT')).toBeVisible();
  await page.getByText('SESSION COMPLETE').scrollIntoViewIfNeeded();
  await shot(page, '04a-session-feedback');

  // A new hunter's Gates are sealed until 14 kept days and 1,500 XP.
  await page.getByRole('button', { name: 'Gates' }).click();
  await expect(page.getByText('GATES SEALED', { exact: true })).toBeVisible();
  await shot(page, '05a-gates-sealed');
  // Fast-forward: mark the unlock as earned on this device, then reload.
  await page.evaluate(() => new Promise<void>((res, rej) => {
    const r = indexedDB.open('hunter-protocol');
    r.onerror = () => rej(r.error);
    r.onsuccess = () => {
      const db = r.result;
      const tx = db.transaction('game', 'readwrite');
      const st = tx.objectStore('game');
      const g = st.get('game');
      g.onsuccess = () => { st.put({ ...g.result, gatesUnlocked: true }); };
      tx.oncomplete = () => { db.close(); res(); };
      tx.onerror = () => rej(tx.error);
    };
  }));
  await page.reload();
  await page.getByRole('button', { name: 'Gates' }).click();
  await expect(page.getByRole('button', { name: 'Enter Artificial Beach Gate' })).toBeVisible();
  await shot(page, '05-gates');
  await page.getByRole('button', { name: 'Enter Artificial Beach Gate' }).click();
  await expect(page.getByText('GATE · E-RANK', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Log set' }).click();
  await expect(page.getByRole('timer', { name: 'Rest countdown' })).toBeVisible();
  await page.getByRole('timer', { name: 'Rest countdown' }).scrollIntoViewIfNeeded();
  await shot(page, '06-gate-session');
  for (let i = 0; i < 20; i++) {
    if (await page.getByRole('button', { name: 'Clear the gate' }).isVisible()) break;
    const skip = page.getByRole('button', { name: 'Skip rest' });
    if (await skip.isEnabled()) await skip.click();
    await page.getByRole('button', { name: 'Log set' }).click();
  }
  await page.getByRole('button', { name: 'Clear the gate' }).click();
  await expect(page.getByText('GATE CLEARED', { exact: true })).toBeVisible();
  while (await page.getByRole('button', { name: 'Continue' }).isVisible()) await page.getByRole('button', { name: 'Continue' }).click();

  // Meals tab.
  await page.getByRole('button', { name: 'Meals', exact: true }).click();
  await expect(page.getByText('MY DISHES', { exact: false }).first()).toBeVisible();
  await shot(page, '07-meals');

  // Hunter tab: the License on top, vitals inside. Log a cup there.
  await page.getByRole('button', { name: 'Hunter', exact: true }).click();
  await expect(page.getByRole('heading', { name: /HUNTER LICENSE/ })).toBeVisible();
  await shot(page, '08-hunter');
  await page.getByRole('button', { name: '+ Cup (250 ml)' }).click();
  await expect(page.getByLabel('2 cups')).toBeVisible();
  await page.getByLabel('2 cups').scrollIntoViewIfNeeded();
  await shot(page, '07-vitals');
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.getByRole('button', { name: 'Open Hunter’s Shop' }).click();
  await expect(page.getByText("◆ HUNTER'S SHOP")).toBeVisible();
  await shot(page, '09-shop');

  // Guild demo.
  await page.getByRole('button', { name: 'Guild' }).click();
  await expect(page.getByText('DEMO', { exact: true })).toBeVisible();
  await shot(page, '10-guild-demo');

  // Settings sits in the bottom bar: appearance first.
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await expect(page).toHaveURL(/\/settings$/);
  await page.getByRole('button', { name: 'Light', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await shot(page, '11-settings');
  expect(errors).toEqual([]);
});
