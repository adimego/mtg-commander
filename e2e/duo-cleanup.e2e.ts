import { expect, test, type Page } from '@playwright/test';

async function boot(page: Page) {
  await page.addInitScript(() => localStorage.setItem('ca_tips_seen', '1'));
  await page.goto('/?debug&fast');
  await page.locator('[data-deck="isperia"]').click();
  await page.locator('.startbar .big').click();
  await page.locator('.primary', { hasText: 'Keep hand' }).click();
  await page.waitForFunction(() => /End turn|To combat|Main phase|Pass/.test(document.body.innerText));
}

async function stage(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as { __ca: { act: (f: (g: any) => void) => void; compile: (spec: Record<string, unknown>) => string } };
    const ca = w.__ca;
    const mountain = ca.compile({ name: 'Mountain', type_line: 'Basic Land — Mountain', oracle_text: '{T}: Add {R}.', colors: [], color_identity: ['R'], mana_cost: '', keywords: [] });
    const goblin = ca.compile({ name: 'Goblin Token', type_line: 'Creature — Goblin', oracle_text: '', colors: ['R'], color_identity: ['R'], mana_cost: '', power: '1', toughness: '1', keywords: [] });
    const shock = ca.compile({ name: 'Shock', type_line: 'Instant', oracle_text: 'Shock deals 2 damage to any target.', colors: ['R'], color_identity: ['R'], mana_cost: '{R}', keywords: [] });
    const triton = ca.compile({ name: 'Mire Triton', type_line: 'Creature — Merfolk', oracle_text: '', colors: ['B'], color_identity: ['B'], mana_cost: '{1}{B}', power: '2', toughness: '1', keywords: [] });
    ca.act(g => {
      const mk = (id: string, owner: number, tapped = false) => ({ uid: g.nextUid++, id, owner, tapped, sick: false, damage: 0, pp: 0, pt: 0 });
      const me = g.players[0];
      const cmd = me.command[0];
      if (cmd) {
        me.command = me.command.filter((c: { uid: number }) => c.uid !== cmd.uid);
        cmd.tapped = false;
        cmd.sick = false;
        me.battlefield.push(cmd);
      }
      me.battlefield.push(mk(goblin, 0, true), mk(mountain, 0), mk(mountain, 0));
      g.players[1].battlefield.push(mk(triton, 1, true));
      me.hand = Array.from({ length: 4 }, () => mk(shock, 0));
      const src = mk(shock, 3);
      g.stack = [{ id: 9001, kind: 'spell', controller: 3, sourceId: shock, sourceUid: src.uid, card: src, effects: [], label: 'Shock' }];
      g.active = 3;
      g.step = 'main1';
      g.awaiting = null;
      g.priority = 0;
      g.passes = 0;
      g.pending = [];
      g.decision = null;
      g.choice = null;
      g.res = null;
      g.winner = null;
    });
  });
  await expect(page.locator('.stackview')).toBeVisible();
  await expect(page.locator('.sitem')).toHaveCount(1);
}

async function layoutCheck(page: Page) {
  await expect(page.locator('html')).toHaveClass(/wide/);
  await expect(page.locator('.stackview')).toHaveAttribute('data-stack-open', '1');
  await expect(page.locator('[data-back]')).toHaveCount(0);
  await expect(page.locator('header .logo')).toHaveText('Commander Arena');

  const report = await page.evaluate(() => {
    const box = (el: Element | null) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y, w: r.width, h: r.height };
    };
    const overlap = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) => {
      const x = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
      const y = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
      return x * y;
    };
    const stack = document.querySelector('.stackview') as HTMLElement | null;
    const items = [...document.querySelectorAll('.stackview .sitem')];
    const hand = document.querySelector('.hand');
    const me = document.querySelector('.player.me');
    const bar = document.querySelector('.phasebar') as HTMLElement | null;
    const chips = [...document.querySelectorAll('.phasebar .ph')];
    const body = document.querySelector('.player.me .glance-body') as HTMLElement | null;
    const tiles = [...document.querySelectorAll('.player.me .gtile, .player.me .gland')];
    const stackBox = box(stack);
    const clipTo = (inner: { x: number; y: number; w: number; h: number }, clip: { x: number; y: number; w: number; h: number }) => {
      const x = Math.max(inner.x, clip.x);
      const y = Math.max(inner.y, clip.y);
      const r = Math.min(inner.x + inner.w, clip.x + clip.w);
      const b = Math.min(inner.y + inner.h, clip.y + clip.h);
      if (r <= x + 0.5 || b <= y + 0.5) return null;
      return { x, y, w: r - x, h: b - y };
    };
    const leaks: { how: string; area: number }[] = [];
    if (stackBox) {
      for (const it of items) {
        const visible = clipTo(box(it)!, stackBox);
        if (!visible) continue;
        const handBox = box(hand);
        const meBox = box(me);
        if (handBox) {
          const a = overlap(visible, handBox);
          if (a > 2) leaks.push({ how: 'item-hand', area: a });
        }
        if (meBox) {
          const a = overlap(visible, meBox);
          if (a > 2) leaks.push({ how: 'item-me', area: a });
        }
      }
      const handBox = box(hand);
      if (handBox && handBox.h > 8) {
        const x = handBox.x + Math.min(24, handBox.w / 2);
        const y = handBox.y + 4;
        const top = document.elementFromPoint(x, y);
        if (top && (top.closest('.sitem') || top.closest('.sitems')) && !top.closest('.hand')) {
          leaks.push({ how: 'paint-hand', area: 1 });
        }
      }
    }
    const clipped: string[] = [];
    if (bar) {
      const br = bar.getBoundingClientRect();
      if (bar.scrollWidth > bar.clientWidth + 2) clipped.push(`phase-scroll ${bar.scrollWidth}>${bar.clientWidth}`);
      for (const ch of chips) {
        const r = ch.getBoundingClientRect();
        if (r.width < 2 || r.height < 2) continue;
        if (r.left < br.left - 1.5 || r.right > br.right + 1.5 || r.top < br.top - 1.5 || r.bottom > br.bottom + 1.5) {
          clipped.push(`chip:${(ch as HTMLElement).innerText}`);
        }
      }
    }
    const bodyBox = box(body);
    const visible = tiles.filter(el => {
      const b = box(el)!;
      if (!bodyBox) return false;
      return overlap(b, bodyBox) > 8;
    }).length;
    const overflow = stack ? getComputedStyle(stack).overflow : '';
    return {
      leaks,
      clipped,
      phaseOk: clipped.length === 0,
      bodyH: body?.clientHeight ?? 0,
      visibleTiles: visible,
      overflow,
      stackH: stackBox?.h ?? 0,
      logo: (document.querySelector('header .logo') as HTMLElement | null)?.innerText ?? '',
    };
  });

  expect(report.logo, JSON.stringify(report)).toBe('Commander Arena');
  expect(report.leaks, `${page.viewportSize()?.width}x${page.viewportSize()?.height} ${JSON.stringify(report)}`).toEqual([]);
  expect(report.phaseOk, JSON.stringify(report)).toBe(true);
  expect(report.bodyH, JSON.stringify(report)).toBeGreaterThanOrEqual(20);
  expect(report.visibleTiles, JSON.stringify(report)).toBeGreaterThan(0);
  expect(report.overflow, JSON.stringify(report)).toMatch(/auto|scroll|hidden/);

  const tapped = page.locator('.player.me .gtile.tapped').first();
  await expect(tapped).toBeVisible();
  const style = await tapped.evaluate(el => {
    const s = getComputedStyle(el);
    const m = s.transform;
    const parts = m.startsWith('matrix(') ? m.slice(7, -1).split(',').map(n => parseFloat(n)) : [];
    const rotated = parts.length === 6 && (Math.abs(parts[1]) > 0.01 || Math.abs(parts[2]) > 0.01);
    return { transform: m, rotated, filter: s.filter, opacity: parseFloat(s.opacity), after: getComputedStyle(el, '::after').content };
  });
  expect(style.rotated, JSON.stringify(style)).toBe(false);
  expect(style.filter, JSON.stringify(style)).toContain('grayscale');
  expect(style.opacity, JSON.stringify(style)).toBeLessThan(0.95);
  expect(style.after.toLowerCase(), JSON.stringify(style)).toMatch(/tapped/);

  await expect(page.locator('.player.me .gcmd-status')).toContainText('In play');
  await expect(page.locator('.player.me button.gcmd-cast')).toHaveCount(0);
}

const SIZES: { width: number; height: number }[] = [
  { width: 930, height: 720 },
  { width: 1024, height: 720 },
  { width: 1000, height: 500 },
];

test('Duo stack stays in its box and the header stays readable', async ({ browser }) => {
  for (const size of SIZES) {
    const ctx = await browser.newContext({ viewport: size, hasTouch: true });
    const page = await ctx.newPage();
    await boot(page);
    await stage(page);
    await layoutCheck(page);
    await ctx.close();
  }
});
