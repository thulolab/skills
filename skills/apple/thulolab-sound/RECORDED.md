# Recorded sources

Step 3 of [SKILL.md](SKILL.md) for physical events. Wait Upon's lamp lighting is the precedent: the synth set passed the gate and the owner heard "a game"; CC0 recordings of a match, a wick and a fire whoosh were picked on the first listen.

## Find

- Search Freesound with the licence filter set to Creative Commons 0. Note each sound's id, title and author. CC BY needs a credit line in CREDITS.md; any NC licence never ships.
- The owner downloads the files, since the site needs a sign-in. Put each source in its own empty folder under `.logs/sound-sources/` (git-ignored). Commit only the cut, processed file.
- Sound comes from licensed libraries only, never from another app's bundle or a rival's recording.

## Cut takes

- Find two or three candidate windows per cue with `measure --pad 1`, render each as a take (A, B, C) and send all takes for every cue to the owner in one message. The owner picks; one take per round costs a round per take.
- Chain each take with ffmpeg: mono at 44.1 kHz, trim to the window, high-pass at 80 Hz, low-pass at the role's top, fade in 2 ms and out at least 30 ms to exact zero, a limiter when the cue must sit louder than its peak allows, then scale to the role's target.
- Write `sound/RECORDED.md` in the app repo with one row per shipped file: source id, title, author, licence, window, and the chain.

## Gate

Real fire and matches fail the tonal limits (centroid, roughness, band ratio, energy above 8 kHz) that suit synth bells. Give each recorded role its own overrides in the repo's profile, with the owner's yes and a ledger line naming the reason. Peak, edges and role order keep the house values.
