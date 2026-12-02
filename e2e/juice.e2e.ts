import { expect, test, type Page } from '@playwright/test';

async function boot(page: Page, extra = '') {
  await page.addInitScript(() => localStorage.setItem('ca_tips_seen', '1'));
  await page.goto('/?debug&fast' + extra);
  await page.locator('[data-deck="isperia"]').click();
  await page.locator('.startbar .big').click();
  await page.locator('.primary', { hasText: 'Keep hand' }).click();
  await page.waitForFunction(() => /To combat|End turn|Main phase/.test(document.body.innerText));
}

test('debug&fast does not show coach hints, and no-animation mode stays playable', async ({ page }) => {
  await boot(page);
  await expect(page.locator('[data-hint]')).toHaveCount(0);
  await expect(page.locator('.primary', { hasText: /To combat|End turn/ })).toBeVisible();

  await page.locator('header .ghost', { hasText: 'Settings' }).click();
  await page.locator('[data-anim-level]').selectOption('off');
  await page.locator('.modal .x').click();
  await expect(page.locator('.app')).toHaveAttribute('data-anim', 'off');
  await expect(page.locator('.app')).toHaveClass(/noanim/);
  await expect(page.locator('.primary', { hasText: /To combat|End turn/ })).toBeEnabled();
  await page.locator('.primary').click();
  await expect(page.locator('.primary')).toBeVisible();
});

test('sound is on by default, mute persists, and the hook is a no-op when muted', async ({ page }) => {
  await boot(page);
  await expect(page.locator('[data-sound-toggle]')).toHaveAttribute('data-sound-toggle', 'on');
  await expect(page.locator('.app')).toHaveAttribute('data-sound', 'on');

  const on = await page.evaluate(() => (window as unknown as { __ca: { soundOn: () => boolean } }).__ca.soundOn());
  expect(on).toBe(true);

  await page.locator('[data-sound-toggle]').tap();
  await expect(page.locator('[data-sound-toggle]')).toHaveAttribute('data-sound-toggle', 'off');
  const playedOff = await page.evaluate(() => {
    const w = window as unknown as { __ca: { sfx: (k: string) => boolean; soundOn: () => boolean } };
    return { on: w.__ca.soundOn(), played: w.__ca.sfx('cast') };
  });
  expect(playedOff).toEqual({ on: false, played: false });

  await page.reload();
  await page.locator('[data-deck="isperia"]').click();
  await page.locator('.startbar .big').click();
  await page.locator('.primary', { hasText: 'Keep hand' }).click();
  await page.waitForFunction(() => /To combat|End turn|Main phase/.test(document.body.innerText));
  await expect(page.locator('[data-sound-toggle]')).toHaveAttribute('data-sound-toggle', 'off');
  const stillMuted = await page.evaluate(() => (window as unknown as { __ca: { sfx: (k: string) => boolean } }).__ca.sfx('land'));
  expect(stillMuted).toBe(false);
});
