/** Named coverage snapshot: the exact list of supported corpus cards, by oracle_id and name.
 *  Usage:
 *    npx vite-node scripts/coverage-snapshot.ts            # compare against coverage/supported-cards.txt (exit 1 on any change)
 *    npx vite-node scripts/coverage-snapshot.ts --write    # rewrite the snapshot (only when a PR intentionally changes support)
 *  Corpus: Scryfall Oracle Cards bulk (.cache/oracle-cards.json), commander-legal, unique oracle_id,
 *  excluding tokens, emblems, dungeons, planes, phenomena, schemes, vanguards and conspiracies.
 *  Supported = classify() returns 'auto' or 'builtin'. Top-N is positional by edhrec_rank. */
import fs from 'node:fs';
import { classify } from '../src/import/classify';

const SNAP = 'coverage/supported-cards.txt';
const raw = fs.readFileSync('.cache/oracle-cards.json', 'utf8').trim();
const all: any[] = raw.startsWith('[') ? JSON.parse(raw) : raw.split('\n').filter(l => l.startsWith('{')).map(l => JSON.parse(l));
const EX = new Set(['token', 'emblem', 'dungeon', 'plane', 'phenomenon', 'scheme', 'vanguard', 'conspiracy']);
const seen = new Set<string>(); const corpus: any[] = [];
for (const c of all) {
  if (c.legalities?.commander !== 'legal') continue;
  const tl = (c.type_line ?? '').toLowerCase();
  if ([...EX].some(t => tl.includes(t))) continue;
  if (seen.has(c.oracle_id)) continue; seen.add(c.oracle_id);
  corpus.push(c);
}
const rows = corpus.map(c => { let r: any; try { r = classify(c); } catch { r = { support: 'limited' }; } return { c, ok: r.support === 'auto' || r.support === 'builtin', s: r.support }; });
const sup = rows.filter(x => x.ok);
const ranked = rows.filter(x => x.c.edhrec_rank !== undefined).sort((a, b) => a.c.edhrec_rank - b.c.edhrec_rank);
const cut = (n: number) => `${ranked.slice(0, n).filter(x => x.ok).length}/${n}`;
const lines = sup.map(x => `${x.c.oracle_id}\t${x.c.name}\t${x.s}`).sort();
const header = `# supported ${sup.length}/${corpus.length}; top 1000 ${cut(1000)}; top 2000 ${cut(2000)}; top 3000 ${cut(3000)}; top 5000 ${cut(5000)}`;
console.log(header.slice(2));
if (process.argv.includes('--write')) {
  fs.writeFileSync(SNAP, [header, ...lines].join('\n') + '\n');
  console.log(`wrote ${SNAP} (${lines.length} cards)`);
} else {
  if (!fs.existsSync(SNAP)) { console.error(`missing ${SNAP}; run with --write`); process.exit(2); }
  const old = fs.readFileSync(SNAP, 'utf8').trim().split('\n');
  const oldH = old[0]; const oldSet = new Set(old.slice(1)); const newSet = new Set(lines);
  const lost = [...oldSet].filter(l => !newSet.has(l)); const gained = [...newSet].filter(l => !oldSet.has(l));
  console.log(`snapshot: ${oldH.slice(2)}`);
  if (!lost.length && !gained.length) { console.log('IDENTICAL: every supported card matches the snapshot.'); process.exit(0); }
  console.log(`CHANGED: ${lost.length} no longer supported, ${gained.length} newly supported`);
  for (const l of lost) console.log('  - ' + l);
  for (const l of gained) console.log('  + ' + l);
  process.exit(1);
}
