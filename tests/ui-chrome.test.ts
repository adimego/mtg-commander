import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(resolve(__dirname, '../src/style.css'), 'utf8');
const app = readFileSync(resolve(__dirname, '../src/App.tsx'), 'utf8');
const html = readFileSync(resolve(__dirname, '../index.html'), 'utf8');

describe('P1 tavern chrome', () => {
  it('defines wood, parchment and brass design tokens', () => {
    for (const tok of ['--wood:', '--parchment:', '--brass:', '--brass-hi:', '--lamp:', '--wood-dark:']) {
      expect(css, tok).toContain(tok);
    }
    expect(css).toMatch(/--gold:\s*#e0b422/);
    expect(css).toMatch(/--bg:\s*#1a1008/);
    expect(html).toContain('content="#1a1008"');
  });

  it('respects prefers-reduced-motion and keeps the noanim hook', () => {
    expect(css).toMatch(/@media \(prefers-reduced-motion:\s*reduce\)/);
    expect(css).toContain('.noanim *');
  });

  it('keeps .playable and .primary targetable, with a 44px compact pass button', () => {
    expect(css).toMatch(/\.hcard\.playable\s+\.hinner/);
    expect(css).toMatch(/html\.compact\s+\.primary\{[^}]*min-height:\s*44px/);
    expect(css).toMatch(/\.primary\{/);
    expect(app).toMatch(/className=\{`hcard[^`]*playable/);
    expect(app).toMatch(/className=\{`primary/);
  });

  it('styles life totals as orbs and keeps a clear phase bar and prompt', () => {
    expect(css).toMatch(/\.life\{[^}]*border-radius:\s*50%/);
    expect(css).toMatch(/\.ph\.cur\{/);
    expect(css).toMatch(/\.prompt\s+span\{/);
    expect(app).toMatch(/className="phasebar"/);
    expect(app).toMatch(/className=\{`life /);
    expect(app).toMatch(/className=\{`prompt/);
  });
});
