import { expect, test, type Page } from '@playwright/test';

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

type CardSpec = { name: string; type_line: string; oracle_text: string; mana_cost?: string; colors?: string[]; power?: string; toughness?: string };

async function putHand(page: Page, spell: CardSpec, extra?: { pool?: string[]; library?: CardSpec[]; battlefield?: CardSpec[] }) {
  return page.evaluate(({ spell, extra }) => {
    const w = window as unknown as { __ca: { act: (f: (g: any) => void) => void; compile: (o: Record<string, unknown>) => string } };
    const compile = (s: CardSpec) => w.__ca.compile({
      name: s.name, type_line: s.type_line, oracle_text: s.oracle_text,
      colors: s.colors ?? [], color_identity: s.colors ?? [], mana_cost: s.mana_cost ?? '{0}', keywords: [],
      power: s.power, toughness: s.toughness,
    });
    const mk = (g: any, id: string, owner = 0) => ({ uid: g.nextUid++, id, owner, tapped: false, sick: false, damage: 0, pp: 0, pt: 0 });
    const ids: { uid: number; extras: Record<string, number> } = { uid: 0, extras: {} };
    w.__ca.act(g => {
      const c = mk(g, compile(spell));
      g.players[0].hand = [c];
      g.players[0].pool = extra?.pool ?? [];
      g.players[0].library = (extra?.library ?? []).map(s => mk(g, compile(s)));
      g.players[0].battlefield = (extra?.battlefield ?? []).map(s => mk(g, compile(s)));
      g.active = 0; g.step = 'main1'; g.awaiting = null; g.priority = 0; g.passes = 0;
      g.stack = []; g.pending = []; g.decision = null; g.choice = null; g.res = null; g.winner = null;
      g.players[0].landPlayed = false;
      ids.uid = c.uid;
      for (const c2 of g.players[0].battlefield) ids.extras[`${c2.id}:${c2.uid}`] = c2.uid;
    });
    return ids;
  }, { spell, extra });
}

async function passIfNeeded(page: Page) {
  if (await page.locator('.modal [data-ans], .modal [data-dialog], .modal [data-pick]').count()) return;
  const primary = page.locator('.primary');
  const text = await primary.innerText().catch(() => '');
  if (/Pass|Resolve|To combat/i.test(text)) await primary.click();
}

async function closeSheets(page: Page) {
  if (await page.locator('[data-back]').count()) await page.locator('[data-back]').first().tap();
}

async function tapPlayer(page: Page, pid = 1) {
  await closeSheets(page);
  const opp = page.locator(`.player.opp[data-player="${pid}"]`);
  if (await opp.count()) await opp.tap();
  else await page.locator(`[data-player="${pid}"]`).first().tap();
}

const island: CardSpec = { name: 'Island', type_line: 'Basic Land — Island', oracle_text: '({T}: Add {U}.)', mana_cost: '', colors: ['U'] };

test.describe('P4 action sheets', () => {
  test('kicker sheet uses unified chrome and can decline kicker', async ({ page }) => {
    await boot(page);
    const { uid } = await putHand(page, {
      name: 'Kick Test', type_line: 'Sorcery', mana_cost: '{U}', colors: ['U'],
      oracle_text: 'Kicker {2}\nDraw a card. If this spell was kicked, draw a card.',
    }, { pool: ['U', 'C', 'C'] });
    await page.locator(`[data-hand="${uid}"]`).tap();
    await expect(page.locator('.modal.choice.actionsheet [data-sheet]')).toBeVisible();
    await expect(page.locator('[data-ans="nokick"]')).toBeVisible();
    await page.locator('[data-ans="nokick"]').tap();
    await expect(page.locator('.stackview')).toBeVisible();
    await shot(page, 'p4-kicker');
  });

  test('X sheet then player target', async ({ page }) => {
    await boot(page);
    const { uid } = await putHand(page, {
      name: 'Blaze Test', type_line: 'Sorcery', mana_cost: '{X}{R}', colors: ['R'],
      oracle_text: 'Blaze Test deals X damage to target player.',
    }, { pool: ['R', 'C', 'C', 'C'] });
    await page.locator(`[data-hand="${uid}"]`).tap();
    await expect(page.locator('[data-dialog]').filter({ hasText: /choose X/i })).toBeVisible();
    await expect(page.locator('.modal.choice.actionsheet')).toBeVisible();
    await page.locator('[data-ans="confirm"]').tap();
    await tapPlayer(page);
    await expect(page.locator('.stackview')).toBeVisible();
    await shot(page, 'p4-x');
  });

  test('modes sheet', async ({ page }) => {
    await boot(page);
    const { uid } = await putHand(page, {
      name: 'Barbed Lightning', type_line: 'Instant', mana_cost: '{U}', colors: ['U'],
      oracle_text: 'Choose one —\n• Draw a card.\n• You gain 3 life.',
    }, { pool: ['U'] });
    await page.locator(`[data-hand="${uid}"]`).tap();
    await expect(page.locator('.modal.choice.actionsheet [data-mode]')).toHaveCount(2);
    await page.locator('[data-mode="0"]').tap();
    await page.locator('[data-ans="confirm"]').tap();
    await expect(page.locator('.stackview')).toBeVisible();
    await shot(page, 'p4-modes');
  });

  test('replicate sheet then player target', async ({ page }) => {
    await boot(page);
    const { uid } = await putHand(page, {
      name: 'CR Mind', type_line: 'Sorcery', mana_cost: '{U}', colors: ['U'],
      oracle_text: 'Replicate {U}\nTarget player loses 2 life.',
    }, { pool: ['U', 'U', 'U'] });
    await page.locator(`[data-hand="${uid}"]`).tap();
    await expect(page.locator('[data-dialog]').filter({ hasText: /replicate/i })).toBeVisible();
    await expect(page.locator('.modal.choice.actionsheet')).toBeVisible();
    await page.locator('[data-ans="confirm"]').tap();
    await tapPlayer(page);
    await expect(page.locator('.stackview')).toBeVisible();
    await shot(page, 'p4-replicate');
  });

  test('may uses a banner with yes/no hooks', async ({ page }) => {
    await boot(page);
    const { uid } = await putHand(page, {
      name: 'May Test', type_line: 'Sorcery', mana_cost: '{0}',
      oracle_text: 'You may draw a card.',
    });
    await page.locator(`[data-hand="${uid}"]`).tap();
    await passIfNeeded(page);
    await expect(page.locator('.modal.choice.maybanner [data-ans="yes"]')).toBeVisible({ timeout: 8_000 });
    await expect(page.locator('[data-ans="no"]')).toBeVisible();
    await page.locator('[data-ans="no"]').tap();
    await expect(page.locator('.modal')).toHaveCount(0);
    await shot(page, 'p4-may');
  });

  test('pick sheet (tutor)', async ({ page }) => {
    await boot(page);
    const { uid } = await putHand(page, {
      name: 'Demonic Tutor2', type_line: 'Sorcery', mana_cost: '{0}', colors: ['B'],
      oracle_text: 'Search your library for a card, put that card into your hand, then shuffle.',
    }, { library: [island] });
    await page.locator(`[data-hand="${uid}"]`).tap();
    await passIfNeeded(page);
    await expect(page.locator('.modal.choice.actionsheet [data-pick]')).toBeVisible({ timeout: 8_000 });
    await page.locator('[data-pick]').first().tap();
    await page.locator('[data-ans="confirm"]').tap();
    await expect(page.locator('.modal')).toHaveCount(0);
    await shot(page, 'p4-pick');
  });

  test('scry sheet', async ({ page }) => {
    await boot(page);
    const { uid } = await putHand(page, {
      name: 'Scry Test', type_line: 'Sorcery', mana_cost: '{0}', colors: ['U'],
      oracle_text: 'Scry 2.',
    }, { library: [island, island] });
    await page.locator(`[data-hand="${uid}"]`).tap();
    await passIfNeeded(page);
    await expect(page.locator('[data-dialog]').filter({ hasText: /Scry/i })).toBeVisible({ timeout: 8_000 });
    await expect(page.locator('.modal.choice.actionsheet')).toBeVisible();
    await page.locator('[data-ans="confirm"]').tap();
    await expect(page.locator('.modal')).toHaveCount(0);
    await shot(page, 'p4-scry');
  });

  test('player target still works from a sheet-backed cast', async ({ page }) => {
    await boot(page);
    const { uid } = await putHand(page, {
      name: 'Mind Burn', type_line: 'Sorcery', mana_cost: '{B}', colors: ['B'],
      oracle_text: 'Target player loses 2 life.',
    }, { pool: ['B'] });
    await page.locator(`[data-hand="${uid}"]`).tap();
    await tapPlayer(page);
    await expect(page.locator('.stackview')).toBeVisible();
    await shot(page, 'p4-player');
  });

  test('color choice uses the action sheet', async ({ page }) => {
    await boot(page);
    const { uid } = await putHand(page, {
      name: 'Color Chooser', type_line: 'Creature — Elemental', mana_cost: '{U}', colors: ['U'],
      oracle_text: 'As Color Chooser enters, choose a color.',
      power: '1', toughness: '1',
    }, { pool: ['U'] });
    await page.locator(`[data-hand="${uid}"]`).tap();
    await passIfNeeded(page);
    await expect(page.locator('.modal.choice.actionsheet [data-ans="U"]')).toBeVisible({ timeout: 8_000 });
    await page.locator('[data-ans="U"]').tap();
    await expect(page.locator('.modal')).toHaveCount(0);
    await shot(page, 'p4-color');
  });

  test('mana override prefers the chosen Island and leaves the rest untapped', async ({ page }) => {
    await boot(page);
    const lands = await page.evaluate(() => {
      const w = window as unknown as { __ca: { act: (f: (g: any) => void) => void; compile: (o: Record<string, unknown>) => string } };
      const island = w.__ca.compile({ name: 'Island', type_line: 'Basic Land — Island', oracle_text: '({T}: Add {U}.)', colors: [], color_identity: ['U'], mana_cost: '', keywords: [] });
      const mountain = w.__ca.compile({ name: 'Mountain', type_line: 'Basic Land — Mountain', oracle_text: '({T}: Add {R}.)', colors: [], color_identity: ['R'], mana_cost: '', keywords: [] });
      const opt = w.__ca.compile({ name: 'PP Opt', type_line: 'Instant', oracle_text: 'Draw a card.', colors: ['U'], color_identity: ['U'], mana_cost: '{U}', keywords: [] });
      const mk = (g: any, id: string) => ({ uid: g.nextUid++, id, owner: 0, tapped: false, sick: false, damage: 0, pp: 0, pt: 0 });
      const ids = { a: 0, b: 0, m: 0, sp: 0 };
      w.__ca.act(g => {
        const a = mk(g, island), b = mk(g, island), m = mk(g, mountain), sp = mk(g, opt);
        g.players[0].hand = [sp];
        g.players[0].battlefield = [a, b, m];
        g.players[0].pool = [];
        g.active = 0; g.step = 'main1'; g.awaiting = null; g.priority = 0; g.passes = 0;
        g.stack = []; g.pending = []; g.decision = null; g.choice = null; g.res = null; g.winner = null;
        ids.a = a.uid; ids.b = b.uid; ids.m = m.uid; ids.sp = sp.uid;
      });
      return ids;
    });
    await expect(page.locator('[data-pay-mana]')).toHaveAttribute('data-pay-mana', 'auto');
    await page.locator('[data-pay-mana]').tap();
    await expect(page.locator('[data-pay-mana]')).toHaveAttribute('data-pay-mana', 'choose');
    await page.locator(`[data-hand="${lands.sp}"]`).tap();
    await expect(page.locator('[data-dialog]').filter({ hasText: /pay mana/i })).toBeVisible();
    await expect(page.locator('.modal.choice.actionsheet [data-pay-group="land"]')).toBeVisible();
    await page.locator(`[data-pick="${lands.b}"]`).tap();
    await page.locator('[data-ans="confirm"]').tap();
    const taps = await page.evaluate(ids => {
      const g = (window as unknown as { __ca: { game: () => any } }).__ca.game();
      const of = (u: number) => !!g.players.flatMap((p: any) => p.battlefield).find((c: any) => c.uid === u)?.tapped;
      return { a: of(ids.a), b: of(ids.b), m: of(ids.m) };
    }, lands);
    expect(taps).toEqual({ a: false, b: true, m: false });
    await shot(page, 'p4-pay-mana');
  });
});
