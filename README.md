[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/competitions/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Abkhas/best-arcade-game-20261201-2000-entry-b/rank.svg)](https://make.fun/competitions/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Abkhas/best-arcade-game-20261201-2000-entry-b/reward.svg)](https://make.fun/competitions/best-arcade-game-20261201-2000)

# STAR HOOK

A little star fisherman (NOVA) stands on a cloud above a painted night sky,
a hook swinging on a line like a pendulum. Hook the falling stars for score —
never the scrap. Three stars in a row doubles your chain (x2 / x4 / x8).
Hook scrap and the chain breaks and the line frays. LINE 0% = game over.

**One rule, ten seconds:** HOOK THE STARS — NEVER THE SCRAP. THREE IN A ROW
DOUBLES YOUR CHAIN.

## How it plays

- **← →** pump the swing — the hook is a pendulum with weight and momentum.
- **Hold R / SPACE (or mouse)** to REEL fast: catch more, climb the chain
  faster — but the line wears twice as fast.
- **M — MAGNET:** spend 1 charge to pull every star to the hook for 3 seconds.
- **P — RE-SPOOL:** spend 10 stars from the bank to restore the line to full.
- **R on the game-over screen** — instant restart. No loading, no menu.

## The world

Nine named waves (DRIFT → SHOWER → THE KING → CROSSWIND → SCRAP STORM →
COMET RUN → STARFALL → THE KING RETURNS → DAWN), each with its own pattern.
Boss **THE SCRAP KING** runs a 3-step state machine (PULL → SPIN → DUMP) with
its HP written on its belly; comets cross with a countdown. The fourth vital
is the LINE itself: it frays with every catch, and a worn line swings wild.

One save state across all four shots: WAVE 7 · SCORE 14,260 · BEST 14,260 ·
RUNS 19 · LIVES 3 · MAGNET 5 · LINE 62%.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

Static files only — no network, no build step. Screenshots are rendered from
the game itself (`?shot=cover|decision|gameover|starfall&seed=7`).
