# Editorial rules for the nine (and everything after)

Main's rule from 31 Dec 2026, verbatim in substance: YouTube's inauthentic-content policy makes
the same situation over and over, on a generic template, ineligible to monetize. Nine videos on
one skeleton with one generated voice is exactly that shape. So:

1. **Vary the structure, not just the topic.** Every episode changes the shape: a different
   opening, a different way the payoff lands, a different scene count. Ep1-4 were eight scenes,
   hook, mechanism, numbers, twist, reassurance, close, with the character standing left and
   pointing right. From ep5 that is the exception, not the default.
2. **Every fact sourced.** Fact sheet before script, do-not-claim list, sources in the report.
   Original argument, not a list of facts.
3. **One a day.** Do not publish the nine back to back.

## What "different shape" means in practice
- Scene count: 5, 6, 7, 9 - whatever the story needs, not always 8.
- Opening: a question, a sound, a countdown, a false statement corrected, a viewer's own
  experience narrated back at them, a single object on screen for two seconds.
- Payoff: a number, a reversal, a "so what", a challenge to the viewer, a quiet line.
- Layout: character right and pointing left, character absent for a beat, full-frame diagram,
  split screen, labels on one side only.
- Rhythm: some episodes fast cut every 6 seconds, some hold one image for 20.

## Audio gate (unchanged, hard)
-14 LUFS integrated, true peak -1 dBTP, no clipping, no dead air head or tail, no hiss.
scripts/audio_gate.py refuses a file that fails; every paragraph and every final cut goes through it.
