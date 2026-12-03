// Light/dark: picked in onboarding, applied before first paint on reload, light Penalty Zone stays red.
import { expect, test } from '@playwright/test';

test('theme choice sticks across reloads', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Skip' }).click();
  const html = page.locator('html');
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Light', exact: true }).click();
  await expect(html).toHaveAttribute('data-theme', 'light');
  await page.screenshot({ path: 'docs/screens/01-awakening-light.png' });
  await page.reload();
  // The inline script sets the theme before React mounts, so there is no dark flash.
  expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe('light');
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(bg).not.toBe('rgb(31, 46, 67)');
  await page.evaluate(() => { document.documentElement.dataset.zone = 'penalty'; });
  const edge = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--hud-border').trim());
  expect(edge.toLowerCase()).toBe('#e5484d');
});
