import { createHash } from 'node:crypto';
import { preconsData, namorData, zurgoData, krenkoData } from '../src/data/deckData';
import { expandCardImages, imageRefOf, imageUrisOf } from '../src/import/imageRefs';
import { loadPrecons } from '../src/import/precons';
import { CARDS } from '../src/engine/engine';
import preconsRaw from '../src/data/precons.json';
import namorRaw from '../src/data/namor.json';
import zurgoRaw from '../src/data/zurgo.json';
import krenkoRaw from '../src/data/krenko.json';
import cardsRaw from '../src/data/cards.json';

// Phase 5b: deck JSON stores Scryfall image URLs as compact iu references. Expanding them must reproduce the
// pre-5b JSON exactly (SHA-256 of JSON.stringify of the original files at 26d167b, key order included).
const PRE_5B_SHA256: Record<string, string> = {
  precons: 'c130096baf4ebe7e9c08343dc60862e01007260a295340feccfd8ff76d773c23',
  namor: '3a86f6cb91fbf1a5f181a31a2f8fce641d1b4489ce71a38f6d08097e0dbf073c',
  zurgo: 'c5e40e4d2b6451e39efb16d6f9ecd801e951e08d22c36e3d7de5b6280b74368e',
  krenko: '0f071eb7f3c97ad20090e666cd042d870654f76ef2017ae08612f8aae8ab5e6b',
  cards: '291223b4fdbc4ca4bad5b2015179fdecdf98c887792c6ad3691e96574a7a9a76',
};
const sha = (v: unknown) => createHash('sha256').update(JSON.stringify(v)).digest('hex');
const URL_RE = /^https:\/\/cards\.scryfall\.io\/(normal|art_crop)\/(front|back)\/[0-9a-f]\/[0-9a-f]\/[0-9a-f-]{36}\.jpg\?\d+$/;

describe('Phase 5b compact image references', () => {
  const files = { precons: preconsData, namor: namorData, zurgo: zurgoData, krenko: krenkoData } as Record<string, unknown>;
  for (const [name, data] of Object.entries(files)) {
    it(name + '.json expands to exactly the pre-5b data', () => { expect(sha(data)).toBe(PRE_5B_SHA256[name]); });
  }
  it('cards.json expands to exactly the pre-5b data', () => {
    expect(sha(expandCardImages(cardsRaw as unknown as Record<string, unknown>[]))).toBe(PRE_5B_SHA256.cards);
  });
  it('stored JSON keeps full URLs only as overrides and every reference is well formed', () => {
    for (const raw of [preconsRaw, namorRaw, zurgoRaw, krenkoRaw] as unknown as { cards: Record<string, any> }[]) {
      for (const c of Object.values(raw.cards)) {
        for (const o of [c, ...(c.card_faces ?? [])]) {
          if (typeof o.iu === 'string') { expect(o.image_uris).toBeUndefined(); expect(() => imageUrisOf(o.iu)).not.toThrow(); }
          else if (o.image_uris) expect(imageRefOf(o.image_uris)).toBeNull();
        }
      }
    }
    for (const c of cardsRaw as unknown as Record<string, any>[]) {
      if (typeof c.iu === 'string') { expect(c.img).toBeUndefined(); expect(c.art).toBeUndefined(); expect(() => imageUrisOf(c.iu)).not.toThrow(); }
      else expect(imageRefOf({ normal: c.img, art_crop: c.art })).toBeNull();
    }
  });
  it('every resolved precon and starter image URL is a well-formed Scryfall URL', () => {
    const urls: string[] = [];
    const walk = (o: unknown) => {
      if (Array.isArray(o)) o.forEach(walk);
      else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { if ((k === 'img' || k === 'art') && typeof v === 'string') urls.push(v); walk(v); }
    };
    const precons = loadPrecons();
    expect(precons.length).toBe(30);
    for (const p of precons) expect(p.art).toMatch(URL_RE);
    walk(precons); walk(CARDS);
    expect(urls.length).toBeGreaterThan(3000);
    for (const u of urls) expect(u).toMatch(URL_RE);
  });
  it('keeps non-standard image pairs verbatim (override path)', () => {
    expect(imageRefOf({ normal: 'https://example.com/a.jpg', art_crop: 'https://example.com/b.jpg' })).toBeNull();
    expect(imageRefOf({ normal: 'https://cards.scryfall.io/normal/front/b/2/b2d9d5ca-7e15-437a-bdfc-5972b42148fe.jpg?1', art_crop: 'https://cards.scryfall.io/art_crop/back/b/2/b2d9d5ca-7e15-437a-bdfc-5972b42148fe.jpg?1' })).toBeNull();
    const back = imageUrisOf('b:b2d9d5ca-7e15-437a-bdfc-5972b42148fe?1783904521');
    expect(back.normal).toBe('https://cards.scryfall.io/normal/back/b/2/b2d9d5ca-7e15-437a-bdfc-5972b42148fe.jpg?1783904521');
    expect(imageRefOf(back)).toBe('b:b2d9d5ca-7e15-437a-bdfc-5972b42148fe?1783904521');
  });
});
