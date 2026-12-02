import { expect, test, type Page, type Locator } from '@playwright/test';

const ART = '/opt/cursor/artifacts';

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `${ART}/${name}.png`, animations: 'disabled' });
}

async function boot(page: Page) {
  await page.addInitScript(() => localStorage.setItem('ca_tips_seen', '1'));
  await page.goto('/?debug&fast');
  await page.locator('[data-deck="isperia"]').click();
  await page.locator('.startbar .big').click();
  await page.locator('.primary', { hasText: 'Keep hand' }).click();
  await page.waitForFunction(() => /To combat|End turn|Main phase/.test(document.body.innerText));
  await page.locator('header .ghost', { hasText: 'Settings' }).click();
  await page.locator('[data-hold]').check();
  await page.locator('.modal .x').click();
  await expect(page.locator('.modal')).toHaveCount(0);
}

async function stageStatus(page: Page) {
  return page.evaluate(() => {
    const w = window as unknown as { __ca: { act: (f: (g: any) => void) => void; compile: (o: Record<string, unknown>) => string } };
    const bears = w.__ca.compile({ name: 'Grizzly Bears', type_line: 'Creature — Bear', oracle_text: '', colors: ['G'], color_identity: ['G'], mana_cost: '{1}{G}', power: '2', toughness: '2', keywords: [] });
    const shock = w.__ca.compile({ name: 'Shock', type_line: 'Instant', oracle_text: 'Shock deals 2 damage to any target.', colors: ['R'], color_identity: ['R'], mana_cost: '{R}', keywords: [] });
    const ids = { bear: 0, shock: 0, stack: 0 };
    w.__ca.act(g => {
      const mk = (id: string, owner: number) => ({ uid: g.nextUid++, id, owner, tapped: false, sick: false, damage: 0, pp: 0, pt: 0 });
      const me = g.players[0];
      const foe = g.players[1];
      const phased = mk(bears, 0);
      const sp = mk(shock, 0);
      me.phased = [phased];
      me.speed = 3;
      foe.speed = 4;
      g.monarch = 0;
      me.hand = [sp];
      me.pool = ['R'];
      g.active = 0; g.step = 'main1'; g.awaiting = null; g.priority = 0; g.passes = 0;
      g.stack = []; g.pending = []; g.decision = null; g.choice = null; g.res = null; g.winner = null;
      ids.bear = phased.uid; ids.shock = sp.uid;
    });
    return ids;
  });
}

async function box(el: Locator) {
  const b = await el.boundingBox();
  if (!b) return null;
  return { left: b.x, top: b.y, right: b.x + b.width, bottom: b.y + b.height, width: b.width, height: b.height };
}

function overlap(a: NonNullable<Awaited<ReturnType<typeof box>>>, b: NonNullable<Awaited<ReturnType<typeof box>>>) {
  const ix = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
  const iy = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  return ix * iy;
}

test('monarch, speed, and phased chips show, and the stack stays off the hand and action bar', async ({ page }) => {
  await boot(page);
  const ids = await stageStatus(page);
  await expect(page.locator('[data-player="0"] [data-monarch]')).toBeVisible();
  await expect(page.locator('[data-player="0"] [data-speed="3"]')).toBeVisible();
  await expect(page.locator('[data-player="0"] [data-phased="1"]')).toBeVisible();
  await expect(page.locator('[data-phased-tray] [data-phased-uid]')).toHaveCount(1);
  await expect(page.locator('[data-player="1"] [data-speed="4"]')).toBeVisible();
  await expect(page.locator('[data-player="1"] [data-monarch]')).toHaveCount(0);
  await shot(page, 'p5-status-chips');

  await page.locator(`[data-hand="${ids.shock}"]`).tap();
  await page.locator('[data-player="1"]').first().tap();
  const stack = page.locator('.stackview');
  await expect(stack).toBeVisible();
  const head = page.locator('button.stackhead');
  if (await head.count() && await head.getAttribute('aria-expanded') === 'false') await head.tap();
  await expect(stack).toHaveAttribute('data-stack-col', '1');
  await expect(stack).toHaveAttribute('data-stack-open', '1');
  const sb = await box(stack);
  const hb = await box(page.locator('.hand'));
  const ab = await box(page.locator('.actionbar'));
  expect(sb && hb, 'stack and hand boxes').toBeTruthy();
  expect(sb && ab, 'stack and action bar boxes').toBeTruthy();
  expect(overlap(sb!, hb!)).toBe(0);
  expect(overlap(sb!, ab!)).toBe(0);
  await shot(page, 'p5-stack-column');
});

test('desktop table shows the same status chips and a center-column stack', async ({ browser }) => {
  const desk = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await desk.newPage();
  try {
    await boot(page);
    const ids = await stageStatus(page);
    await expect(page.locator('[data-player="0"] [data-monarch]')).toBeVisible();
    await expect(page.locator('[data-player="0"] [data-speed="3"]')).toBeVisible();
    await expect(page.locator('[data-player="1"] [data-speed="4"]')).toBeVisible();
    await page.locator(`[data-hand="${ids.shock}"]`).click();
    await page.locator('.player.opp[data-player="1"]').click();
    const stack = page.locator('.stackview');
    await expect(stack).toBeVisible();
    await expect(stack).toHaveAttribute('data-stack-col', '1');
    const sb = await box(stack);
    const hb = await box(page.locator('.hand'));
    const felt = await box(page.locator('.prompt'));
    expect(sb && hb).toBeTruthy();
    expect(overlap(sb!, hb!)).toBe(0);
    if (felt) {
      // stack shares the felt column with the prompt (center of the table)
      const mid = (sb!.left + sb!.right) / 2;
      expect(mid).toBeGreaterThan(felt.left - 80);
      expect(mid).toBeLessThan(felt.right + 80);
    }
    await shot(page, 'p5-desktop-stack');
  } finally {
    await desk.close();
  }
});
