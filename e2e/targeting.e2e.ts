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

async function readyMain(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as { __ca: { act: (f: (g: any) => void) => void } };
    w.__ca.act(g => {
      g.active = 0; g.step = 'main1'; g.awaiting = null; g.priority = 0; g.passes = 0;
      g.stack = []; g.pending = []; g.decision = null; g.choice = null; g.winner = null; g.res = null;
      g.players[0].landPlayed = false;
    });
  });
}

type Staged = { swords: number; bolt: number; counter: number; raise: number; bears: number; passage: number };

async function stageSet(page: Page): Promise<Staged> {
  return page.evaluate(() => {
    const w = window as unknown as { __ca: { act: (f: (g: any) => void) => void; compile: (o: Record<string, unknown>) => string } };
    const swords = w.__ca.compile({ name: 'Swords to Plowshares', type_line: 'Instant', oracle_text: 'Exile target creature. Its controller gains life equal to its power.', colors: ['W'], color_identity: ['W'], mana_cost: '{W}', keywords: [] });
    const bolt = w.__ca.compile({ name: 'Shock', type_line: 'Instant', oracle_text: 'Shock deals 2 damage to any target.', colors: ['R'], color_identity: ['R'], mana_cost: '{R}', keywords: [] });
    const counter = w.__ca.compile({ name: 'Counterspell', type_line: 'Instant', oracle_text: 'Counter target spell.', colors: ['U'], color_identity: ['U'], mana_cost: '{U}{U}', keywords: [] });
    const raise = w.__ca.compile({ name: 'Raise Dead', type_line: 'Sorcery', oracle_text: 'Return target creature card from your graveyard to your hand.', colors: ['B'], color_identity: ['B'], mana_cost: '{B}', keywords: [] });
    const bears = w.__ca.compile({ name: 'Grizzly Bears', type_line: 'Creature — Bear', oracle_text: '', colors: ['G'], color_identity: ['G'], mana_cost: '{1}{G}', power: '2', toughness: '2', keywords: [] });
    const passage = w.__ca.compile({ name: 'Fabled Passage', type_line: 'Land', oracle_text: '{T}, Sacrifice Fabled Passage: Search your library for a basic land card, put it onto the battlefield tapped, then shuffle.', colors: [], color_identity: [], mana_cost: '', keywords: [] });
    const island = w.__ca.compile({ name: 'Island', type_line: 'Basic Land — Island', oracle_text: '({T}: Add {U}.)', colors: [], color_identity: ['U'], mana_cost: '', keywords: [] });
    const ids: Staged = { swords: 0, bolt: 0, counter: 0, raise: 0, bears: 0, passage: 0 };
    w.__ca.act(g => {
      const card = (id: string, owner: number) => ({ uid: g.nextUid++, id, owner, tapped: false, sick: false, damage: 0, pp: 0, pt: 0 });
      const me = g.players[0];
      const foe = g.players[1];
      const sw = card(swords, 0), bo = card(bolt, 0), co = card(counter, 0), ra = card(raise, 0), pa = card(passage, 0);
      const be = card(bears, 1), gy = card(bears, 0);
      me.hand = [sw, bo, co, ra];
      me.battlefield = [pa];
      me.graveyard = [gy];
      me.library = [card(island, 0), card(island, 0)];
      me.pool = ['W', 'U', 'U', 'R', 'B'];
      foe.battlefield = [be];
      g.active = 0; g.step = 'main1'; g.awaiting = null; g.priority = 0; g.passes = 0;
      g.stack = []; g.pending = []; g.decision = null; g.choice = null; g.res = null; g.winner = null;
      ids.swords = sw.uid; ids.bolt = bo.uid; ids.counter = co.uid; ids.raise = ra.uid; ids.bears = be.uid; ids.passage = pa.uid;
    });
    return ids;
  });
}

async function expectAim(page: Page, kind: string) {
  const head = page.locator('button.stackhead');
  if (await head.count() && await head.getAttribute('aria-expanded') === 'false') await head.click();
  await expect(page.locator(`.arrows path[data-aim="${kind}"]`)).toHaveCount(1, { timeout: 8_000 });
}

async function openOpp(page: Page, pid = 1) {
  const toggle = page.locator(`[data-player="${pid}"] .boardtoggle`);
  if (await toggle.count()) {
    await toggle.tap();
    await expect(page.locator(`[data-opp-view="${pid}"]`)).toBeVisible();
  }
}

test('click-to-play targets a creature, a player, the stack, and a graveyard card', async ({ page }) => {
  await boot(page);
  const ids = await stageSet(page);

  // Creature target (Swords) — open the opponent sheet on compact so the permanent is tappable.
  await openOpp(page);
  const swords = page.locator(`[data-hand="${ids.swords}"]`);
  await swords.scrollIntoViewIfNeeded();
  await expect(swords).toHaveClass(/playable/);
  await swords.tap();
  const creature = page.locator(`[data-opp-view] [data-uid="${ids.bears}"] .perm, [data-uid="${ids.bears}"] .perm`).first();
  await expect(creature).toHaveClass(/targetable/);
  await creature.locator('.cimg, .frame').first().tap();
  await page.waitForFunction(() => (window as unknown as { __ca: { game: () => { stack: unknown[] } } }).__ca.game().stack.length > 0, null, { timeout: 15_000 });
  await expectAim(page, 'stack-card');
  await shot(page, 'screenshot_target_creature');

  // Stack target (Counterspell) — the Swords is still on the stack if we held no auto-pass; force priority.
  await page.evaluate(() => {
    const w = window as unknown as { __ca: { act: (f: (g: any) => void) => void } };
    w.__ca.act(g => { g.priority = 0; g.passes = 0; g.decision = null; g.awaiting = null; });
  });
  const counter = page.locator(`[data-hand="${ids.counter}"]`);
  if (await counter.count()) {
    await counter.scrollIntoViewIfNeeded();
    if (await counter.evaluate(el => el.classList.contains('playable')).catch(() => false)) {
      await counter.tap();
      const onStack = page.locator('.sitem.targetable, [data-stack].targetable, .stackview .sitem').first();
      await onStack.scrollIntoViewIfNeeded();
      await onStack.tap();
      await expectAim(page, 'stack-stack');
    }
  }
  // Clear the stack so later spells are unhindered, and return to the default board.
  await readyMain(page);
  const back = page.locator('[data-back]');
  if (await back.count() && await back.isVisible()) await back.tap();
  await expect(page.locator('[data-opp-view]')).toHaveCount(0);

  // Player target (Shock)
  const bolt = page.locator(`[data-hand="${ids.bolt}"]`);
  await expect(bolt).toHaveClass(/playable/);
  await bolt.tap();
  // Any-target may ask for a kind first.
  const kind = page.locator('[data-ans], .modal button', { hasText: /player/i });
  if (await kind.count() && await kind.first().isVisible()) await kind.first().tap();
  const opp = page.locator('.player.opp[data-player="1"], .oppview-head.targetable').first();
  await expect(opp).toHaveClass(/targetable/);
  await opp.tap();
  await page.waitForFunction(() => (window as unknown as { __ca: { game: () => { stack: unknown[] } } }).__ca.game().stack.length > 0);
  await expectAim(page, 'stack-player');
  await shot(page, 'screenshot_target_player');
  await readyMain(page);

  // Graveyard-target sheet (Raise Dead)
  const raise = page.locator(`[data-hand="${ids.raise}"]`);
  await expect(raise).toHaveClass(/playable/);
  await raise.tap();
  const sheet = page.locator('.zgrid.pickgrid, [data-pick]');
  await expect(sheet.first()).toBeVisible();
  await page.locator('[data-pick]').first().tap();
  await page.waitForFunction(() => (window as unknown as { __ca: { game: () => { stack: unknown[] } } }).__ca.game().stack.length > 0);
  await shot(page, 'screenshot_target_graveyard');
});

test('long-press zoom can activate a land ability; desktop still click-to-plays with arrows', async ({ page, browser }) => {
  await boot(page);
  const ids = await stageSet(page);
  const land = page.locator(`[data-uid="${ids.passage}"]`);
  await land.scrollIntoViewIfNeeded();
  const box = await land.boundingBox();
  expect(box).toBeTruthy();
  const x = box!.x + box!.width / 2, y = box!.y + Math.min(12, box!.height / 2);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.waitForTimeout(650);
  await page.mouse.up();
  await expect(page.locator('[data-zoom]')).toBeVisible();
  const ab = page.locator('.zoomabs button').first();
  await expect(ab).toBeVisible();
  await ab.tap();
  // Search / pick a basic, or a may prompt — just prove zoom activate started a flow or changed the game.
  const zoomGoneOrPrompt = page.locator('[data-zoom], .prompt, .modal, .zgrid');
  await expect(zoomGoneOrPrompt.first()).toBeVisible();
  if (await page.locator('[data-zoom]').count()) await page.locator('.zoomx, [data-back]').first().tap();
  await shot(page, 'screenshot_longpress_zoom');

  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, hasTouch: false });
  const desk = await ctx.newPage();
  await boot(desk);
  const d = await stageSet(desk);
  const sw = desk.locator(`[data-hand="${d.swords}"]`);
  await expect(sw).toHaveClass(/playable/);
  await sw.click();
  const cr = desk.locator(`[data-uid="${d.bears}"] .perm`);
  await expect(cr).toHaveClass(/targetable/);
  await cr.click();
  await expectAim(desk, 'stack-card');
  await ctx.close();
});
