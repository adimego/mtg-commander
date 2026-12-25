# Deferred leftovers

Living list of Oracle wording and mechanics that are **not** modelled yet, or were only modelled in a simple form and still leave cards Limited. Counts are from the same Scryfall Oracle Cards bulk and `classify()` method used for support reports (unique `oracle_id`, commander-legal, excluding tokens, emblems, dungeons, planes, phenomena, schemes, vanguards, conspiracies, and commander-banned cards). Corpus size: **32,643**.

**Last updated:** 2026-11-28, after the Replicate / fetch-land exactness PR [#42](https://github.com/adimego/mtg-commander/pull/42). After the popular-card Batch 2 PR [#41](https://github.com/adimego/mtg-commander/pull/41), Support is **17,983 / 32,643 (55.1%)** — auto 17,822, builtin 161, Limited 14,660. After the popular-card Batch 1 PR [#40](https://github.com/adimego/mtg-commander/pull/40) it was 17,846 / 32,643 (54.7%). After the day/night and shared-piece sweep PR [#39](https://github.com/adimego/mtg-commander/pull/39) it was 17,783 / 32,643 (54.5%). After the second P4 PR [#38](https://github.com/adimego/mtg-commander/pull/38) it was 17,665 / 32,643 (54.1%); after the first P4 replacements PR [#37](https://github.com/adimego/mtg-commander/pull/37) it was 17,566 / 32,643 (53.8%); after the second P3 PR [#36](https://github.com/adimego/mtg-commander/pull/36) it was 17,516 / 32,643 (53.7%); after the first P3 PR [#35](https://github.com/adimego/mtg-commander/pull/35) it was 17,389 / 32,643 (53.3%); after P2 [#34](https://github.com/adimego/mtg-commander/pull/34) it was 17,260 / 32,643 (52.9%).

**How to read a row.** *Involved* is how many current Limited cards have at least one leftover line in the family. *Exclusive* is how many of those cards have every leftover line in that family, so modelling the family *could* flip the card if the inner effect is also exact. Families overlap; do not add rows. Plan-era figures are labelled when a current recount was not the source.

This is the in-repo copy. Keep `/workspace/mtg-commander-plan-notes/deferred.md` in sync when a PR lands.

---

## 1. Keywords plan A–K leftovers

Phases A–K shipped a large set of ability-word conditions, combat keywords, alt-cost / from-zone keywords, storm/split second, two-commander pairing flags, clock counters, energy, split/fuse/aftermath/flip layout, and some variable P/T CDAs. What remains is almost never the original keyword itself. It is a rider, an unusual cost, a replacement, or a system that was parked or moved to a later phase.

| Wording / mechanic | Approx. cards (current unless noted) | Why it was deferred | Waits on |
|---|---:|---|---|
| Ability-word *riders* still unparsed (Landfall “if that land is a Mountain”, unique Delirium/Domain/Threshold tails, Channel variants, etc.) | Plan A estimated a few dozen unique tails after the core conds shipped; leftovers now sit inside P3 `if` / grant / for-each frames rather than as missing words | The prefix already strips; the leftover is a condition or effect the compiler still rejects | P3 compose frames (conditions, grants, amounts); unique tails may stay Limited |
| Enter as a copy / become a copy — leftovers | 98 exclusive / 116 involved (down from 118 / 137) | The CR 707 hook shipped (see Done in P4). Leftovers are quoted-ability or mixed excepts, shield/vanishing riders, odd filters, and mid-turn “become a copy of that creature” | Further except wording, or stay Limited |
| Copy a spell or ability (unusual stack-copy leftovers) | 107 exclusive / 145 involved (current leftover scan; simple Twincast / “next instant or sorcery this turn” copies now parse) | Leftovers are commander-storm copies, ability copies, modal / “with mana value X”, and unique riders | Unique tails, or stay Limited |
| Unusual Replicate costs / grant Replicate equal to mana cost (Djinn Illuminatus, Hatchery Sliver, Ian Chesterton, and similar) | still Limited | Parser only handles printed `replicate {cost}` (e.g. `{R}`). Unusual cost shapes and “gains replicate equal to its mana cost” were out of scope of the copy-retarget / LandRow exactness fix | A grant-replicate / unusual-cost hook |
| Extra turns — leftovers | 17 exclusive / 26 involved | “You take an extra turn”, “target player takes an extra turn”, and Final Fortune’s “at the beginning of that turn’s end step, you lose the game” now parse. Leftovers are coin flips, gifts, extra-turn *if* riders, and unique costs | Unique tails, or stay Limited |
| Votes / Will of the council / Council’s dilemma / Tempting offer | Plan K: ~24+ exclusive | Multi-player vote UI and AI | A later vote system (not P3) |
| Monarch *leftover effects* (the monarch itself already exists) | A few dozen leftover lines mention the monarch; core “you’re the monarch” conds already parse | Court-cycle and unique monarch riders | P3 if the rider is a known verb; otherwise unique tails |
| Role tokens | Plan K: 28 exclusive | Token subtypes with attached auras and a special sheet | A later role-token hook |
| Learn / Lessons | Plan K: 17 exclusive | Needs a lesson pile or a simplified search-from-sideboard policy | Product decision + search hook |
| Collect evidence / suspected / case “solved” leftovers | Small; cases are partly flagged | Evidence counts and suspected status aren’t general | A later set-mechanic pass |
| Amass / Investigate / Proliferate / Explore / Connive / Discover *riders* | Keyword actions often parse; leftover is a following sentence | Fail-closed on the rider, not the keyword | P3 multi-sentence chaining when the rider is a known verb |
| Haunt, Forecast, Escalate leftovers, Max-speed leftovers, Gift leftovers, and similar half-done keywords | Typically ≤11 exclusive each in the original catalog | Unusual activation windows or leftover templates after the simple form shipped | Opportunistic keyword cleanup, not a P3 frame |
| Daybound / nightbound / “it becomes day/night” — leftovers | 5 exclusive / 5 involved (down from 36 / 79) | CR 732 / 702.145 day/night, daybound/nightbound transforms, The Celestus, and old Innistrad “no / two or more spells last turn” werewolves now parse. Leftovers are unique tails (Tovolar, look-at-top dayNight triggers, “it becomes night” plus another unique verb) | Unique tails, or stay Limited |
| Phasing / phases in / phases out — leftovers | 25 exclusive / 35 involved (down from 42 / 55) | The *phasing* keyword, “~ / target X / all [filter] phase(s) out”, and “whenever ~ phases in” now parse. Leftovers are unique riders (“can't phase in”, modal, until-leaves, Spectral Adversary) | Unique tails, or stay Limited |

---

## 2. Blockers Batch 1 / 2 leftovers

Batch 1 shipped Tribute plus the cheap repeated keywords. Batch 2 shipped Energy, split/fuse/aftermath, flip faces, and common variable-P/T CDAs. These are the leftovers that were called out as not exact enough (or not in scope) at the time.

| Wording / mechanic | Approx. cards | Why it was deferred | Waits on |
|---|---:|---|---|
| Energy *alt costs* and unusual get/pay phrasing (pay `{E}` as an additional or alternative cost, “you may pay `{E}` rather than…”, activations that aren’t the simple `{E}` cost) | 61 exclusive / 68 involved among remaining energy leftover lines | Batch 2 modelled the `{E}` pool, “you get `{E}`”, paying `{E}` in ordinary costs, and “energy counters you have” amounts. Alt-cost wording and mixed additional costs were fail-closed | P3 additional / alt costs, then any energy-specific cost hook still needed |
| Split halves that still don’t compile (one half’s effect is unmodelled, or a structural leftover after fuse/aftermath) | Layout support shipped for both faces, fuse, and aftermath; remaining Limited split cards fail on an effect inside a half, not on being split | The leftover is a verb or frame inside the half | P3 if that frame/verb is composed; otherwise the unique effect |
| Flip *conditions* (when to flip, “~ is flipped”, flipped-face CDAs/statics) | Flip *faces* compile when the back is a normal face; leftover is the flip condition or a flipped-only static | Needs a reliable flipped-state cond and, for some cards, a CDA that only applies while flipped | P3 conds if the condition is exact and cheap; otherwise P4 |
| Odd CDAs (power/toughness equal to an amount `amount()` still rejects, or a CDA that isn’t “P/T are each equal to [count]” / “toughness is that number plus N”) | 37 exclusive / 79 involved among remaining CDA leftover lines | Batch 2 covered the common count-based shapes and hooked them to the existing `statics` P/T path. Unusual amounts and hybrid CDAs were fail-closed | P3 for-each / where-X amounts when the amount is exact; unique CDAs stay Limited |
| Odd ward costs (ward that isn’t `39`, “pay N life”, or blight) | 15 exclusive / 32 involved | Simple ward shipped; leftover costs (discard, exile, sacrifice, typal, etc.) were out of Batch 1’s “unusual leftover ward” cut | A small ward-cost parser, or P3 additional-cost pieces if they compose exactly |
| Partner-with ETB / search cleanup (“when ~ enters, you may search for [partner], reveal it, put it into your hand…”) | 13 exclusive / 28 involved (plan-era 17 / 47) | Pairing itself shipped so two commanders can be chosen. The ETB/search reminder was optional in Batch 1 and later parked in the grammar plan | A dedicated Partner-with ETB script/parser; not a P3 frame |

---

## 3. P2 leftovers (simple leftover verbs / trigger heads)

P2 only wires a trigger head when the engine already emits that event (or a new emit is a local, exact hook). Verb bodies must match official rules. These were measured after PR #34.

| Wording / mechanic | Approx. cards | Why it was deferred | Waits on |
|---|---:|---|---|
| Venture into the dungeon / complete a dungeon | 28 exclusive / 40 involved (20 leftover lines are exactly “venture into the dungeon”) | No dungeon state machine. A simplified venture counter was allowed only if it matched existing dungeon support; there is none | A dungeon / venture system (Batch 3 / P4-adjacent) |
| Take the initiative / the initiative | 15 exclusive / 26 involved (20 leftover lines are “you take the initiative”) | Same underworld-dungeon complex; parked with venture | Initiative + dungeon system |
| End-of-combat triggers — leftovers | 47 exclusive / 59 involved (down from 89 / 107) | The `endCombat` step shipped (see Done in P4). `blockedBy` / attacking / blocking stay set until the step is left. Leftovers are unusual bodies or “activate only during the end of combat step” | Unique EOC bodies, or stay Limited |
| “~ deals combat damage to a creature” — leftovers | 14 exclusive / 18 involved (down from 29 / 39) | A per-recipient `combatDamageCreature` event now carries the damaged creature as `evCard`. Leftovers are unusual tails, not the missing emit | Unique tails, or stay Limited |
| Remaining unblocked / blocks variants that are not the shipped heads | “~ attacks and isn’t blocked” still 21 leftover heads — usually because the *body* (often “destroy that creature at end of combat”) failed, not the head itself | Fail-closed on the body or on a compound head | End-of-combat hook, or a remaining exact body |
| “~ is turned face up” still appearing as a leftover head (~28) | The head and `morphTurn` emit shipped in #34; leftover cards have an unmodelled body (or disguise/megamorph rider) | Fail-closed on the body | P3 if the body is a known verb; unique effects stay Limited |
| “~ mutates” (31 leftover heads) | See parked Mutate | Mutate | Mutate system (parked) |
| Other remaining P2-style heads/verbs (you cycle ~, you attack, equipped creature attacks, “~ enters or attacks” already exists in some forms, unique tokens, “roll a d20”, experience counters, mutagen, ravenous, living metal, spree, “a deck can have any number…”, skip your draw step, enchant player, “you may choose not to untap”, “all creatures able to block ~ do so”, …) | Typically 10–20 leftover lines each; see the leftover scan | Either no emit, no exact engine op, or a unique template that is not a compose frame | Individual ops / P4 systems / stay Limited |
| Manifest (non-dread) / cloak leftovers | Manifest dread shipped in #34; generic “manifest the top card” and cloak already have partial hookups, leftover is unusual sources or riders | Unusual manifest/cloak wording | Opportunistic, near existing `manifestCard` |

---

## 4. Parked (do not schedule unless Adam reopens them)

| Wording / mechanic | Approx. cards | Why it is parked | Waits on |
|---|---:|---|---|
| Mutate | 4 exclusive / 35 involved (31 leftover heads are “~ mutates”; plan-era 34 involved / 1 exclusive — involved is the useful figure) | Merged object, object-on-the-stack, ability distribution; easy to get wrong | A real mutate system (not planned) |
| Banding / bands with other | 40 exclusive / 47 involved (plan-era 38 exclusive / 47 involved) | Combat-math special case, low modern demand | A banding combat rewrite (not planned) |
| Attractions / open an attraction | 18 exclusive / 23 involved (16 leftover lines are “open an attraction”) | Un-set attraction deck and visit rules; large UI | Un-set product support (not planned) |
| Stickers / sticker sheets / draft-from-a-spellbook | 33 exclusive / 41 involved (13 leftover lines are “draft ~ face up”) | Un- / Convention product line, huge UI | Same as attractions (not planned) |
| Companion as a companion zone | 3 exclusive / 11 involved (plan-era 9 involved). Cards can still be used as a commander or in the 99 | Deck-construction restriction plus a special companion zone | Companion zone + deck-rule enforcement (not planned) |
| Subgames / restart the game / ante | 0 exclusive / 1 involved (Karn Liberated’s restart; ante cards are mostly not commander-legal) | Against the spirit of a normal Commander table, or a full game-within-a-game | Not planned |
| The Ring tempts you | 39 exclusive / 54 involved (17 leftover lines are exactly “the ring tempts you”) | The Ring emblem and its escalating reminders are a self-contained system | A Ring-tempts hook (parked with set mechanics; not P3) |
| Initiative (see also §3) | 15 exclusive / 26 involved | Tied to dungeons; parked with venture | Initiative + dungeon system |
| Un- / acorn, Conjure, Hidden/Double agenda, Augment/Host, Epic, Intensity, Specialize, Gotcha | Small or not commander-legal | Different product line, huge UI, or not in this corpus | Not planned |
| Exhaustive layers / “loses all abilities except…” of every shape | Opportunistic only | Full CR 613 would be an XL rewrite | Opportunistic pattern fixes only |
| Alchemy / digital-only | Outside this commander-legal corpus | Not commander-legal | Ignore unless import hits one by name |

---

## 5. Waiting on P4 / Batch 3 systems (not P3 compose frames)

These are listed so they are not mistaken for P3 work. P3 will not ship a wrong, simplified version.

| Wording / mechanic | Approx. cards | Why it waits | Waits on |
|---|---:|---|---|
| Replacement effects (“would … instead”) — leftovers | 293 exclusive / 385 involved (down from 300 / 393 after #38, and from 351 / 490 just before the first P4 PR) | The replacement engine shipped (see Done in P4). en-Kor “the next N damage that would be dealt to ~ / target creature this turn is dealt to (another) target creature you control instead” now parses. Leftovers: “would enter, sacrifice lands”, dice rolls, “would be destroyed, instead…”, “when you do, create a token”, empty-library draw (Ormos), explore-twice, and similar unique tails | Further replacement wording, or stay Limited |
| “As though” | Present in the hard bucket of the grammar plan | Permission / timing fiction | P4 |
| Day/night and phasing — leftovers | See §1 | Core systems shipped; leftovers are unique tails | Unique tails, or stay Limited |
| Enter-as-copy / become-a-copy | See §1 | Copiable values | P4 copy |

---

## 6. P3 compose frames (in progress)

This is the approved next phase. The compiler already has wrappers for several of these; leftovers are wording variants, missing conditions, or amounts. A failed `if` / cost / amount still fails the whole line (fail-closed). Figures are leftover-line families among current Limited cards, measured 2026-11-26. Exclusive numbers are generous (a line that merely contains “if” counts); honest flips will be lower and will be re-measured after each PR.

| Frame | Involved / exclusive (current, loose) | Notes |
|---|---:|---|
| `if` conditions (including “if you do”) | 4,034 / 3,221 `if`; 754 / 597 “if you do” / “when you do” | Mostly unchanged this pass. Remaining leftover `if` lines still fail a cond or wrap a verb that doesn’t parse |
| `you may` | 2,836 / 2,149 | Down from 2,888 / 2,183, largely because “you may … rather than pay” alt costs shipped. The may *wrapper* already exists; leftover `you may` almost always fails on the trigger head or the inner verb. Honest wrapper-only leftovers are things like “you may choose not to untap ~ during your untap step” (needs an untap-step choice) and “you may play that card”. “Choose new targets for target spell or ability” (and “for it” via the Commandeer script) now parse; leftover choose-new-targets lines are mostly “for the copy” or unique riders |
| `unless` | 360 / 301 | Down from 420 / 351 after “sacrifice/exile unless you [action]” and “unless [cond]”. Leftovers are mostly “can’t … unless [pay for each / unique cond]” and unique tails |
| Modes / choose one | 347 / 319 | Unchanged. The mode frame exists; leftovers are unmodelled effects *inside* a mode. Honest “all mode inners already parse” cases are rare (~7 lines) |
| Additional costs | 162 / 92 | Unchanged this pass (discard-X shipped in #35) |
| Alt costs / “without paying its mana cost” / “rather than pay” | 320 / 232 | Down from 373 / 267 after self alternative costs (WUBRG, sacrifice N, return N, tap-if-you-control, exile-a-color-from-hand). Remaining lines are mostly “cast ~ from elsewhere without paying” / copy-cast / “for spells you cast” (Fist of Suns / Jodah) |
| CDAs | 79 / 38 | Repeated “has / is a [color] [type] with base power and toughness N/N” / “loses all abilities and has base P/T” / “enchanted artifact is a creature with base P/T” shipped. Remaining are unique amounts (“life paid as it entered”, “highest number noted…”) and temporary/type-changing one-shots |
| Grants (“creatures you control get/have”) | 275 / 208 | Unchanged. Leftovers are unusual subjects (enchanted / modified / equipped / with counters) or quoted granted abilities |
| “Can’t” restrictions | 972 / 732 | Down from 985 / 743 after “can’t attack / block / attack or block alone”. Leftovers include “except by three or more”, Rule of Law–style spell limits, and unique can’ts |
| For each / where X is | 1,757 / 1,335 | Down slightly after “creature that died this turn”. Other amounts still reject (experience, cards named ~ in all graveyards, storage counters removed this way, …) |
| “Costs less” | 334 / 228 | Almost unchanged this pass (died-this-turn cost reduction flipped a couple) |
| Multi-sentence chaining | Common | Detectable “X. If you do, Y” shipped in #35. General second-sentence attach is still open. “You may choose not to untap” is a special static, not a compose wrapper |

As P3 PRs land, move finished wording out of this section into a short “Done in P3” note and drop the corresponding leftover counts.

### Done in P3

First P3 PR (compose frames), 2026-11-26. Support +129 to **17,389 / 32,643 (53.3%)**. Official precons stayed 100/100.

- Condition wording aliases onto existing conds: “it was bargained”, “it’s the first combat phase of the turn”, “at least N mana was spent to cast it”.
- New exact conds with runtime data already on the game: “you cast it” / “you cast it from your hand”, “~ is an [type]”, “~ is in your graveyard”, “an opponent lost life this turn”, “a creature died under your control this turn”, “no creatures are on the battlefield”, “that player has N or fewer cards in hand”, “you have a full party”, “there is a [filter] card in your graveyard”.
- Compose `A or B` when both sides parse as conditions (and the phrase is not “or more/fewer/less/equal/greater”). “You control a …” now falls through to that split when the filter itself doesn’t parse.
- Broader “X. If you do, Y” only when success of X is detectable (`sac` / `discard` / `mill` / `search` / `destroy` / `exile` / `draw` / `lose` / `blight` / `ret` / `putLand`, or a `may` of those). Tap / pump / un-detectable first verbs stay fail-closed. `ifDid` now snapshots chosen, created, destroyed, lost-this-way, hand, graveyard, and paid flags.
- Additional cost: “as an additional cost to cast this spell, discard X cards” (`extraCost.discardX`), including can-cast, max X, and payment.
- For-each / costs-less: “for each creature in your party” (`Amt` `{ party: true }`) and “this spell costs 39 less to cast for each creature in your party”. Party is the official unique-among-Cleric/Rogue/Warrior/Wizard count.

Still open after the second P3 PR: leftover `you may` that fail on the head or inner verb (plus choose-not-to-untap, play-that-card, choose-new-targets); remaining unless tails; modes; remaining alt costs (cast-from-elsewhere / “for spells you cast”); unique CDAs; grants with unusual subjects or quoted abilities; remaining “can’t” (except-by-three-or-more, Rule of Law, …); other for-each / where-X amounts; general multi-sentence chaining.

Second P3 PR, 2026-11-26. Support +127 to **17,516 / 32,643 (53.7%)**. Official precons stayed 100/100.

- Alternative costs rather than the mana cost: pay `{W}{U}{B}{R}{G}` (or any parsed mana), sacrifice N [filter], return N [filter] you control to hand, pay 39 and return a land, “if you control a [type], you may tap an untapped [filter]” or sacrifice one, and “exile N [color] cards from your hand” (wired through existing `exileAlt`). Runtime hook is `CastOpts.useAlt` / `CardDef.altCost`. Optional; the printed mana cost still works.
- “Sacrifice/exile it unless you [action]” (`unlessAct`) when the alternative action’s success is detectable (discard, return, sacrifice, exile, …), fail-closed if the player declines or the action doesn’t happen.
- “X unless [condition]” composes as `if not cond, X` when the right-hand side is a condition (including “it escaped” and “{U} was spent to cast it”). Escape no longer clears the `escaped` flag on ETB, and spent colors from the payment plan are stored on the spell/permanent.
- Repeated base-P/T CDAs: “loses all abilities and is a [color] [type] creature with base power and toughness N/N”, “loses all abilities and has base P/T”, “has base P/T”, “enchanted artifact is a creature with base P/T in addition to its other types”. `basePT` layering now applies `applyCEs` (lose-all, set color, set creature types, add types).
- “~ can’t attack alone”, “~ can’t block alone”, and “~ can’t attack or block alone” (`noAtkAlone` / `noBlockAlone`), enforced at declare-attackers / declare-blockers.
- For-each / costs-less: “for each creature that died this turn” (`Amt` `{ died: true }`, the global `g.died` count).

### Done in P4

First P4 PR (replacement effects), 2026-11-26. Support +50 to **17,566 / 32,643 (53.8%)**. Official precons stayed 100/100. 747 tests.

- A replacement-effect system (`CardDef.replacements`, `Game.tempRepls`, CR 614 apply-once and CR 616 buckets: self-replacements, then zone-changing, then the rest). The affected object’s controller (or owner / affected player) would choose; the AI picks a sensible option (maximize tokens/counters/life/draw, prevent or redirect incoming damage, apply plus-then-multiply so doubling compounds, prefer shuffle over exile for your own card, skip an opponent’s extra turn). `Game.pickRepl` is a test hook.
- Hooked events: would-die / would-be-put-into-a-graveyard (including mill and a spell leaving the stack), damage, draws (per card), token creation, counters, life gain, and beginning an extra turn. Existing `tokenDouble` / `plusP1P1` / `plusCharge` / `doubleLife` / `doubleDraw` statics participate as synthetics in the same 616 loop where those events now go through it. `noPrevent` still blocks prevention replacements.
- Parsed continuous wordings: “if ~ would be put into a graveyard from anywhere, exile / reveal and shuffle into its owner’s library instead”; “if ~ would die, exile it instead”; “if a [filter] would die, exile it instead” (including “a creature an opponent controls” and “a creature dealt damage by ~ this turn”); Rest in Peace–style “card or token … from anywhere, exile instead”; twice-as-many +1/+1 or any counters; additional Treasure token; floor life at 1; redirect damage to ~ / enchanted creature / you and other permanents you control; double damage; another [color] source you control deals plus 1; skip extra turns; “if you would gain life, draw that many cards instead”; “if you would draw a card, draw two instead”.
- Wording variant: “if an effect would create one or more tokens under your control, it creates twice that many…” now hits the existing `tokenDouble` static (Doubling Season, Anointed Procession, Parallel Lives). `doubleLife` / `plusCharge` actually apply at the event (they previously compiled but had no engine hook).
- Spell tails: “deals N to any target / target creature or planeswalker. If [that / a creature dealt damage this way] would die this turn, exile it instead”; “if a creature would die this turn, exile it instead” as a this-turn `tempRepl`.

Second P4 PR [#38](https://github.com/adimego/mtg-commander/pull/38) (clones, end-of-combat, phasing keyword, cheap would/instead leftovers), 2026-11-26. Support +99 to **17,665 / 32,643 (54.1%)**. Official precons stayed 100/100. 759 tests.

- Enters-as-a-copy / become-a-copy (CR 707): `enterCopy` as an `asEnters` replacement and `becomesCopy` for eot / activated copies. Copiable values still come from `CARDS[t.id]` (the current object, including prior copy effects, not layer pumps). Modelable excepts: typal “in addition to its other types”, “isn’t legendary”, “its name is ~”. Anything else (quoted abilities, shield/vanishing riders, mixed Spark Double excepts) is fail-closed and left to scripts where they already exist. The AI picks the highest-`value` copy target, including “you may”.
- End-of-combat step inserted after damage and before main 2. Delayed “at end of combat” effects keep `evCard`. `blockedBy` / `attacking` / `blocking` are cleared only when leaving `endCombat` (or on an extra combat after that step). True “at end of combat” triggers, “BODY at end of combat” delayed tails, “if ~ attacked or blocked this combat”, and “each creature blocking or blocked by ~” all compile. Extra combats and “end the combat phase” go through `endCombat` first. Firebending mana still expires as the step begins.
- Combat damage to a creature: per-recipient `combatDamageCreature` emit with the damaged creature as `evCard`. Existing `combatDamage` / `combatDamagePlayer` are unchanged. “Becomes blocked by a [filter]” uses a per-blocker `blockedBy` event so “destroy that creature” has a recipient.
- Phasing keyword: at the start of the controller’s turn, permanents with phasing phase out *before* last turn’s phased-out permanents phase in (CR 502.1). “Phases in / phases out” abilities are still leftover.
- Cheap would/instead: “if you would draw a card while you have no cards in hand, draw two cards instead”; “if you would gain life while you have 5 or less life, you gain twice that much life instead”.
- P/T counters other than +1/+1 and −1/−1 (e.g. −0/−2, +1/+0) now apply to power and toughness.

Not in that PR: day/night and daybound/nightbound (then 36 exclusive). Remaining copy excepts (98 exclusive) and remaining EOC unique bodies (46 exclusive / 58 involved) were left as unique tails.

Day/night and shared-piece sweep PR [#39](https://github.com/adimego/mtg-commander/pull/39), 2026-11-26. Support +118 to **17,783 / 32,643 (54.5%)**. Official precons stayed 100/100. 780 tests.

- Day/night (current CR 732, formerly sometimes cited as 726 — 726 is now The Monarch) and daybound/nightbound (CR 702.145): the game starts as neither; once day or night, it stays one of those. The 502.2 check runs in the untap step after phasing and before permanents untap, using the previous active player's spell count (`p.spells`). Daybound DFCs enter transformed if it is night, and a daybound permanent makes it day if it was neither (702.145d); a nightbound permanent makes it night only if there is no daybound permanent (702.145g). Transforms happen immediately, not as an SBA. Ordinary `transform` cannot flip a daybound/nightbound permanent. “Whenever day becomes night or night becomes day” fires only when the designation changes from one to the other, not from neither. The Celestus toggle and “if it's neither, it becomes day as ~ enters” parse. Old Innistrad werewolves use the shared “no spells / a player has cast two or more spells last turn” upkeep conditions (total spells last turn, not only the previous active player). The AI prefers night when it controls daybound or nightbound permanents and does not stall spells just to force night. A Day/Night chip is shown in the header.
- Shared-piece sweep (engine hooks and templates that unlock multiple cards): phase in/out verbs and `phasesIn` / `phasesOut` events, including plural “phase out”; en-Kor-style next-N-damage redirect (`redirectNext`); stack copies of “copy target instant or sorcery spell” (Twincast family) and “when you next cast an instant or sorcery this turn, copy that spell” (`nextCopyIS` / existing `g.nextIS`); “target player takes an extra turn after this one”; Final Fortune’s “at the beginning of that turn’s end step, you lose the game”. Unique one-offs (Tovolar, “permanents can't phase in”, coin-flip extra turns, ability copies, etc.) stayed fail-closed.

Not in this PR: the P5 AI card-script hook (plan only, in the work notes); remaining unique copy-except, EOC, would/instead, phase, stack-copy, and extra-turn tails.



### Done in popular Batch 1

Popular-card Batch 1 PR [#40](https://github.com/adimego/mtg-commander/pull/40) (the 29 Limited cards in the positional top 250 by `edhrec_rank`), 2026-11-26. Support +63 to **17,846 / 32,643 (54.7%)**. Official precons stayed 100/100. 804 tests.

Top-N (positional among ranked commander-legal cards, same corpus as the support reports):

- Top 100: 93/100 (93.0%) → **100/100 (100%)**
- Top 250: 221/250 (88.4%) → **250/250 (100%)**
- Top 500: 419/500 (83.8%) → **449/500 (89.8%)**
- Top 1,000: 786/1,000 (78.6%) → **817/1,000 (81.7%)**

All 29 Batch 1 cards classify `auto` from official Oracle. The extra +34 corpus flips are spill from the shared hooks (channel-for-legendaries, land-type grants, imprint mana, exile-from-hand alt costs, and so on).

Shared hooks (hand-written compiler + engine, no AI-written scripts):

- “Each land is a Swamp/Forest in addition to its other land types” (`addLandType`), composing with printed types and with each other (Urborg, Yavimaya).
- Channel cost reduction “this ability costs {1} less to activate for each legendary creature you control” (`lessLegend`) — Boseiju, Otawara, Takenuma, and the other channel lands.
- Protection from everything as a player flag (`protAll`) that stops targeting and damage but does not lock life or phase permanents (The One Ring; distinct from Teferi’s Protection).
- Mana-drain “at the beginning of your next main phase, add {C} equal to that spell’s mana value” (`delayMain`), snapshotting MV when the spell is countered.
- Windfall; Victimize’s two-target / sacrifice / return; imprint exile from hand plus `IMPRINT` mana (Chrome Mox); Mox Diamond’s “discard a land or it never enters”; Gemstone Caverns luck counters (`leylineLuck`, `luckAny`).
- `LEGEND_CP` / `EACH_COLOR` mana (Mox Amber, Bloom Tender, Nykthos devotion with `{2}, {T}`); uncounterable typal/legendary mana (`*Unc`, Delighted Halfling, Cavern of Souls, Rhythm of the Wild).
- Force of Will `exileAlt.life`; “choose new targets for target spell or ability” (`retarget`, CR 115.7d — current targets stay legal); bounce a spell or a permanent (Sink into Stupor); Food-or-Treasure (`tokenOr`); granting a dies-return ability (`gainAbil`) with an LKI snapshot so the trigger still exists after `leave()` clears CEs (Malakir Rebirth); Grand Abolisher (`oppsCantAct`) also shutting off auto mana abilities of artifacts, creatures, and enchantments via `tapForMana` / `planPayment`.

The AI has sensible defaults for each of those may/pick/search/retarget decisions. Script-kind `retarget` / `commandeer` still dispatch through `scriptOp` so Redirect Lightning and Commandeer keep working.


### Done in popular Batch 2

Popular-card Batch 2 PR [#41](https://github.com/adimego/mtg-commander/pull/41) (the 51 remaining Limited cards in the positional top 500 by `edhrec_rank`), 2026-11-26. Support +137 to **17,983 / 32,643 (55.1%)**. Official precons stayed 100/100. 820 tests. No card from this batch was deferred.

Top-N (positional among ranked commander-legal cards, same corpus as the support reports):

- Top 100: **100/100 (100%)** (unchanged)
- Top 250: **250/250 (100%)** (unchanged)
- Top 500: 449/500 (89.8%) → **500/500 (100%)**
- Top 1,000: 817/1,000 (81.7%) → **874/1,000 (87.4%)**

All 51 Batch 2 cards classify `auto` from official Oracle. The extra +86 corpus flips are spill from the shared hooks (Panharmonicon-likes, play-from-top, additional lands, pacts, Enduring typeline, mana-with-cost, and so on). Tempt with Discovery (rank 909) was already parked for vote/offer UI and was not in this batch.

Shared hooks (hand-written compiler + engine, no AI-written scripts):

- Panharmonicon (`etbACTrigTwice`): an artifact or creature entering causes a trigger of a permanent you control an additional time.
- Play from the top (Bolas's Citadel, Mystic Forge): lands and spells from library top; Citadel pays life equal to mana value rather than the mana cost.
- Seedborn Muse / Dryad / Azusa: opponents' untap steps (`oppUntapAll` / `oppUntapSelf` / `oppUntapArts`) and additional land drops (`noMaxHand` with negative n).
- Academy Manufactor (`manufactor` / `oneOfEachCFT`): a Clue, Food, or Treasure becomes one of each.
- Maskwood Nexus (`allCreatureTypes` / changeling) without recursing `def()` on the subject.
- Enduring (`retAsEnch` / `asEnch`): returns from the graveyard as a noncreature enchantment; a second death does not return it. Dies `ifc` uses LKI/`evCard` when the source has left the battlefield.
- Pacts (`pactPay` delayed upkeep; pay or lose), Silence (`silenceT`), Force of Negation exile-if-countered, Damn no-regenerate, Mental Misstep exact MV, Entomb to graveyard.
- Arena of Glory and other mana abilities with an extra cost / exert (`autoMana` pays `m.cost`; grammar and compile agree).
- Cabal Ritual threshold is compiled as if/else so the 5-mana add replaces, rather than stacks with, the 3-mana add.
- Underworld Breach grants escape dynamically (`gyEscape`) to nonland cards in the owner's graveyard.
- Unique handwritten CardScripts: Sylvan Library, Syr Konrad, Etali, Ragavan, Finale of Devastation, The Ozolith, Dauthi Voidwalker (`exileVoid`), Kutzil, Living Death, Thassa's Oracle, Entish Restoration.

### Done in popular Batch 3

Popular-card Batch 3 (the 114 remaining Limited cards in the positional top 1,000 by `edhrec_rank`), 2026-12-16. **106 cards fully supported, 8 deferred** (below). Measured with the current Oracle bulk: corpus **17,998 / 32,318 (55.7%)** (auto 17,837, builtin 161). At the start of Batch 3 the same measurement gave 17,892 / 32,318 (55.4%) and top 1,000 886/1,000. The older 32,643 corpus figure above came from an earlier bulk download; the method is unchanged.

Top-N (positional among ranked commander-legal cards):

- Top 100 / 250 / 500: **100%** (unchanged)
- Top 1,000: 886/1,000 (88.6%) → **992/1,000 (99.2%)**
- Top 2,000: 1,498 → **1,604/2,000**
- Top 5,000: 3,013 → **3,119/5,000**

Official precons stayed 100/100.

Supported in Batch 3 (106): Terror of the Peaks; Veil of Summer; Valakut Awakening // Valakut Stoneforge; Necropotence; Green Sun's Zenith; Wishclaw Talisman; Ripples of Undeath; Gitaxian Probe; The Reaver Cleaver; Return the Favor; Emergence Zone; Sword of Feast and Famine; Mindbreak Trap; Second Harvest; Talon Gates of Madara; Maze of Ith; Goblin Anarchomancer; Saw in Half; Curiosity; Brotherhood Regalia; Grave Pact; Unbreakable Formation; Thespian's Stage; Six; Champion of Lambholt; Tibalt's Trickery; Hydroelectric Specimen // Hydroelectric Laboratory; Strionic Resonator; Trouble in Pairs; Banner of Kinship; Ancient Copper Dragon; Archdruid's Charm; Torment of Hailfire; Tribute to the World Tree; The Earth Crystal; Imp's Mischief; Rite of Flame; Plaguecrafter; Altar of Dementia; Borne Upon a Wind; Into the Flood Maw; Sea Gate Restoration // Sea Gate, Reborn; Windbrisk Heights; Midnight Clock; Sphere of Safety; Terrasymbiosis; Archivist of Oghma; Whip of Erebos; Imperial Recruiter; Castle Garenbrig; Lion's Eye Diamond; Mossborn Hydra; Mockingbird; Flare of Fortitude; Spelunking; Mirari's Wake; Forbidden Orchard; Imprisoned in the Moon; Kaya's Ghostform; Bloodchief Ascension; The Soul Stone; Isochron Scepter; Eldritch Evolution; Drannith Magistrate; Urza, Lord High Artificer; Buster Sword; Aurelia, the Warleader; Ranger-Captain of Eos; Etali, Primal Conqueror // Etali, Primal Sickness; Mizzix's Mastery; Urza's Tower; Wonder; Urza's Mine; Urza's Power Plant; Ashaya, Soul of the Wild; Beseech the Mirror; Monument to Endurance; Reconnaissance; Thousand-Year Elixir; Bloodletter of Aclazotz; Delney, Streetwise Lookout; Breach the Multiverse; Kodama of the West Tree; Burgeoning; Scrap Trawler; Tragic Slip; Bristly Bill, Spine Sower; Tainted Pact; Grim Hireling; Sword of Hearth and Home; Throne of Eldraine; Archway of Innovation; Demonic Consultation; Field of Ruin; Approach of the Second Sun; Krenko, Tin Street Kingpin; Excalibur, Sword of Eden; Agadeem's Awakening // Agadeem, the Undercrypt; Coat of Arms; Mechanized Production; Restoration Magic; Chain of Vapor; Last March of the Ents; Eerie Interlude; Dusk // Dawn; Kardur, Doomscourge.

Birgi, God of Storytelling // Harnfel, Horn of Bounty, Curse of Opulence, and Springheart Nantuko were supported in the engine cleanup Phase 3d (small mechanics: enchant player, boast, bestow).

#### Deferred from popular Batch 3 (still Limited)

| Card | Why it was deferred |
|---|---|
| Boromir, Warden of the Tower | "The Ring tempts you" is not modelled. |
| Caged Sun | "If a land's ability causes you to add one or more mana of the chosen color" is not exact when a land produces flexible/any-color mana, because the color is chosen later. The current hook would add the extra whenever the produced mana could include the chosen color. |
| Opposition Agent | Controlling an opponent while they search their library is not modelled. |
| Tempt with Discovery | Tempting offer is parked (vote/offer choices). |

### Done in popular Batch 4a

Popular-card Batch 4a (PR 1 of 7 for ranks 1,001–2,000: spree and other modal spells, reconfigure, trigger doublers/blockers, graveyard casting, top-of-library cards, plus Apex Devastator), 2026-12-16. **36 of 37 cards fully supported, 1 deferred** (below). Corpus **18,042 / 32,318 (55.8%)** (auto 17,881, builtin 161), up from 17,998. The 8 extra corpus cards came from the new shared rules (generic spree, reconfigure): Armguard Familiar, Bronzeplate Boar, Caught in the Crossfire, Explosive Derailment, Leech Gauntlet, Phantom Interference, Rabbit Battery, Webspinner Cuff. No card that was supported before lost support.

Top-N (positional among ranked commander-legal cards):

- Top 100 / 250 / 500: **100%** (unchanged); top 1,000: 992/1,000 (unchanged)
- Top 2,000: 1,604 → **1,640/2,000**
- Top 5,000: 3,119 → **3,155/5,000**

Official precons stayed 100/100.

New shared rules: spree (each chosen mode adds its cost; at least the cheapest mode is required, also when checking whether the spell can be cast); pawprint modes ("up to five {P} worth"); reconfigure (attach/unattach as a sorcery; not a creature while attached); cascade any number of times; granted flashback for a card's mana cost (cards with no mana cost can't use it); "triggers an additional time" for colorless sources, creatures dying (with look-back when the doubler dies at the same time), a filtered permanent entering, and an equipped creature; Elesh Norn-style ETB trigger suppression (also covers hideaway, squad and evoke triggers); play lands / cast spells from the top with a condition or filter; Case "to solve"/"solved"; X-sized target counts use the X chosen while casting.

Supported in Batch 4a (36): Three Steps Ahead; Great Train Heist; Requisition Raid; Insatiable Avarice; Smuggler's Surprise; Lively Dirge; Season of Gathering; Kozilek's Command; Rankle, Master of Pranks; Drown in the Loch; Flame of Anor; Heliod's Intervention; Warping Wail; Koma, Cosmos Serpent; Lizard Blades; Lion Sash; The Reality Chip; Elesh Norn, Mother of Machines; Echoes of Eternity; Teysa Karlov; Drivnod, Carnage Dominus; Starfield Vocalist; Cloud, Midgar Mercenary; Traveling Chocobo; Kambal, Profiteering Mayor; Rosie Cotton of South Lane; Snapcaster Mage; Flashback; Past in Flames; Chainer, Nightmare Adept; Case of the Locked Hothouse; Crystal Skull, Isu Spyglass; Abundance; Scroll Rack; Teferi's Puzzle Box; Apex Devastator.

#### Deferred from popular Batch 4a (still Limited)

| Card | Why it was deferred |
|---|---|
| Urabrask // The Great Work | Chapter III lets you cast instants and sorceries from *any* graveyard (including opponents'). The engine only casts from your own zones, so this can't be exact yet. |

### Done in popular Batch 4b

Popular-card Batch 4b (PR #54, 2 of 7 for ranks 1,001–2,000: replacement effects and rules — token replacements, counters, damage/prevention, zone replacements), 2026-12-16. **All 38 cards fully supported, none deferred** (the 37 planned cards plus Peregrin Took, which was deferred from Batch 3). Corpus **18,080 / 32,318 (55.9%)** (auto 17,919, builtin 161), up from 18,042. No card that was supported before lost support.

Top-N (positional among ranked commander-legal cards):

- Top 100 / 250 / 500: **100%** (unchanged); top 1,000: 992 → **993/1,000** (Peregrin Took)
- Top 2,000: 1,640 → **1,678/2,000**
- Top 5,000: 3,155 → **3,193/5,000**

Official precons stayed 100/100.

New shared rules: every token creation now goes through one replacement point, grouped into creation events, so "plus an additional …" and doubling apply once per event (this is what made Peregrin Took exact); counters a permanent enters with go through counter replacements; counters on players (poison, experience) go through counter replacements; cards discarded, milled, surveilled or otherwise put into a graveyard outside `moveCard` now go through graveyard replacements; mill counts go through mill replacements; state triggers (Dark Depths).

Supported in Batch 4b (38): Chatterfang, Squirrel General; Primal Vigor; Stridehangar Automaton; Peregrin Took; Kalonian Hydra; Vorinclex, Monstrous Raider; All Will Be One; Ominous Seas; Lae'zel, Vlaakith's Champion; Dark Depths; Twitching Doll; Corpsejack Menace; Twenty-Toed Toad; Gift of the Viper; Contagion Engine; Arwen, Weaver of Hope; Gisela, Blade of Goldnight; Deflecting Palm; Vigor; Dolmen Gate; Caduceus, Staff of Hermes; Obscuring Haze; Gratuitous Violence; Artist's Talent; Ojer Axonil, Deepest Might // Temple of Power; Losheel, Clockwork Scholar; Crystal Barricade; Mutational Advantage; The Darkness Crystal; Kozilek, Butcher of Truth; Notion Thief; Valgavoth, Terror Eater; The Water Crystal; Ulamog, the Infinite Gyre; Meren of Clan Nel Toth; It That Betrays; Tergrid, God of Fright // Tergrid's Lantern; Walk-In Closet // Forgotten Cellar.

#### Deferred from popular Batch 4b (still Limited)

None.

### Batch 4 exactness follow-up (after 4b)

Exact-Oracle follow-up to Batches 4a/4b. Support numbers unchanged (corpus 18,080 / 32,318; top 2,000 1,678).

- Deflecting Palm: the player already chose the source through a pick prompt; sources offered now include cards in graveyards, exile, the command zone and your hand (not only the battlefield and stack), and the reflected damage goes to the source's controller (spell controller on the stack, last controller for a source that left play), not its owner. Leyline Tyrant's dies-trigger damage now names Leyline Tyrant as its source.
- Proliferate: the controller chooses any number of permanents and/or players with counters (players appear as buttons in the pick dialog), including their own poison and experience counters and energy; every proliferate (engine op, Mutational Advantage, Tidus, Tromell) uses this choice. The AI picks sensibly.
- Valgavoth, Terror Eater: "a card you didn't control" is judged by the card's controller before it would go to the graveyard (control changes exist in the engine).
- Audit: Heliod's Intervention "destroy X target artifacts and/or enchantments" allowed fewer than X targets; it now needs exactly X unless fewer legal targets exist. Kozilek's Command / Heliod's Intervention X-target slots raised from 12 to 60 / 40.

### Popular Batch 4c (mana, costs, combat)

Supported in Batch 4c (45 of 50): Nyxbloom Ancient; Mana Reflection; Kinnan, Bonder Prodigy; Vorinclex, Voice of Hunger; Extraplanar Lens; Vivi Ornitier; Cascading Cataracts; Relic of Sauron; Gwenna, Eyes of Gaea; Great Hall of the Citadel; Power Depot; Maelstrom of the Spirit Dragon; Eldrazi Temple; Shrine of the Forsaken Gods; The Grey Havens; Codsworth, Handy Helper; Carpet of Flowers; Chromatic Orrery; Savage Ventmaw; Neheb, the Eternal; Training Grounds; Nightscape Familiar; Forge Anew; Cavern-Hoard Dragon; Forensic Gadgeteer; Baleful Mastery; Morophon, the Boundless; Call the Coppercoats; Defense Grid; As Foretold; Aven Interrupter; Razorkin Needlehead; Herald of Secret Streams; Silent Arbiter; The Black Gate; Alexios, Deimos of Kosmos; Crawlspace; Sting, the Glinting Dagger; Void Winnower; Tetsuko Umezawa, Fugitive; Gingerbrute; Brave the Sands; Kazuul, Tyrant of the Cliffs; Archetype of Imagination; Port Razer.

#### Deferred from popular Batch 4c (still Limited)

K'rrik, Son of Yawgmoth; March of Swirling Mist; Defiler of Vigor; and Norn's Annex were supported in the engine cleanup Phase 3a (casting and combat choice primitives).

- Agatha's Soul Cauldron: granting "all activated abilities of all creature cards exiled with" it to creatures with +1/+1 counters needs granted-ability copying (including abilities that refer to the exiled card) that the engine can't do exactly yet.

Audit fixes shipped with 4c:
- Razorkin Needlehead: its "opponent draws a card" trigger dealt 1 damage to Razorkin itself; it now damages the opponent who drew.
- Davriel, Rogue Shadowmage: same bug ("deals 2 damage to them" hit Davriel); fixed.
- Alternative costs ("you may … rather than pay this spell's mana cost": Baleful Mastery, Fireblast, Daze, Gush, the Borderposts, the Flares, etc., 33 supported cards) could not be chosen in the game UI; the cast dialog now offers them.
- "X target" spells other than Heliod's Intervention (fixed in #55) still let you choose fewer than X targets.

Known approximations (pre-existing): Propaganda / Ghostly Prison / Sphere of Safety attack taxes are paid automatically whenever the attacker can pay; the attacker isn't asked whether to pay.

### Exactness fixes after 4c (PR #57)

- "X target …" (not "up to X target …"): every supported spell or ability with such a target group now needs exactly X targets, unless fewer legal targets exist (same rule as the Heliod's Intervention fix in #55). About 36 cards were affected, including By Force, Curse of the Swine, Candelabra of Tawnos, Death Denied, Reality Spasm and Shigeki's channel. "Up to X target" still allows fewer.
- Propaganda, Ghostly Prison and Sphere of Safety: a human attacking player is now asked, for each attacking creature, whether to pay that creature's attack tax. A creature whose tax isn't paid doesn't attack. Creatures that must attack, and AI attackers, still pay automatically when they can.

### Popular Batch 4d (copy effects; search and look-at-top)

Supported in Batch 4d (43 of 47, plus Twinning Staff since the engine cleanup Phase 2a, and Silent Hallcreeper since the engine cleanup Phase 2d): Silent Hallcreeper; Sakashima of a Thousand Faces; Thousand-Year Storm; Rings of Brighthearth; Phantasmal Image; Feldon of the Third Path; Illusionist's Bracers; The Scarab God; Molten Duplication; Jaxis, the Troublemaker; Vaultborn Tyrant; Jin-Gitaxias, Progress Tyrant; Delina, Wild Mage; Lithoform Engine; Lazotep Quarry; For the Common Good; Auton Soldier; Krosan Verge; Mishra's Bauble; Recruiter of the Guard; Twilight Prophet; Dark Confidant; Scapeshift; Wandering Archaic // Explore the Vastlands; Genesis Wave; Bonehoard Dracosaur; Waterlogged Teachings // Inundated Archive; Grisly Salvage; Coiling Oracle; Fauna Shaman; Planar Genesis; Fomori Vault; Consuming Aberration; Traverse the Outlands; Moonsilver Key; Praetor's Grasp; Hoarding Broodlord; Shigeki, Jukai Visionary; Circuitous Route; Demonic Counsel; Monster Manual // Zoological Study; Wild Magic Surge; Party Thrasher.

#### Deferred from popular Batch 4d (still Limited)

Gifts Ungiven and Scheming Symmetry were supported in the engine cleanup Phase 3c (shared opponent-choice prompt).

- Invasion of Ikoria // Zilortha, Apex of Ikoria: Zilortha's "for each non-Human creature you control, you may have that creature assign its combat damage as though it weren't blocked" is now modelled (engine cleanup Phase 3a, per-creature choice during combat damage assignment). The card stays deferred because Siege battles are not modelled: a Siege enters with no defense counters, no opponent is chosen to protect it, it can't be attacked, and it is never defeated and cast transformed. The Siege is only fully supported if the battle rules and both faces are.

Fixes shipped with 4d:
- Jin-Gitaxias, Progress Tyrant: "triggers only once each turn" was tracked once per permanent, so its copy trigger used up its counter trigger for the turn. It's now tracked per trigger.
- Demonic Counsel: the generic Demon search stayed in place next to the delirium script, so it searched twice. It now searches once.
- Genesis Wave: revealed cards were removed from the library before the choice and lost. They now go to the battlefield or graveyard correctly.
- Bonehoard Dracosaur: creating the Treasure token crashed the game (unknown token). Fixed.
- Back-face and adventure lines (prefixed "back face:" / "adventure:") were only added after card scripts ran, so scripts couldn't support them. Scripts now get a second pass over those lines (Explore the Vastlands, Zoological Study).
- "Return this permanent to its owner's hand" as an activation cost (Shigeki, Jukai Visionary; also Rootha, Mercurial Artist) did nothing, so the permanent stayed on the battlefield. It now returns to hand as the ability is activated.

Known approximations (pre-existing): fixed before Batch 4f; see "Exactness fixes before Batch 4f".

### Popular Batch 4e (granted abilities and type changes)

Supported in Batch 4e (29 of 30 tried: the 29 group-L cards plus Deadeye Navigator): Mirror Entity; Herd Heirloom; Destiny Spinner; Triumph of the Hordes; Akroma's Memorial; Undying Malice; Mikaeus, the Unhallowed; Legolas's Quick Reflexes; Fake Your Own Death; Feign Death; Odric, Lunarch Marshal; Ophidian Eye; Blood Moon; Allosaurus Shepherd; Mirror Box; Leyline of the Guildpact; Kaldra Compleat; Supernatural Stamina; Song of the Dryads; Power Fist; Passionate Archaeologist; Valgavoth's Lair; Sticky Fingers; Multiversal Passage; Inkmoth Nexus; Witness Protection; Drana and Linvala; Maha, Its Feathers Night; Deadeye Navigator.

Deadeye Navigator: soulbond pairing already existed. While paired, both creatures now get "{1}{U}: Exile this creature, then return it to the battlefield under your control" as a layer effect, so it appears and disappears with the pairing. Pairs also break when either creature changes controller ("for as long as you control both of them"), which wasn't handled before. A blinked creature enters again, so soulbond may pair it again.

#### Deferred from popular Batch 4e (still Limited)

- Not Dead After All: it creates a Wicked Role token attached to the returned creature. Role tokens are parked (Batch 4 default), so the card can't be fully supported yet.

Known approximation (pre-existing, affects commander interactions): when a commander would go to its owner's graveyard or exile, the engine always moves it to the command zone. The rules let the owner choose. So if a commander dies with Feign Death, Undying Malice, Fake Your Own Death or Supernatural Stamina's granted ability, or is blinked with Deadeye Navigator, it goes to the command zone and doesn't return, even if its owner would have left it in the graveyard or exile to bring it back.

Fixed before Batch 4f; see "Exactness fixes before Batch 4f".

### Exactness fixes before Batch 4f

- Commander command zone (CR 903.9a): a commander that goes to a graveyard or exile is now put there. The next time state-based actions are checked, its owner may put it into the command zone. A human owner is asked ("… is in your graveyard/exile. Put it into the command zone?"). The question is asked once per arrival, and again if the commander leaves and comes back. Because the check happens after a spell or ability finishes resolving, a commander blinked by Deadeye Navigator is exiled and returns before the choice, so no choice comes up and it returns, as the rules say. A commander that dies with Feign Death, Undying Malice, Fake Your Own Death or Supernatural Stamina's granted ability stays in the graveyard if its owner declines, and the dies trigger returns it. An AI owner leaves the commander where a waiting trigger, delayed trigger or linked exile (Oblivion Ring-style, Palace Jailer, end-of-turn flicker) will bring it back; otherwise it puts the commander into the command zone.
- Deflecting Palm: choosing a source isn't targeting, and a card in a hidden zone may be chosen (CR 101.4a). Sources offered now also include cards in every player's hand and library. The chooser sees those cards face down in the pick dialog.
- Older myriad (soc.ts; used by printed myriad and by myriad granted by effects): for each opponent other than the defending player, the controller is now asked whether to create the token ("you may"). If an opponent controls a planeswalker that can be attacked, the controller chooses whether the token attacks that player or one of those planeswalkers. The newer 4d myriad (Auton Soldier) no longer offers planeswalkers that can't be attacked.
- Face-down exiled cards (CR 406.3): the exile viewer and pick dialogs now show a face-down card back to players who aren't allowed to look at the card. The engine tracks who has looked at each face-down exiled card: the caster of Praetor's Grasp and Hoarding Broodlord (who searched), the hideaway controller (Fight Rigging), Ugin the Ineffable's controller ("look at it"), a player who may play the card, a foretold card's owner, and the Abstract Performance caster once they look at the other pile. Someone allowed to look keeps being allowed while the card stays exiled; the record is cleared when the card leaves exile or is turned face up.

Remaining, recorded: CR 903.9b lets a commander that would be put into its owner's hand or library go to the command zone instead. The engine doesn't offer that choice; the commander goes to the hand or library.

### Popular Batch 4f (first half of group O by rank)

Supported in Batch 4f (78 of 90): Kodama of the East Tree; Noxious Gearhulk; Portal to Phyrexia; Wurmcoil Engine; Ocelot Pride; Hunter's Insight; Mesmeric Orb; City of Traitors; Skrelv, Defector Mite; Well of Lost Dreams; Shalai, Voice of Plenty; Anim Pakal, Thousandth Moon; Crackle with Power; Suture Priest; Summon: Bahamut; Nezahal, Primal Tide; Wan Shi Tong, Librarian; Sephiroth, Fabled SOLDIER // Sephiroth, One-Winged Angel; Spymaster's Vault; Homeward Path; Kediss, Emberclaw Familiar; Mount Doom; Siren Stormtamer; Zopandrel, Hunger Dominus; Amulet of Vigor; Full Throttle; Liberator, Urza's Battlethopter; Haliya, Guided by Light; Valakut, the Molten Pinnacle; Vexing Bauble; Defense of the Heart; Balefire Dragon; Peer into the Abyss; Staff of Compleation; Keeper of the Accord; Ad Nauseam; Finale of Revelation; Bulk Up; Unleash Fury; Legion Leadership // Legion Stronghold; Giver of Runes; Electrodominance; Ghostly Pilferer; Misdirection; Spellskite; No Mercy; Delayed Blast Fireball; Shatterskull Smashing // Shatterskull, the Hammer Pass; Guide of Souls; Arid Archway; Dark Deal; Eldrazi Monument; Mantle of the Ancients; Triskaidekaphile; Terastodon; Elixir of Immortality; Thalia, Heretic Cathar; Long River's Pull; Ancient Silver Dragon; Sneak Attack; Rebuff the Wicked; Temur Battle Rage; Rites of Flourishing; Tortured Existence; Decree of Pain; Frostcliff Siege; Stubborn Denial; In Garruk's Wake; Fell the Mighty; Valakut Exploration; Rumor Gatherer; Dour Port-Mage; Kozilek, the Great Distortion; Creeping Bloodsucker; Phelia, Exuberant Shepherd; Eerie Ultimatum; Tannuk, Memorial Ensign; Unstoppable Slasher.

Portal to Phyrexia's "each opponent sacrifices three creatures of their choice" is kept because each opponent is prompted to choose which creatures to sacrifice, so the choice is exact.

Exactness work inside 4f: library searches that were done by hand-written scripts (Batch 4d searches, Keeper of the Accord, Defense of the Heart, and several older scripted searches) now announce the search, so "whenever an opponent searches their library" (Wan Shi Tong, Librarian) sees them. Dour Port-Mage now records where a leaving permanent went, so a token that dies doesn't count as leaving without dying. Frostcliff Siege now asks for its mode even when it is put onto the battlefield without being cast.

#### Deferred from popular Batch 4f (still Limited)

Necromancy was supported in the engine cleanup Phase 3d (small mechanics).

Charismatic Conqueror, Soul Shatter, Flare of Malice, Painful Quandary, and Patriarch's Bidding were supported in the engine cleanup Phase 3c (shared opponent-choice prompt).

- Aven Mindcensor: replaces an opponent's library search with the top four cards; search replacement isn't implemented.
- Avatar's Wrath: airbend (exile, and the owner may cast it for {2}) isn't implemented.
- Comet Storm: multikicker shares the X value with the printed X, so the number of targets and the damage can't both be exact.
- Ulamog, the Defiler: annihilator X (X = +1/+1 counters), enters with counters based on cards in exile, and its cast trigger makes a target opponent exile half their library; these aren't modelled exactly.

### Exactness fix: commander hand/library choice (CR 903.9b)

- When a commander would be put into its owner's hand or library from anywhere (bounced, tucked, drawn, returned from a graveyard, and so on), its owner may now put it into the command zone instead. The engine notices the zone change between effects, after draws and when state-based actions are checked. A human owner is asked ("… would be put into your hand/library. Put it into the command zone instead?"); during a resolving spell or ability the resolution pauses for the answer. Moving a commander within the library (top to bottom, shuffling) doesn't offer the choice. The AI owner keeps a commander that went to its hand (it can be cast from there without commander tax) and sends a commander that went to its library to the command zone. Tests: tests/commander-hand-library.test.ts (7).
- Known limit: the choice is applied right after the effect that moved the commander finishes, not in the middle of that one effect. If a single effect both puts a commander into a hand or library and then moves it somewhere else, the choice isn't offered for that moment.

### Popular Batch 4g (second half of group O by rank)

Supported in Batch 4g (82 of 90): Malcolm, Alluring Scoundrel; Ashling, Flame Dancer; Renewed Solidarity; Uro, Titan of Nature's Wrath; Goblin Welder; Galadriel's Dismissal; Cultivator Colossus; Parting Gust; Orim's Chant; Desynchronization; Urza's Ruinous Blast; Alesha, Who Laughs at Fate; Maddening Cacophony; Smuggler's Share; Wild-Magic Sorcerer; Teval's Judgment; Run Away Together; Blast Zone; The Skullspore Nexus; Replicating Ring; Thran Power Suit; Runaway Steam-Kin; Knuckles the Echidna; Sword of Truth and Justice; Blood Money; Soulherder; Proft's Eidetic Memory; Daxos, Blessed by the Sun; Fable of the Mirror-Breaker // Reflection of Kiki-Jiki; Charming Prince; Barad-dûr; Overlord of the Hauntwoods; Call Forth the Tempest; The Locust God; Gala Greeters; Blue Sun's Zenith; Humble Defector; Jarad, Golgari Lich Lord; Ghalta and Mavren; Colossal Grave-Reaver; Wedding Ring; Anticausal Vestige; Ancient Brass Dragon; Battle Angels of Tyr; Aurelia, the Law Above; Talion, the Kindly Lord; Massacre Girl; Matzalantli, the Great Door // The Core; Summon: Fenrir; Summon: Titan; Fists of Flame; Halo Fountain; Angel's Grace; Winds of Abandon; Hellkite Courser; Ob Nixilis, the Fallen; Deafening Silence; Venser, Shaper Savant; Hostage Taker; Sunbird's Invocation; Wound Reflection; Temur Sabertooth; Nighthawk Scavenger; Chart a Course; Nasty End; Ainok Strike Leader; The Council of Four; Generous Plunderer; Quartzwood Crasher; Electro, Assaulting Battery; Tyrite Sanctum; Jin-Gitaxias, Core Augur; Ulamog, the Ceaseless Hunger; Pollywog Prodigy; Gleaming Splendor; Intruder Alarm; Dragon's Rage Channeler; Wave Goodbye; The Last Agni Kai; Sword of Fire and Ice; Sword of Forge and Frontier; Brawn

Exactness work inside 4g: legendary instants and sorceries can now be cast only if you control a legendary creature or planeswalker (CR 205.4h), which Urza's Ruinous Blast needs. The "you own" target filter now checks the real owner instead of the controller. Ainok Strike Leader now checks the creatures declared as attackers this turn. Quartzwood Crasher makes one token per damaged player.

#### Deferred from popular Batch 4g (still Limited)

Phyrexian Obliterator, Gix, Yawgmoth Praetor, Palantír of Orthanc, and Rise of the Witch-king were supported in the engine cleanup Phase 3c (shared opponent-choice prompt; the damage event now records the damage source's controller for Phyrexian Obliterator).

Ardenn, Intrepid Archaeologist and Timely Ward were supported in the engine cleanup Phase 3d (small mechanics: attach any number, conditional flash).

### Engine cleanup Phase 2a: unified spell-copy pipeline

- Every spell or ability copy put on the stack now goes through one pipeline (`src/engine/rules/copies.ts`), so copy-count replacement effects apply the same way at every copy site.
- Twinning Staff is now supported: each spell-copying event you would make is replaced by that many copies plus one more, once per event (storm and other multi-copy effects count as one event), and you may choose new targets for the extra copy. Copies of cards (for example "cast a copy") and copies of abilities aren't affected, matching the Oracle text.
- Exactness fix: triggered copies that say "You may choose new targets for the copy" (Swarm Intelligence, Echoes of Eternity, Mirari, Riku of Two Reflections, Cosmic Crucible, and others) kept the original targets without offering new ones. They now offer new targets.
- Newly supported through the copy grammar and conditions: Kitsa, Otterball Elite; Double Vision; Archmage of Echoes; Increasing Vengeance; Expansion // Explosion; Drafna, Founder of Lat-Nam; Stella Lee, Wild Card; plus cards using "Activate only if ~'s power is N or greater", "you've cast N or more spells this turn" and "your first instant or sorcery spell each turn".
- Still limited, waiting on "whenever you copy a spell" triggers or other wording: Kalamax, the Stormsire; Parnesse, the Subtle Brush; The Twelfth Doctor.

### Engine cleanup Phase 3c: shared opponent-choice prompt

- New shared prompt `askPlayer` (`src/engine/rules/ask-player.ts`): a choice is addressed to the player who makes it, human or AI. A human chooser, including a second human sharing the screen, gets the normal decision dialog with a "<name>: your choice" label. An AI chooser uses a card-specific evaluation. Choices made from hidden information (library searches, hands) are marked hidden, and the UI shows a "Pass the device" curtain before another human sees them.
- Damage events now record the damage source and its controller, so "that source's controller" effects are exact.
- Newly supported: Gifts Ungiven; Intuition; Scheming Symmetry; Charismatic Conqueror; Soul Shatter; Flare of Malice; Painful Quandary; Patriarch's Bidding; Rise of the Witch-king; Palantír of Orthanc; Seize the Spotlight; Gix, Yawgmoth Praetor; Phyrexian Obliterator; plus the opponent-choice grammar cards Realms Uncharted, Elemental Teachings, Murmurs from Beyond, and Burning-Rune Demon.

### Engine cleanup Phase 4b: cast from any graveyard, search replacement, airbend

- Urabrask // The Great Work is now supported. Urabrask's {R} ability exiles it and returns it transformed under its owner's control (only as a sorcery and only if you've cast three or more instant and/or sorcery spells this turn). The Great Work's chapter III lets you cast instant and sorcery spells from any graveyard until end of turn, exiles a spell cast this way instead of putting it into a graveyard, then exiles the Saga and returns it front face up. If a card in your own graveyard could also be cast with flashback or another graveyard permission, a separate "Cast … (any graveyard)" button casts it for its mana cost with chapter III's permission.
- Aven Mindcensor is now supported. While an opponent of its controller searches a library, that search can find only cards among the top four cards of that library. The top four are fixed when the search begins, so a search that finds two cards one after the other (Krosan Verge) uses the same four cards. Every library search in the engine goes through this check, including fetch lands, transmute, and searches of another player's library.
- Avatar's Wrath is now supported. It airbends every creature except the chosen one: each is exiled, and while it stays exiled its owner may cast it for {2} rather than its mana cost (shown as an "Airbend {2}" button). Until your next turn, your opponents can't cast spells from anywhere other than their hands. Avatar's Wrath itself is exiled.
- Also supported by the airbend permission: Aang, the Last Airbender; Glider Staff; Airbender Ascension; Airbending Lesson; Whirlwind Technique; Airbender's Reversal; Appa, Steadfast Guardian; Appa, Loyal Sky Bison; Aang, Airbending Master; Monk Gyatso; Aang, Swift Savior // Aang and La, Ocean's Fury. Each of those cards' other lines was already modelled, or is modelled here (Appa's "whenever you cast a spell from exile", Aang, Airbending Master's experience counters and "leave the battlefield without dying", Monk Gyatso's optional airbend of the creature that became the target, and Aang and La's attack trigger).
- Still Limited, because airbend is not the only missing piece:
  - The Legend of Yangchen // Avatar Yangchen: chapter I has each player, starting with you, choose up to one permanent with mana value 3 or greater from among permanents your opponents control and exile those permanents. That shared choice is not modelled. The back face's "whenever you cast your second spell each turn, airbend up to one other target nonland permanent" is also unparsed.
  - Avatar Aang // Aang, Master of Elements: firebending 2, the "whenever you waterbend, earthbend, firebend, or airbend" trigger, and the back-face cost reduction are not modelled.
- Coverage: corpus 18,848 → 18,862 / 32,318; top 2,000 1,982 → 1,985; top 3,000 2,529 → 2,534; top 5,000 3,557 → 3,567; top 1,000 unchanged at 996. No previously supported card lost support.
