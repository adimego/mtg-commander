import { expect, test, type Browser, type Page, type Locator } from '@playwright/test';

const DESKTOP: [number, number][] = [
  [1920, 1080],
  [1600, 900],
  [1440, 900],
  [1366, 768],
  [1280, 720],
  [1920, 800],
  [1440, 800],
  [1280, 800],
];

async function boot(page: Page) {
  await page.addInitScript(() => localStorage.setItem('ca_tips_seen', '1'));
  await page.goto('/?debug&fast');
  await page.locator('[data-deck="isperia"]').click();
  await page.locator('.startbar .big').click();
  await page.locator('.primary', { hasText: 'Keep hand' }).click();
  await page.waitForFunction(() => /To combat|End turn|Main phase/.test(document.body.innerText));
  const settings = page.locator('header .ghost', { hasText: 'Settings' });
  if (await settings.count()) {
    await settings.click();
    const hold = page.locator('[data-hold]');
    if (await hold.count()) await hold.check();
    await page.locator('.modal .x').click();
    await expect(page.locator('.modal')).toHaveCount(0);
  }
}

async function stageBoard(page: Page, o: { stuffed: boolean; withStack: boolean; handN: number; passage?: boolean }) {
  return page.evaluate(({ stuffed, withStack, handN, passage }) => {
    const w = window as unknown as { __ca: { act: (f: (g: any) => void) => void; compile: (spec: Record<string, unknown>) => string } };
    const ca = w.__ca;
    const land = ca.compile({ name: 'Island', type_line: 'Basic Land — Island', oracle_text: '{T}: Add {U}.', colors: [], color_identity: ['U'], mana_cost: '', keywords: [] });
    const bear = ca.compile({ name: 'Grizzly Bears', type_line: 'Creature — Bear', oracle_text: '', colors: ['G'], color_identity: ['G'], mana_cost: '{1}{G}', power: '2', toughness: '2', keywords: [] });
    const rock = ca.compile({ name: 'Sol Ring', type_line: 'Artifact', oracle_text: '{T}: Add {C}{C}.', colors: [], color_identity: [], mana_cost: '{1}', keywords: [] });
    const ench = ca.compile({ name: 'Rhystic Study', type_line: 'Enchantment', oracle_text: 'Whenever an opponent casts a spell, you may draw a card unless that player pays {1}.', colors: ['U'], color_identity: ['U'], mana_cost: '{2}{U}', keywords: [] });
    const shock = ca.compile({ name: 'Shock', type_line: 'Instant', oracle_text: 'Shock deals 2 damage to any target.', colors: ['R'], color_identity: ['R'], mana_cost: '{R}', keywords: [] });
    const fetchTxt = '{T}, Sacrifice Fabled Passage: Search your library for a basic land card, put it onto the battlefield tapped, then shuffle. Then if you control four or more lands, untap that land.';
    const fetch = passage ? ca.compile({ name: 'Fabled Passage', type_line: 'Land', oracle_text: fetchTxt, colors: [], color_identity: [], mana_cost: '', keywords: [] }) : null;
    const ids = { fetch: 0 };
    ca.act(g => {
      const mk = (id: string, owner: number) => ({ uid: g.nextUid++, id, owner, tapped: false, sick: false, damage: 0, pp: 0, pt: 0 });
      const nLand = stuffed ? 8 : 4;
      const nBear = stuffed ? 6 : 2;
      const nRock = stuffed ? 8 : 4;
      const nEnch = stuffed ? 3 : 1;
      for (const p of g.players) {
        const lands = Array.from({ length: nLand }, () => mk(land, p.id));
        if (passage && fetch && p.id === 0) {
          const f = mk(fetch, 0);
          lands.push(f);
          ids.fetch = f.uid;
        }
        p.battlefield = [
          ...Array.from({ length: nBear }, () => mk(bear, p.id)),
          ...Array.from({ length: nRock }, () => mk(rock, p.id)),
          ...Array.from({ length: nEnch }, () => mk(ench, p.id)),
          ...lands,
        ];
        if (p.id === 0) p.hand = Array.from({ length: handN }, () => mk(shock, 0));
      }
      g.active = 0; g.step = 'main1'; g.awaiting = null; g.priority = 0; g.passes = 0;
      g.pending = []; g.decision = null; g.choice = null; g.res = null; g.winner = null;
      if (withStack) {
        const src = g.players[0].hand[0];
        g.stack = [0, 1, 2].map(i => ({
          id: 1000 + i, kind: 'spell', controller: 0, sourceId: shock, sourceUid: src ? src.uid : 1,
          card: src, effects: [], label: 'Shock',
        }));
      } else {
        g.stack = [];
      }
    });
    return ids;
  }, o);
}

async function stageCrowdedLands(page: Page, withStack: boolean) {
  await page.evaluate((withStack) => {
    const w = window as unknown as { __ca: { act: (f: (g: any) => void) => void; compile: (spec: Record<string, unknown>) => string } };
    const ca = w.__ca;
    const mkSpec = (name: string, type_line: string, oracle_text: string, ci: string[] = []) =>
      ca.compile({ name, type_line, oracle_text, colors: [], color_identity: ci, mana_cost: '', keywords: [] });
    const island = mkSpec('Island', 'Basic Land — Island', '{T}: Add {U}.', ['U']);
    const plains = mkSpec('Plains', 'Basic Land — Plains', '{T}: Add {W}.', ['W']);
    const passage = mkSpec('Fabled Passage', 'Land', '{T}, Sacrifice Fabled Passage: Search your library for a basic land card, put it onto the battlefield tapped, then shuffle. Then if you control four or more lands, untap that land.');
    const wilds = mkSpec('Evolving Wilds', 'Land', '{T}, Sacrifice Evolving Wilds: Search your library for a basic land card, put it onto the battlefield tapped, then shuffle.');
    const myriad = mkSpec('Myriad Landscape', 'Land', '{T}: Add {C}.\n{2}, {T}, Sacrifice Myriad Landscape: Search your library for two basic land cards that share a land type, put them onto the battlefield tapped, then shuffle.');
    const castle = mkSpec('Castle Ardenvale', 'Land', 'Castle Ardenvale enters the battlefield tapped unless you control a Plains.\n{T}: Add {W}.\n{2}{W}{W}, {T}: Create a 1/1 white Human creature token.', ['W']);
    const war = mkSpec('War Room', 'Land', '{T}: Add {C}.\n{3}, {T}, Pay 1 life: Draw a card.');
    const bastion = mkSpec("Karn's Bastion", 'Land', '{T}: Add {C}.\n{4}, {T}: Proliferate. (Choose any number of permanents and/or players, then give each another counter of each kind already there.)');
    const bear = ca.compile({ name: 'Grizzly Bears', type_line: 'Creature — Bear', oracle_text: '', colors: ['G'], color_identity: ['G'], mana_cost: '{1}{G}', power: '2', toughness: '2', keywords: [] });
    const rock = ca.compile({ name: 'Sol Ring', type_line: 'Artifact', oracle_text: '{T}: Add {C}{C}.', colors: [], color_identity: [], mana_cost: '{1}', keywords: [] });
    const shock = ca.compile({ name: 'Shock', type_line: 'Instant', oracle_text: 'Shock deals 2 damage to any target.', colors: ['R'], color_identity: ['R'], mana_cost: '{R}', keywords: [] });
    const specials = [passage, wilds, myriad, castle, war, bastion];
    ca.act(g => {
      const mk = (id: string, owner: number) => ({ uid: g.nextUid++, id, owner, tapped: false, sick: false, damage: 0, pp: 0, pt: 0 });
      for (const p of g.players) {
        const lands = p.id === 0
          ? [...Array.from({ length: 4 }, () => mk(island, 0)), ...Array.from({ length: 4 }, () => mk(plains, 0)), ...specials.map(id => mk(id, 0))]
          : Array.from({ length: 4 }, () => mk(island, p.id));
        p.battlefield = [
          ...Array.from({ length: 3 }, () => mk(bear, p.id)),
          ...Array.from({ length: 2 }, () => mk(rock, p.id)),
          ...lands,
        ];
        if (p.id === 0) p.hand = Array.from({ length: 7 }, () => mk(shock, 0));
      }
      g.active = 0; g.step = 'main1'; g.awaiting = null; g.priority = 0; g.passes = 0;
      g.pending = []; g.decision = null; g.choice = null; g.res = null; g.winner = null;
      if (withStack) {
        const src = g.players[0].hand[0];
        g.stack = [0, 1, 2].map(i => ({
          id: 1000 + i, kind: 'spell', controller: 0, sourceId: shock, sourceUid: src ? src.uid : 1,
          card: src, effects: [], label: 'Shock',
        }));
      } else {
        g.stack = [];
      }
    });
  }, withStack);
}

async function stageDecision(page: Page, kind: 'scry' | 'surveil' | 'orderTop' | 'pick') {
  await page.evaluate((kind) => {
    const w = window as unknown as { __ca: { act: (f: (g: any) => void) => void; compile: (spec: Record<string, unknown>) => string } };
    const shock = w.__ca.compile({ name: 'Shock', type_line: 'Instant', oracle_text: 'Shock deals 2 damage to any target.', colors: ['R'], color_identity: ['R'], mana_cost: '{R}', keywords: [] });
    const bear = w.__ca.compile({ name: 'Grizzly Bears', type_line: 'Creature — Bear', oracle_text: '', colors: ['G'], color_identity: ['G'], mana_cost: '{1}{G}', power: '2', toughness: '2', keywords: [] });
    w.__ca.act(g => {
      const mk = (id: string) => ({ uid: g.nextUid++, id, owner: 0, tapped: false, sick: false, damage: 0, pp: 0, pt: 0 });
      const cards = [mk(shock), mk(bear)];
      g.active = 0; g.step = 'main1'; g.priority = 0; g.passes = 0;
      g.stack = []; g.pending = []; g.choice = null; g.res = null; g.winner = null; g.awaiting = null;
      if (kind === 'scry') g.decision = { key: 't-scry', pid: 0, kind: 'scry', mode: 'scry', cards, text: 'Scry 2.' };
      else if (kind === 'surveil') g.decision = { key: 't-surv', pid: 0, kind: 'scry', mode: 'surveil', cards, text: 'Surveil 2.' };
      else if (kind === 'orderTop') g.decision = { key: 't-top', pid: 0, kind: 'orderTop', cards, text: 'Put these cards on top of your library.' };
      else g.decision = { key: 't-pick', pid: 0, kind: 'pick', cards, min: 1, max: 1, zone: 'library', text: 'Choose a card.' };
    });
  }, kind);
}

type Box = { l: number; t: number; r: number; b: number; w: number; h: number };

function overlapArea(a: Box, b: Box) {
  const ix = Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l));
  const iy = Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));
  return ix * iy;
}

async function visibleBox(el: Locator): Promise<Box | null> {
  return el.evaluate((node) => {
    const raw = (node as HTMLElement).getBoundingClientRect();
    if (raw.width < 0.5 && raw.height < 0.5) return null;
    let l = raw.left, t = raw.top, r = raw.right, b = raw.bottom;
    let cur = (node as HTMLElement).parentElement;
    while (cur && cur !== document.documentElement) {
      const s = getComputedStyle(cur);
      const clip = /hidden|clip/.test(s.overflowX) || /hidden|clip/.test(s.overflowY) || /hidden|clip/.test(s.overflow)
        || /auto|scroll/.test(s.overflowX) || /auto|scroll/.test(s.overflowY);
      if (clip) {
        const cr = cur.getBoundingClientRect();
        l = Math.max(l, cr.left);
        t = Math.max(t, cr.top);
        r = Math.min(r, cr.right);
        b = Math.min(b, cr.bottom);
      }
      cur = cur.parentElement;
    }
    l = Math.max(l, 0);
    t = Math.max(t, 0);
    r = Math.min(r, window.innerWidth);
    b = Math.min(b, window.innerHeight);
    const w = r - l, h = b - t;
    if (w < 0.5 || h < 0.5) return { l, t, r, b, w: 0, h: 0 };
    return { l, t, r, b, w, h };
  });
}

async function boxOf(el: Locator): Promise<Box | null> {
  const b = await el.boundingBox();
  if (!b) return null;
  return { l: b.x, t: b.y, r: b.x + b.width, b: b.y + b.height, w: b.width, h: b.height };
}

async function assertNoOverlap(page: Page, label: string) {
  const compact = await page.locator('html.compact').count();
  const overlays: { name: string; box: Box }[] = [];
  for (const sel of ['.stackview', '.prompt', '.centercol', '.actionbar']) {
    const loc = page.locator(sel).first();
    if (!(await loc.count())) continue;
    const b = await visibleBox(loc);
    if (b && b.w > 0 && b.h > 0) overlays.push({ name: sel, box: b });
  }
  const buttons: { name: string; box: Box }[] = [];
  for (const btn of await page.locator('.actionbar button').all()) {
    const b = await visibleBox(btn);
    const name = ((await btn.innerText()).replace(/\s+/g, ' ').trim()) || 'button';
    if (b && b.w > 0 && b.h > 0) buttons.push({ name, box: b });
  }

  const hits: string[] = [];
  const check = (name: string, box: Box | null, against: { name: string; box: Box }[], min = 40) => {
    if (!box || box.w <= 0 || box.h <= 0) return;
    for (const o of against) {
      const ix = Math.max(0, Math.min(box.r, o.box.r) - Math.max(box.l, o.box.l));
      const iy = Math.max(0, Math.min(box.b, o.box.b) - Math.max(box.t, o.box.t));
      const area = ix * iy;
      if (area >= min && ix >= 3 && iy >= 3) hits.push(`${name} overlaps ${o.name} by ${Math.round(area)}px (${ix.toFixed(1)}x${iy.toFixed(1)}) (${label})`);
    }
  };

  if (!compact) {
    for (const seat of ['left', 'top', 'right']) {
      const root = page.locator(`.player.opp[data-seat="${seat}"]`);
      if (!(await root.count())) continue;
      for (const [zone, sel] of [['creatures', '.crow .slot'], ['artifacts/enchantments', '.nrow .slot'], ['lands', '.lands .landchip'], ['command', '.cmdzone']] as const) {
        const cards = root.locator(sel);
        const n = await cards.count();
        for (let i = 0; i < n; i++) {
          const card = cards.nth(i);
          await card.scrollIntoViewIfNeeded().catch(() => {});
          const vis = await visibleBox(card);
          const raw = await boxOf(card);
          if (raw && raw.h > 4) {
            const visH = vis?.h ?? 0;
            if (visH < raw.h * 0.8 - 1) {
              hits.push(`${seat} ${zone}[${i}] is clipped to ${visH.toFixed(1)}px of ${raw.h.toFixed(1)}px (${label})`);
            }
          }
          check(`AI ${seat} ${zone}[${i}]`, vis, overlays.filter(o => o.name !== '.centercol' || zone !== 'command'));
        }
      }
    }
    // visible hand faces vs action bar buttons (intersect the face with the viewport)
    const faces = page.locator('.hand .hinner');
    const fn = await faces.count();
    for (let i = 0; i < fn; i++) {
      const vis = await visibleBox(faces.nth(i));
      check(`hand face ${i}`, vis, buttons, 20);
      check(`hand face ${i}`, vis, overlays.filter(o => o.name === '.actionbar' || o.name === '.stackview'), 20);
    }
  } else {
    const hand = await visibleBox(page.locator('.hand').first());
    check('hand', hand, buttons, 20);
    const stack = overlays.find(o => o.name === '.stackview');
    if (stack && hand) {
      const area = overlapArea(hand, stack.box);
      if (area >= 20) hits.push(`hand overlaps stack by ${Math.round(area)}px (${label})`);
    }
  }

  expect(hits, hits.join('\n')).toEqual([]);
}

async function assertActionBarClear(page: Page, label: string) {
  const buttons: { name: string; box: Box }[] = [];
  for (const btn of await page.locator('.actionbar button').all()) {
    const b = await visibleBox(btn);
    const name = ((await btn.innerText()).replace(/\s+/g, ' ').trim()) || 'button';
    if (b && b.w > 0 && b.h > 0) buttons.push({ name, box: b });
  }
  expect(buttons.length, `no action-bar buttons visible (${label})`).toBeGreaterThan(0);

  const targets: { name: string; box: Box }[] = [];
  const add = async (name: string, loc: Locator) => {
    const n = await loc.count();
    for (let i = 0; i < n; i++) {
      const vis = await visibleBox(loc.nth(i));
      if (vis && vis.w > 0 && vis.h > 0) targets.push({ name: n > 1 ? `${name}[${i}]` : name, box: vis });
    }
  };
  await add('land chip', page.locator('.player.me .lands .landchip, [data-glance="0"] [data-group="lands"] .gtile, [data-glance="0"] [data-group="lands"] button'));
  await add('activate', page.locator('.player.me .lands .landabs button'));
  await add('hand face', page.locator('.hand .hinner'));
  for (const seat of ['left', 'top', 'right']) {
    await add(`${seat} seat`, page.locator(`.player.opp[data-seat="${seat}"]`));
  }
  await add('stack', page.locator('.stackview'));
  await add('prompt', page.locator('.prompt span, .prompt'));

  const hits: string[] = [];
  for (const btn of buttons) {
    for (const t of targets) {
      const ix = Math.max(0, Math.min(btn.box.r, t.box.r) - Math.max(btn.box.l, t.box.l));
      const iy = Math.max(0, Math.min(btn.box.b, t.box.b) - Math.max(btn.box.t, t.box.t));
      const area = ix * iy;
      if (area >= 20 && ix >= 3 && iy >= 3) {
        hits.push(`${btn.name} overlaps ${t.name} by ${Math.round(area)}px (${ix.toFixed(1)}x${iy.toFixed(1)}) (${label})`);
      }
    }
  }
  expect(hits, hits.join('\n')).toEqual([]);
}

async function runDesktop(browser: Browser, size: [number, number], scenario: 'modest' | 'stuffed-stack') {
  const [w, h] = size;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: false });
  const page = await ctx.newPage();
  try {
    await boot(page);
    await expect(page.locator('html.compact')).toHaveCount(0);
    await stageBoard(page, {
      stuffed: scenario === 'stuffed-stack',
      withStack: scenario === 'stuffed-stack',
      handN: 7,
    });
    await page.waitForTimeout(80);
    if (scenario === 'stuffed-stack') await expect(page.locator('.stackview')).toBeVisible();
    await assertNoOverlap(page, `${w}x${h} ${scenario}`);
  } finally {
    await ctx.close();
  }
}

test.describe('desktop table overlap', () => {
  for (const size of DESKTOP) {
    test(`no zone or hand overlap at ${size[0]}x${size[1]} (modest and stacked)`, async ({ browser }) => {
      await runDesktop(browser, size, 'modest');
      await runDesktop(browser, size, 'stuffed-stack');
    });
  }
});

test.describe('desktop action bar on a crowded land row', () => {
  for (const size of DESKTOP) {
    test(`bar stays off lands, hand, seats, stack and prompt at ${size[0]}x${size[1]}`, async ({ browser }) => {
      const [w, h] = size;
      for (const withStack of [false, true]) {
        const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: false });
        const page = await ctx.newPage();
        try {
          await boot(page);
          await expect(page.locator('html.compact')).toHaveCount(0);
          await stageCrowdedLands(page, withStack);
          await page.waitForTimeout(80);
          if (withStack) await expect(page.locator('.stackview')).toBeVisible();
          await expect(page.locator('.actionbar button').first()).toBeVisible();
          await assertActionBarClear(page, `${w}x${h} crowded${withStack ? '+stack' : ''}`);
        } finally {
          await ctx.close();
        }
      }
    });
  }
});

test('iPhone layout keeps the hand off the action bar and stack', async ({ page }) => {
  await boot(page);
  await expect(page.locator('html.compact')).toHaveCount(1);
  await stageBoard(page, { stuffed: false, withStack: false, handN: 7 });
  await assertNoOverlap(page, 'iphone modest');
  await stageBoard(page, { stuffed: false, withStack: true, handN: 7 });
  await expect(page.locator('.stackview')).toBeVisible();
  const head = page.locator('button.stackhead');
  if (await head.count() && await head.getAttribute('aria-expanded') === 'false') await head.tap();
  await assertNoOverlap(page, 'iphone stacked');
  await stageCrowdedLands(page, false);
  await assertActionBarClear(page, 'iphone crowded lands');
});

test('Duo layouts keep the hand off the action bar and stack', async ({ browser }) => {
  for (const size of [[1000, 500], [852, 393]] as [number, number][]) {
    const ctx = await browser.newContext({ viewport: { width: size[0], height: size[1] }, hasTouch: true });
    const page = await ctx.newPage();
    try {
      await boot(page);
      await expect(page.locator('html.compact.wide')).toHaveCount(1);
      await stageBoard(page, { stuffed: false, withStack: false, handN: 7 });
      await assertNoOverlap(page, `duo ${size[0]}x${size[1]} modest`);
      await stageBoard(page, { stuffed: false, withStack: true, handN: 7 });
      await expect(page.locator('.stackview')).toBeVisible();
      const head = page.locator('button.stackhead');
      if (await head.count() && await head.getAttribute('aria-expanded') === 'false') await head.tap();
      await assertNoOverlap(page, `duo ${size[0]}x${size[1]} stacked`);
      await stageCrowdedLands(page, false);
      await assertActionBarClear(page, `duo ${size[0]}x${size[1]} crowded lands`);
    } finally {
      await ctx.close();
    }
  }
});

test('land chips show typeline and a short activate label, not the oracle text', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, hasTouch: false });
  const page = await ctx.newPage();
  try {
    await boot(page);
    const ids = await stageBoard(page, { stuffed: false, withStack: false, handN: 7, passage: true });
    const chip = page.locator(`.player.me [data-land][data-uid="${ids.fetch}"]`);
    await expect(chip).toHaveCount(1);
    await expect(chip.locator('[data-land-type]')).toHaveText('Land');
    await expect(chip).toContainText('Fabled Passage');
    const body = (await chip.innerText()).replace(/\s+/g, ' ');
    expect(body).not.toMatch(/Search your library for a basic land card/i);
    const ab = chip.locator('.landabs button');
    if (await ab.count()) {
      await expect(ab.first()).toHaveText(/Activate/i);
      await expect(ab.first()).toHaveAttribute('title', /Search your library/i);
    }
    await chip.evaluate(el => {
      el.dispatchEvent(new MouseEvent('mouseover', { bubbles: true, cancelable: true, view: window, composed: true }));
    });
    await expect(page.locator('aside .preview .pvname')).toContainText('Fabled Passage');
  } finally {
    await ctx.close();
  }
});

test('desktop choice dialogs leave the sidebar preview visible', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, hasTouch: false });
  const page = await ctx.newPage();
  try {
    await boot(page);
    for (const kind of ['surveil', 'scry', 'orderTop', 'pick'] as const) {
      await stageDecision(page, kind);
      const modal = page.locator('.modal.choice').first();
      await expect(modal).toBeVisible();
      const card = page.locator('.modal.choice [data-pick]').first();
      await expect(card).toBeVisible();
      await card.hover();
      const preview = page.locator('aside .preview');
      await expect(preview.locator('.pvname')).toBeVisible();
      const name = (await preview.locator('.pvname').innerText()).trim();
      expect(name.length, `${kind} preview stayed empty`).toBeGreaterThan(0);
      const covered = await page.evaluate(() => {
        const pv = document.querySelector('aside .preview, aside .pvcard, aside .pvname') as HTMLElement | null;
        if (!pv) return 'no-preview';
        const r = pv.getBoundingClientRect();
        const x = r.left + Math.min(24, r.width / 2);
        const y = r.top + Math.min(24, r.height / 2);
        const hit = document.elementFromPoint(x, y);
        if (!hit) return 'no-hit';
        if (hit.closest('aside')) return null;
        if (hit.closest('.modal')) return 'modal-covers-preview';
        return `covered-by:${hit.tagName}.${(hit as HTMLElement).className}`.slice(0, 80);
      });
      expect(covered, `${kind}: ${covered}`).toBeNull();
      // dismiss via confirming or clicking a keep-all control so the next kind can open
      await page.evaluate(() => {
        const w = window as unknown as { __ca: { act: (f: (g: any) => void) => void } };
        w.__ca.act(g => { g.decision = null; });
      });
      await expect(page.locator('.modal.choice')).toHaveCount(0);
    }
  } finally {
    await ctx.close();
  }
});
