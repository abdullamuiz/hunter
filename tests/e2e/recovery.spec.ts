// Recovery paths at 390×844: a postpartum hunter (cleared, custom baseline, ≤30-min sessions) and a pregnant hunter (gentle only).
import { expect, test, type Page } from '@playwright/test';

const next = (page: Page) => page.getByRole('button', { name: 'Continue', exact: true }).click();
const pick = (page: Page, q: string, a: string | RegExp) =>
  page.getByRole('radiogroup', { name: q }).getByRole('radio', typeof a === 'string' ? { name: a, exact: true } : { name: a }).click();

async function survey(page: Page) {
  await page.clock.install({ time: new Date('2026-12-05T04:00:00Z') });
  await page.goto('/');
  await page.getByRole('button', { name: 'Skip' }).click();
  await page.getByRole('button', { name: 'Continue as guest' }).click();
  await page.getByRole('radio', { name: /Female/ }).click();
  await next(page);
  await pick(page, 'What is your main goal?', /^Lose weight/);
  await next(page);
  await pick(page, 'How would you describe your build now?', 'Plus-sized');
  await pick(page, 'What body are you working towards?', 'Athletic');
  await pick(page, 'How does your weight usually change?', 'I gain fast and lose slowly');
  await pick(page, 'When were you last in your best shape?', 'Not yet');
  await next(page);
  await pick(page, 'How often do you exercise now?', 'Rarely or never');
  await pick(page, 'How often do you walk for 15+ minutes?', 'About once a month');
  await pick(page, 'How do you feel after climbing stairs?', 'Very out of breath');
  await pick(page, 'How flexible are you?', 'Not very');
  await pick(page, 'What is a normal day like?', 'Mostly sitting');
  await pick(page, 'What are your working hours?', 'Regular daytime');
  await pick(page, 'How much time can you train most days?', '20 minutes');
  await next(page);
  await pick(page, 'How is your energy during the day?', 'Slump after lunch');
  await pick(page, 'How much do you usually sleep?', '5–6 hours');
  await pick(page, 'How much water do you drink a day?', 'About 2 glasses');
  await next(page);
  await pick(page, 'When do you usually have breakfast?', 'I skip it');
  await pick(page, 'And lunch?', 'Noon–2 pm');
  await pick(page, 'And dinner?', '6–8 pm');
  await pick(page, 'How do you eat?', /^I eat everything/);
  await next(page);
  await expect(page.getByText('LIFE STAGE', { exact: true })).toBeVisible();
}

async function profile(page: Page) {
  for (const [l, v] of [['Height (cm)', '158'], ['Age', '31'], ['Weight (kg)', '74'], ['Waist (cm)', '90'], ['Goal weight (kg)', '60']]) await page.getByLabel(l, { exact: true }).fill(v);
  await next(page); // profile
  await next(page); // health
  await expect(page.getByText('YOUR WELLNESS PROFILE', { exact: true })).toBeVisible();
}

test('postpartum: clearance, custom baseline, recovery plan', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await survey(page);
  await pick(page, 'Does any of these apply to you now?', /^I have given birth/);
  await page.getByLabel('Months since you gave birth', { exact: true }).fill('4');
  await pick(page, 'How was your baby delivered?', 'C-section');
  await pick(page, 'Has your doctor or midwife cleared you to exercise?', 'Yes, I am cleared');
  await pick(page, 'How many sessions a day would you like?', '3 sessions');
  // The acknowledgement is required before going on.
  await expect(page.getByRole('button', { name: 'Continue', exact: true })).toBeDisabled();
  await page.getByRole('switch', { name: /I understand and will follow/ }).click();
  await next(page);
  await profile(page);
  await expect(page.getByText(/postpartum/i).first()).toBeVisible();
  for (let i = 0; i < 4; i++) await next(page); // wellness, form, why, setup
  await page.getByRole('group', { name: 'Days per week' }).getByRole('button', { name: '5 days' }).click();
  await next(page);
  await expect(page.getByText('RECOVERY CHECK', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Continue', exact: true })).toBeDisabled();
  await page.getByLabel('Glute bridges in 60 seconds', { exact: true }).fill('12');
  await page.getByLabel('Knee side plank hold (s)', { exact: true }).fill('20');
  await page.getByLabel('Single-leg balance (s)', { exact: true }).fill('15');
  await next(page);
  await page.getByRole('button', { name: 'Enter the System' }).click();

  await expect(page.getByText('QUEST INFO', { exact: true })).toBeVisible();
  await expect(page.getByText(/Day A/).first()).toBeVisible();
  // Each listed session shows 30 minutes or less.
  const mins = await page.locator('.pp-sess').allInnerTexts();
  expect(mins.length).toBeGreaterThan(0);
  expect(mins.length).toBeLessThanOrEqual(3);
  for (const t of mins) for (const m of t.matchAll(/(\d+)\s*min/g)) expect(Number(m[1])).toBeLessThanOrEqual(30);
  await page.screenshot({ path: 'docs/screens/20-postpartum-quest.png' });
  // Tick one session: XP, and the plan moves on.
  await page.getByRole('button', { name: /Mark done/i }).first().click();
  await expect(page.getByText(/\+15 XP|15 XP/).first()).toBeAttached();
  // Gates are sealed during recovery.
  await page.getByRole('button', { name: /Gates/ }).first().click();
  await expect(page.getByText('GATES SEALED', { exact: true })).toBeVisible();
  // Next game day without claiming: the penalty is gentle, and Day B follows.
  await page.clock.runFor('24:00:00');
  await page.getByRole('button', { name: 'Quest', exact: true }).click();
  await expect(page.getByText(/seated mobility/i).first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('pregnant: gentle quest, no tests, gates sealed', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await survey(page);
  await pick(page, 'Does any of these apply to you now?', /^I am pregnant/);
  await next(page);
  await profile(page);
  for (let i = 0; i < 4; i++) await next(page);
  await page.getByRole('group', { name: 'Days per week' }).getByRole('button', { name: '7 days' }).click();
  await next(page);
  // No baseline or quest setup: straight to the last page.
  await page.getByRole('button', { name: 'Enter the System' }).click();
  await expect(page.getByText('QUEST INFO', { exact: true })).toBeVisible();
  await expect(page.getByText(/Penalty/i).first()).toBeAttached();
  await expect(page.getByText('Staying in? Swap the walk for indoor work')).toHaveCount(0);
  await page.screenshot({ path: 'docs/screens/21-pregnant-quest.png' });
  await page.getByRole('button', { name: /Gates/ }).first().click();
  await expect(page.getByText('GATES SEALED', { exact: true })).toBeVisible();
  // Every tab renders in gentle mode.
  await page.getByRole('button', { name: 'Meals', exact: true }).click();
  await page.getByRole('button', { name: 'Guild' }).click();
  await page.getByRole('button', { name: 'Hunter', exact: true }).click();
  await expect(page.getByText(/rank-ups wait until you graduate/)).toBeVisible();
  // Settings: after the birth, switch to postpartum (gentle until cleared), then to none: Gates open again.
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await pick(page, 'Life stage', /^I have given birth/);
  await expect(page.getByText(/Status: healing time/)).toBeVisible();
  await pick(page, 'Life stage', 'None of these');
  await page.getByRole('button', { name: /Gates/ }).first().click();
  // Recovery no longer seals them; the normal 14-day unlock does (a brand-new hunter).
  await expect(page.getByText(/Recovery comes first/)).toHaveCount(0);
  await expect(page.getByText(/Prove the habit first/)).toBeVisible();
  expect(errors).toEqual([]);
});
