// Compact Scryfall image URLs into short "iu" references (engine cleanup Phase 5b), mirroring src/import/imageRefs.ts.
// Used by fetch-precons.mjs (deck JSON: image_uris -> iu) and fetch-cards.mjs (cards.json: img/art -> iu) so regenerated
// data stays compact. Pairs that do not match the standard URL pattern exactly are left verbatim as overrides.
const ID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const URL_RE = new RegExp('^https://cards\\.scryfall\\.io/(normal|art_crop)/(front|back)/([0-9a-f])/([0-9a-f])/(' + ID + ')\\.jpg\\?(\\d+)$');

export function imageRefOf(iu) {
  if (!iu || typeof iu !== 'object' || Object.keys(iu).length !== 2) return null;
  const n = URL_RE.exec(iu.normal ?? ''), a = URL_RE.exec(iu.art_crop ?? '');
  if (!n || !a || n[1] !== 'normal' || a[1] !== 'art_crop') return null;
  if (n[2] !== a[2] || n[5] !== a[5] || n[6] !== a[6]) return null;
  for (const m of [n, a]) if (m[3] !== m[5][0] || m[4] !== m[5][1]) return null;
  return (n[2] === 'back' ? 'b:' : '') + n[5] + '?' + n[6];
}

function swap(o, drop, key, ref) {
  const out = {};
  for (const [k, v] of Object.entries(o)) { if (k === key) out.iu = ref; else if (!drop.includes(k)) out[k] = v; }
  return out;
}

/** Compact one precon/preset card (and its faces). */
export function compactDeckCard(c) {
  let out = c;
  if ('image_uris' in c) { const r = imageRefOf(c.image_uris); if (r) out = swap(c, [], 'image_uris', r); }
  if (Array.isArray(out.card_faces)) out = { ...out, card_faces: out.card_faces.map(f => { if (!('image_uris' in f)) return f; const r = imageRefOf(f.image_uris); return r ? swap(f, [], 'image_uris', r) : f; }) };
  return out;
}

/** Compact a { decks, cards } deck file. */
export function compactDeckFile(data) {
  return { ...data, cards: Object.fromEntries(Object.entries(data.cards).map(([n, c]) => [n, compactDeckCard(c)])) };
}

/** Compact one cards.json entry (img/art -> iu). */
export function compactCardEntry(c) {
  if (!('img' in c) || !('art' in c)) return c;
  const r = imageRefOf({ normal: c.img, art_crop: c.art });
  return r ? swap(c, ['img', 'art'], 'img', r) : c;
}
