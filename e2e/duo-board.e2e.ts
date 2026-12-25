import { expect, test, type Page } from '@playwright/test';

const ART = '/opt/cursor/artifacts';

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `${ART}/${name}.png`, animations: 'disabled' });
}

async function noPageScroll(page: Page) {
  const ok = await page.evaluate(() => {
    const root = document.documentElement;
    const body = document.body;
    const table = document.querySelector('.table') as HTMLElement | null;
    const doc = Math.max(root.scrollHeight, body.scrollHeight) <= window.innerHeight + 1;
    const zone = !table || table.scrollHeight <= table.clientHeight + 2;
    return doc && zone;
  });
  expect(ok).toBe(true);
}

async function boot(page: Page) {
  await page.addInitScript(() => localStorage.setItem('ca_tips_seen', '1'));
  await page.goto('/?debug&fast');
  await page.locator('[data-deck="isperia"]').click();
  await page.locator('.startbar .big').click();
  await page.locator('.primary', { hasText: 'Keep hand' }).click();
  await page.waitForFunction(() => /End turn|To combat|Main phase/.test(document.body.innerText));
}

async function stageBoard(page: Page) {
  return page.evaluate(() => {
    const w = window as unknown as { __ca: { act: (f: (g: any) => void) => void; CARDS: Record<string, { name: string; types: string[]; keywords?: string[] }> } };
    let mine: number[] = [];
    let foes: number[] = [];
    w.__ca.act(g => {
      const take = (p: any, n: number, attack = false) => {
        const out: number[] = [];
        for (let i = p.library.length - 1; i >= 0 && out.length < n; i--) {
          const c = p.library[i];
          const d = w.__ca.CARDS[c.id];
          const kw = d.keywords ?? [];
          if (!d.types.includes('Creature') || d.types.includes('Land')) continue;
          if (kw.includes('defender') || kw.includes('flying') || kw.includes('menace')) continue;
          p.library.splice(i, 1);
          c.tapped = false; c.sick = false; c.damage = 0; c.pp = 0; c.pt = 0; c.kw = ['haste'];
          p.battlefield.push(c);
          out.push(c.uid);
        }
        const lands = p.library.filter((c: { id: string }) => w.__ca.CARDS[c.id].types.includes('Land')).slice(0, 4);
        for (const c of lands) {
          p.library.splice(p.library.indexOf(c), 1);
          c.tapped = false; c.sick = false;
          p.battlefield.push(c);
        }
        if (attack) out.forEach(uid => { const c = p.battlefield.find((x: { uid: number }) => x.uid === uid); c.attacking = 0; c.blockedBy = []; });
        return out;
      };
      mine = take(g.players[0], 6);
      foes = take(g.players[1], 5, true);
      take(g.players[2], 3);
      take(g.players[3], 2);
      g.players[1].life = 32;
      g.players[1].cmdDamage['0'] = 4;
    });
    return { mine, foes };
  });
}

async function stageAttack(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as { __ca: { act: (f: (g: any) => void) => void } };
    w.__ca.act(g => {
      g.active = 0; g.step = 'attackers'; g.awaiting = 'attack'; g.priority = 0; g.passes = 0;
      g.stack = []; g.pending = []; g.decision = null; g.choice = null; g.winner = null;
      for (const c of g.players[0].battlefield) { c.sick = false; c.tapped = false; delete c.attacking; }
    });
  });
  await expect(page.locator('[data-combat="attack"]')).toBeVisible();
}

test('foldable duo: boards fit, and combat taps assign attackers and blockers', async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 500 });
  await boot(page);
  await expect(page.locator('html')).toHaveClass(/wide/);
  const staged = await stageBoard(page);
  expect(staged.mine.length).toBeGreaterThanOrEqual(5);
  expect(staged.foes.length).toBeGreaterThanOrEqual(5);
  await expect(page.locator('[data-glance="0"] [data-group="creatures"] .gtile')).toHaveCount(staged.mine.length);
  await expect(page.locator('[data-glance="1"]')).toContainText('32');
  await expect(page.locator('[data-glance="1"] .glance-dmg')).toContainText('4');
  await expect(page.locator('[data-glance="1"] [data-group="lands"]')).toContainText('×');
  await noPageScroll(page);
  await shot(page, 'screenshot_duo_board');

  await stageAttack(page);
  const attackers = staged.mine.slice(0, 5);
  for (let i = 0; i < attackers.length; i++) {
    const defId = i < 3 ? 1 : 2;
    await page.locator(`.combatrow[data-uid="${attackers[i]}"] [data-defender="${defId}"]`).click();
  }
  await expect(page.locator('.combatbar [data-defender="1"]')).toContainText(/\d+/);
  await shot(page, 'screenshot_duo_attackers');
  await page.locator('.primary').click();
  await page.waitForFunction(() => {
    const log = (window as unknown as { __ca: { game: () => { log: string[] } } }).__ca.game().log.join('\n');
    return /attacks AI 1/.test(log) && /attacks AI 2/.test(log);
  });

  await page.evaluate(foes => {
    const w = window as unknown as { __ca: { act: (f: (g: any) => void) => void } };
    w.__ca.act(g => {
      g.active = 1; g.step = 'blockers'; g.awaiting = 'block'; g.blockersDone = []; g.priority = null;
      g.stack = []; g.pending = []; g.decision = null; g.choice = null;
      for (const uid of foes as number[]) {
        const c = g.players[1].battlefield.find((x: { uid: number }) => x.uid === uid);
        if (c) { c.attacking = 0; c.blockedBy = []; c.tapped = true; }
      }
      for (const c of g.players[0].battlefield) { if (c.kw?.includes('haste')) { c.tapped = false; delete c.attacking; delete c.blocking; } }
    });
  }, staged.foes);
  await expect(page.locator('[data-combat="block"]')).toBeVisible();
  const blockers = staged.mine.slice(0, 3);
  const incoming = staged.foes.slice(0, 2);
  await page.locator(`[data-blocker="${blockers[0]}"]`).click();
  await page.locator(`[data-assign="${incoming[0]}"]`).click();
  await page.locator(`[data-blocker="${blockers[1]}"]`).click();
  await page.locator(`[data-assign="${incoming[0]}"]`).click();
  await page.locator(`[data-blocker="${blockers[2]}"]`).click();
  await page.locator(`[data-assign="${incoming[1]}"]`).click();
  await expect(page.locator('[data-combat="block"] [data-assigned]')).toHaveCount(3);
  await shot(page, 'screenshot_duo_blockers');
  await page.locator('.primary').click();
  await page.waitForFunction(() => (window as unknown as { __ca: { game: () => { log: string[] } } }).__ca.game().log.some(l => / blocks /.test(l)));
  await noPageScroll(page);

  await page.setViewportSize({ width: 852, height: 393 });
  await page.waitForFunction(() => document.documentElement.classList.contains('wide') && document.documentElement.classList.contains('short'));
  await noPageScroll(page);
  await shot(page, 'screenshot_duo_landscape');
});

test('desktop uses a four-seat table and is not wide', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, hasTouch: false });
  const page = await ctx.newPage();
  await boot(page);
  await expect(page.locator('html')).not.toHaveClass(/compact/);
  await expect(page.locator('[data-wide]')).toHaveAttribute('data-wide', '0');
  await expect(page.locator('.player.opp .bf')).toHaveCount(3);
  await expect(page.locator('[data-combat]')).toHaveCount(0);
  await expect(page.locator('.handdock')).toHaveCSS('position', 'absolute');
  await expect(page.locator('.handdock .hand')).toBeVisible();
  const left = await page.locator('.player.opp[data-seat="left"]').boundingBox();
  const top = await page.locator('.player.opp[data-seat="top"]').boundingBox();
  const right = await page.locator('.player.opp[data-seat="right"]').boundingBox();
  const me = await page.locator('.player.me').boundingBox();
  expect(left && top && right && me).toBeTruthy();
  expect(left!.x).toBeLessThan(top!.x);
  expect(top!.x).toBeLessThan(right!.x);
  expect(top!.y).toBeLessThan(me!.y);
  expect(left!.y + left!.height).toBeGreaterThan(top!.y + top!.height);
  expect(right!.y + right!.height).toBeGreaterThan(top!.y + top!.height);
  await shot(page, 'screenshot_duo_desktop');
  await ctx.close();
});

test('duo attack screen: right-side defenders panel follows the aimed opponent', async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 500 });
  await boot(page);
  await expect(page.locator('html')).toHaveClass(/wide/);
  const staged = await stageBoard(page);
  expect(staged.mine.length).toBeGreaterThanOrEqual(5);
  // AI 1: 2 untapped blockers + 1 tapped creature. AI 2: every creature tapped (wide open). AI 3: 1 untapped blocker that can't block.
  const setup = await page.evaluate(() => {
    const w = window as unknown as { __ca: { act: (f: (g: any) => void) => void; game: () => any; CARDS: Record<string, { types: string[] }> } };
    const out: Record<string, unknown> = {};
    w.__ca.act(g => {
      const creatures = (pid: number) => g.players[pid].battlefield.filter((c: any) => w.__ca.CARDS[c.id].types.includes('Creature'));
      const a1 = creatures(1), a2 = creatures(2), a3 = creatures(3);
      a1.forEach((c: any, i: number) => { c.tapped = i >= 2; delete c.attacking; });
      a2.forEach((c: any) => { c.tapped = true; });
      a3.forEach((c: any, i: number) => { c.tapped = false; c.kw = i === 0 ? ['_cantblock'] : []; if (i > 0) c.tapped = true; });
      g.players[2].life = 27;
      const lands = (pid: number) => g.players[pid].battlefield.filter((c: any) => w.__ca.CARDS[c.id].types.includes('Land'));
      lands(1).forEach((c: any, i: number) => { c.tapped = i === 0; });
      // One of my creatures can't attack (summoning sick, no haste).
      const mine = g.players[0].battlefield.find((c: any) => c.uid === undefined ? false : true && w.__ca.CARDS[c.id].types.includes('Creature'));
      out.a1 = a1.map((c: any) => c.uid); out.a2 = a2.map((c: any) => c.uid); out.a3 = a3.map((c: any) => c.uid);
      out.a1Lands = lands(1).length;
      out.sick = mine?.uid;
    });
    return out as { a1: number[]; a2: number[]; a3: number[]; a1Lands: number; sick: number };
  });
  await page.evaluate(sick => {
    const w = window as unknown as { __ca: { act: (f: (g: any) => void) => void } };
    w.__ca.act(g => {
      const c = g.players[0].battlefield.find((x: { uid: number }) => x.uid === sick);
      if (c) { c.sick = true; c.kw = []; c.tapped = false; }
    });
  }, setup.sick);
  await stageAttack(page);
  await page.evaluate(sick => {
    const w = window as unknown as { __ca: { act: (f: (g: any) => void) => void } };
    w.__ca.act(g => { const c = g.players[0].battlefield.find((x: { uid: number }) => x.uid === sick); if (c) { c.sick = true; c.kw = []; } });
  }, setup.sick);

  const panel = page.locator('[data-defenders-panel]');
  await expect(panel).toBeVisible();
  // Panel sits inside the dock and inside the viewport (the app pads the safe-area insets, so the dock is already clear of the right strip).
  const geo = await page.evaluate(() => {
    const p = document.querySelector('[data-defenders-panel]')!.getBoundingClientRect();
    const d = document.querySelector('[data-combat="attack"]')!.getBoundingClientRect();
    const left = document.querySelector('[data-combat="attack"] .combatscroll')!.getBoundingClientRect();
    const bar = document.querySelector('[data-combat="attack"] .combatbar')!.getBoundingClientRect();
    return { pr: p.right, pl: p.left, dr: d.right, dl: d.left, lr: left.right, pb: p.bottom, db: d.bottom, pt: p.top, barb: bar.bottom, vw: window.innerWidth, vh: window.innerHeight, lw: left.width, pw: p.width };
  });
  expect(geo.pr).toBeLessThanOrEqual(geo.dr + 1);
  expect(geo.pr).toBeLessThanOrEqual(geo.vw);
  expect(geo.pb).toBeLessThanOrEqual(geo.db + 1);
  expect(geo.pl).toBeGreaterThanOrEqual(geo.lr - 1);
  expect(geo.pt).toBeGreaterThanOrEqual(geo.barb - 1);
  expect(geo.lw).toBeGreaterThan(geo.pw);

  // Default aim: lowest-life opponent. Aim AI 1 explicitly.
  await page.locator('.combatbar [data-defender="1"]').click();
  await expect(panel).toHaveAttribute('data-defenders-for', '1');
  await expect(panel.locator('[data-def-life]')).toContainText('32');
  await expect(panel.locator('[data-def-lands]')).toContainText(`${setup.a1Lands - 1} untapped`);
  await expect(panel.locator('[data-def-mana]')).toContainText(/\d+ open mana/);
  await expect(panel.locator('[data-can-block="yes"]')).toHaveCount(Math.min(2, setup.a1.length));
  await expect(panel.locator('[data-can-block="no"]')).toHaveCount(Math.max(0, setup.a1.length - 2));
  await expect(panel.locator('[data-can-block="no"]').first()).toContainText('Tapped');
  await expect(panel).toContainText("Tapped / can't block");
  await expect(page.locator('.combatbar [data-defender="1"]')).toHaveAttribute('data-blockers', String(Math.min(2, setup.a1.length)));
  await expect(page.locator('.combatbar [data-defender="1"]')).toContainText('32♥');

  // Top-bar switch to AI 2: all tapped -> wide open.
  await page.locator('.combatbar [data-defender="2"]').click();
  await expect(panel).toHaveAttribute('data-defenders-for', '2');
  await expect(panel.locator('[data-def-life]')).toContainText('27');
  await expect(panel.locator('[data-no-blockers]')).toHaveText('No blockers (wide open)');
  await expect(panel.locator('[data-can-block="yes"]')).toHaveCount(0);
  await expect(panel.locator('[data-can-block="no"]')).toHaveCount(setup.a2.length);
  await expect(page.locator('.combatbar [data-defender="2"]')).toHaveAttribute('data-blockers', '0');

  // Opponent button on a creature row syncs the panel to AI 3 (its untapped creature can't block).
  const able = staged.mine.find(u => u !== setup.sick)!;
  await page.locator(`.combatrow[data-uid="${able}"] .defbtns [data-defender="3"]`).click();
  await expect(panel).toHaveAttribute('data-defenders-for', '3');
  await expect(panel.locator('[data-no-blockers]')).toBeVisible();
  await expect(panel.locator(`[data-defender-creature="${setup.a3[0]}"]`)).toHaveAttribute('data-can-block', 'no');
  await expect(panel.locator(`[data-defender-creature="${setup.a3[0]}"]`)).toContainText("Can't block");
  await expect(page.locator(`.combatrow[data-uid="${able}"] .defbtns [data-defender="3"]`)).toHaveClass(/on/);

  // Tapping the same row button again un-assigns, but keeps the panel aimed at that opponent.
  await page.locator('.combatbar [data-defender="1"]').click();
  await expect(panel).toHaveAttribute('data-defenders-for', '1');
  await page.locator(`.combatrow[data-uid="${able}"] .defbtns [data-defender="3"]`).click();
  await expect(panel).toHaveAttribute('data-defenders-for', '3');

  // Preview from the defenders panel opens the card preview.
  await panel.locator('[data-defender-creature]').first().click();
  await expect(page.locator('[data-zoom]')).toBeVisible();
  await expect(page.locator('[data-zoom]')).toHaveAttribute('aria-label', /^Preview /);
  await page.locator('[data-zoom] .zoomx').click();
  await expect(page.locator('[data-zoom]')).toHaveCount(0);

  // Can't-attack creature: its opponent buttons are disabled, Preview stays enabled.
  const sickRow = page.locator(`.combatrow[data-uid="${setup.sick}"]`);
  await expect(sickRow).toContainText("Can't attack");
  for (const pid of [1, 2, 3]) await expect(sickRow.locator(`.defbtns [data-defender="${pid}"]`)).toBeDisabled();
  await expect(sickRow.locator('.defbtns .ghost', { hasText: 'Preview' })).toBeEnabled();
  await expect(page.locator(`.combatrow[data-uid="${able}"] .defbtns [data-defender="1"]`)).toBeEnabled();

  // Duo hint no longer mentions dragging onto an opponent.
  await expect(page.locator('.prompt')).not.toContainText('Drag onto an opponent');
  await expect(page.locator('.prompt')).toContainText('defenders are shown on the right');
  await noPageScroll(page);

  // Landscape phone width keeps the panel inside the dock.
  await page.setViewportSize({ width: 852, height: 393 });
  await page.waitForFunction(() => document.documentElement.classList.contains('short'));
  await expect(panel).toBeVisible();
  const geo2 = await page.evaluate(() => {
    const p = document.querySelector('[data-defenders-panel]')!.getBoundingClientRect();
    const d = document.querySelector('[data-combat="attack"]')!.getBoundingClientRect();
    return { pr: p.right, dr: d.right, pb: p.bottom, db: d.bottom };
  });
  expect(geo2.pr).toBeLessThanOrEqual(geo2.dr + 1);
  expect(geo2.pb).toBeLessThanOrEqual(geo2.db + 1);
  await noPageScroll(page);
});
