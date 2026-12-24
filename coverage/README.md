# Coverage snapshot and bundle size (engine cleanup Phase 0)

Two checks for every engine cleanup PR. Neither is part of the app bundle.

## Named coverage snapshot

`coverage/supported-cards.txt` lists every supported corpus card by `oracle_id`, name and support level (`auto` or `builtin`).
The header line records the totals (corpus, top 1,000 / 2,000 / 3,000 / 5,000).

```
npx vite-node scripts/coverage-snapshot.ts          # compare; exit 1 and list any card that changed support
npx vite-node scripts/coverage-snapshot.ts --write  # rewrite the snapshot (only when a PR intentionally adds support)
```

Needs Scryfall's Oracle Cards bulk file at `.cache/oracle-cards.json` (see `scripts/coverage.ts`).
A move-only refactor must print `IDENTICAL`. A card PR must list only newly supported cards, never lost ones; after it ships, refresh the snapshot with `--write`.

Baseline (main `5f868e2`, after Batch 4g): supported 18,356/32,318; top 1,000 992/1,000; top 2,000 1,953/2,000; top 3,000 2,480/3,000; top 5,000 3,467/5,000.

## Bundle size

```
npm run build && node scripts/bundle-size.mjs          # report size and change vs coverage/bundle-size.json
npm run build && node scripts/bundle-size.mjs --write  # record the new size after a PR ships
```

Reports raw and gzip bytes of `dist/assets/*.js` and `*.css`. It exits 1 if the minified JS grows more than 2%; explain any larger growth in the PR.
Bundle shrinking is deferred (Adam's decision); this only tracks size.

Baseline (main `5f868e2`): JS 2,963,662 bytes (about 719 KB gzip). After Phase 0: JS 2,960,943 bytes (717,308 gzip).
