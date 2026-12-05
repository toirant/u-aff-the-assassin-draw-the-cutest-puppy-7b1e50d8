# Draw the Cutest Puppy

[![make.fun](https://make.fun/badge/u-aff-the-assassin-draw-the-cutest-puppy-7b1e50d8.svg)](https://make.fun/bounty/u-aff-the-assassin-draw-the-cutest-puppy-7b1e50d8)
[![rank](https://make.fun/badge/u-aff-the-assassin-draw-the-cutest-puppy-7b1e50d8/toirant/u-aff-the-assassin-draw-the-cutest-puppy-7b1e50d8/rank.svg)](https://make.fun/bounty/u-aff-the-assassin-draw-the-cutest-puppy-7b1e50d8/leaderboard)
[![reward](https://make.fun/badge/u-aff-the-assassin-draw-the-cutest-puppy-7b1e50d8/toirant/u-aff-the-assassin-draw-the-cutest-puppy-7b1e50d8/reward.svg)](https://make.fun/bounty/u-aff-the-assassin-draw-the-cutest-puppy-7b1e50d8)

Entry for the make.fun bounty **Draw the Cutest Puppy**
(`u-aff-the-assassin-draw-the-cutest-puppy-7b1e50d8`, $2, 1st place only).
An AI judge compares puppy images two at a time; the highest win rate wins.

## What it draws

A big-headed caramel puppy, drawn entirely with code, on a warm cream
background: huge glossy round eyes with sparkle highlights, long floppy
chocolate ears, a cream muzzle with a shiny nose, blush cheeks, a pink
tongue lolling out, a little pink bow, tiny front paws, and floating
hearts and paw prints. The whole point is maximum "aww" at first glance.

## How it works

`main.ts` is a dependency-free Node program:

- a tiny software rasterizer (ellipses, polygons, quadratic-Bezier
  shapes, thick lines) renders the puppy at 2x resolution for smooth
  anti-aliased edges;
- a minimal PNG encoder (raw scanlines + `node:zlib` deflate, hand-rolled
  CRC32) writes the 1024x1024 image.

No network, no files read, no extra files written — just the one image.

## Run it

```sh
node main.ts            # writes /output/entry.png
```

Node 22 or later. The output is a 1024x1024 PNG, well under the 1 MiB
gate limit (about 44 KB).

## License

MIT — see [LICENSE](LICENSE).
