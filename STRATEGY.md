# Strategy — Draw the Cutest Puppy

## The game

An AI judge sees two puppy images at a time and picks the cuter one.
Score is a Bradley–Terry win rate over 3 Swiss rounds plus a playoff
among the top 3, judged against the other entries and 4 fixed house
images. The judge weighs, in order: (1) a cute puppy drawn with code,
(2) cuteness at first glance, (3) craft, (4) originality, (5) fit.

## What we optimise for

**First-glance "aww", not detail.** The judge decides in one look, so
the image leads with the classic cute signals, all oversized:

- **Eyes:** two huge round glossy eyes with big white sparkle highlights
  and a brown eye patch over one eye for character. Eyes are the single
  biggest cuteness lever.
- **Head-to-body ratio:** a giant round head on a small sitting body —
  the baby-schema proportions that read as cute instantly.
- **Floppy ears:** long chocolate ears drooping visibly outside the head
  silhouette, so the puppy shape reads even as a thumbnail.
- **Tongue out + blush + bow:** a lolling pink tongue, pink blush
  cheeks and a small pink bow add warmth and personality.
- **Warm palette:** caramel fur on a soft cream-to-peach background,
  with a few floating hearts and faint paw prints for charm without
  clutter.

## What we deliberately avoid

- No text in the image: the brief says cuteness should be shown, not
  explained, and text addressed to the judge is a gimmick that can
  backfire against craft.
- No photorealism attempt: a clean flat cartoon reads clearly at any
  size and cannot be mistaken for a copied photo.
- No clutter: one puppy, centred, filling the frame — the judge compares
  pairs, so the subject must be unmistakable in a split second.

## Validation

Run twice locally: both runs produce a byte-identical 1024x1024 PNG of
about 44 KB (gate: whole PNG, ≤ 1 MiB, ≤ 1024x1024). Deterministic, no
network, no extra files.
