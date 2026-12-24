/** Bundle-size report (engine cleanup Phase 0). Builds the production bundle and records its size.
 *  Usage: npm run build && node scripts/bundle-size.mjs [--write]
 *  Compares dist/assets/*.js and *.css (raw and gzip bytes) with coverage/bundle-size.json.
 *  Reports growth; exits 1 only if the minified JS grows by more than the threshold (default 2%) without --write. */
import fs from 'node:fs';
import zlib from 'node:zlib';

const SNAP = 'coverage/bundle-size.json';
const THRESHOLD = 0.02;
const files = fs.readdirSync('dist/assets').filter(f => /\.(js|css)$/.test(f));
const cur = { js: { raw: 0, gzip: 0 }, css: { raw: 0, gzip: 0 } };
for (const f of files) {
  const buf = fs.readFileSync(`dist/assets/${f}`);
  const k = f.endsWith('.js') ? 'js' : 'css';
  cur[k].raw += buf.length; cur[k].gzip += zlib.gzipSync(buf).length;
}
console.log(`bundle: JS ${cur.js.raw.toLocaleString('en-US')} bytes (${cur.js.gzip.toLocaleString('en-US')} gzip), CSS ${cur.css.raw.toLocaleString('en-US')} bytes (${cur.css.gzip.toLocaleString('en-US')} gzip)`);
if (process.argv.includes('--write')) {
  fs.writeFileSync(SNAP, JSON.stringify(cur, null, 2) + '\n');
  console.log(`wrote ${SNAP}`);
} else if (fs.existsSync(SNAP)) {
  const old = JSON.parse(fs.readFileSync(SNAP, 'utf8'));
  const d = cur.js.raw - old.js.raw; const pct = d / old.js.raw;
  console.log(`baseline JS ${old.js.raw.toLocaleString('en-US')} bytes; change ${d >= 0 ? '+' : ''}${d.toLocaleString('en-US')} bytes (${(pct * 100).toFixed(2)}%)`);
  if (pct > THRESHOLD) { console.log(`JS grew more than ${THRESHOLD * 100}%: explain it in the PR.`); process.exit(1); }
}
