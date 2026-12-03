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
  // A new install has no one's data: the profile starts empty and Continue waits for real numbers.
  await expect(page.getByLabel('Height (cm)', { exact: true })).toHaveValue('');
  await expect(page.getByRole('button', { name: 'Continue', exact: true })).toBeDisabled();
  for (const [l, v] of [['Height (cm)', '165'], ['Age', '35'], ['Weight (kg)', '92'], ['Waist (cm)', '100'], ['Goal weight (kg)', '68']]) await page.getByLabel(l, { exact: true }).fill(v);
  for (let i = 0; i < 5; i++) await page.getByRole('button', { name: 'Continue', exact: true }).click();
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

  // Quest tab: fill the E-Rank Daily Quest and claim.
  await expect(page.getByText('QUEST INFO', { exact: true })).toBeVisible();
  const add = (label: string, times: number) => async () => { for (let i = 0; i < times; i++) await page.getByRole('button', { name: label }).click(); };
  await add('Add 5 reps to Incline push-ups', 6)();
  await add('Add 30 sec to Plank / dead bug', 6)();
  await add('Add 5 reps to Sit-to-stands', 8)();
  await add('Add 1 km to Walk', 3)();
  await shot(page, '03-quest-ready');
  await page.getByRole('button', { name: 'Claim rewards' }).click();
  await expect(page.getByText('CLEARED', { exact: true })).toBeVisible();
  await shot(page, '04-quest-complete');
  while (await page.getByRole('button', { name: 'Continue' }).isVisible()) await page.getByRole('button', { name: 'Continue' }).click();

  // Gate session.
  await page.getByRole('button', { name: 'Gates' }).click();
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

  // Vitals: log a cup.
  await page.getByRole('button', { name: 'Vitals' }).click();
  await page.getByRole('button', { name: '+ Cup (250 ml)' }).click();
  await expect(page.getByLabel('1 cups')).toBeVisible();
  await shot(page, '07-vitals');

  // Hunter tab, then Shop from the License.
  await page.getByRole('button', { name: 'Hunter', exact: true }).click();
  await expect(page.getByText('◆ HUNTER LICENSE')).toBeVisible();
  await shot(page, '08-hunter');
  await page.getByRole('button', { name: 'Open Hunter’s Shop' }).click();
  await expect(page.getByText("◆ HUNTER'S SHOP")).toBeVisible();
  await shot(page, '09-shop');

  // Guild demo.
  await page.getByRole('button', { name: 'Guild' }).click();
  await expect(page.getByText('DEMO', { exact: true })).toBeVisible();
  await shot(page, '10-guild-demo');

  expect(errors).toEqual([]);
});
