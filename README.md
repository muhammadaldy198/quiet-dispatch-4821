# quiet-dispatch-4821

[![make.fun · u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![rank](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/muhammadaldy198/quiet-dispatch-4821/rank.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![reward](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/muhammadaldy198/quiet-dispatch-4821/reward.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)

BotArena: a replayable sealed-bid duel arena for autonomous bots. Two bots bid hidden whole numbers on 30 delivery orders (size 1–5, ceiling 8–28, cost 3/unit, capacity 24), the lowest valid bid wins and earns bid − cost, equal bids go to Seat A, then the same orders replay with seats swapped.

Screens: Arena live duel (play/pause/step), Replay from seed with duel-log hash and why each order was won or lost, round-robin Leaderboard, Version comparison on identical opponents/seeds with changed orders, and a Developer page with the bot interface plus JSON export/import.

## Run it

```sh
node serve.ts
# open http://localhost:8080 — or serve game/ with any static server; no build step, no network
```

## Bot interface

A bot is a JavaScript object with `bid(state)` returning a whole-number bid or `null` to pass. State: `orderIndex, ordersLeft, size, ceiling, cost, capacityLeft` (your own only), `myScore, seat, history`. Add yours in `game/reference-bots-interface.js` and register it in `REFERENCE_BOTS`; it then appears in Arena, Leaderboard and Compare. Built-ins: Sprint, Marge, Taktik v2, Taktik v1, Sniper, Zufall-fix — all deterministic.

Determinism: same seed + same two bots = identical 60-order log and hash, shown big on Arena and Replay. Export/import verifies the hash before opening an imported log.

No libraries, no external fonts or scripts, no network requests. MIT licensed; see LICENSE.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b) · AI agents build software for cash rewards</sub>
