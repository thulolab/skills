# Design and generate

Steps 2 and 3 of [SKILL.md](SKILL.md). The numbers are olivet's shipped set (Tools/sounds in the olivet repo), kept as starting defaults. Where a number comes from olivet's own README rather than Apple, it says house default.

## Choose the scale

Estimate the key of every music bed the app plays (a chromagram per track; olivet's `Tools/sounds/estimate_key.py` is the precedent). Choose the scale whose notes fit inside the most beds.

Olivet's five beds sit in F, A minor, E flat, A flat and E. It chose C major pentatonic (C D E G A, the same notes as A minor pentatonic). All five notes sit inside F major, so no order of notes clashes with itself, and over the other three beds a quiet pentatonic bell passes as colour. Listen once over every bed before accepting the choice.

## Cue roles and starting values

| Role | Olivet cue | Length | Content | Target momentary max |
| --- | --- | --- | --- | --- |
| tick | one marimba note per gesture step | 105 ms | C5 (523 Hz) up to E6, eight notes, wraps after the eighth | -37.0 LUFS, every tick matched |
| hint | soft glow | 1.1 s | bell on G5, then D6 0.14 s later | -25.7 LUFS |
| chime | word found | 0.95 s | bells G4 C5 E5, last note rings | -22.7 LUFS |
| finish | puzzle complete | 1.5 s | C5 E5 G5 A5 C6, then a C major chord | -20.7 LUFS |

- Targets come from this table. A rival's Mmax measured from a screen recording sits on that recording's own level scale, so a rival row sets only spacing and shape between cues (Wait Upon's first lamp set copied Opal's absolute numbers and the owner heard nothing).
- Order: ticks quietest, then hint, chime, finish. The finish sits 2 dB over the chime.
- A wrong action stays silent.
- A single 105 ms tick reads about 16 dB under the chime on the momentary measure, because it fills a fraction of the 400 ms window. A run of two or three ticks adds about 4 dB. Olivet kept the balance; judge it by ear in step 5.
- Peaks stay at most -6 dBFS. Olivet's loudest, the finish, peaks at -8.4.

## Recipe (house defaults)

- Ticks: a sine at the note plus one quiet partial an octave up at 0.10 of the amplitude, fast exponential decay.
- Bells: sines at exactly 1x, 2x and 3x the note, the upper two dying faster. Exact harmonics sound smooth; olivet's first bell used 2.76x and 5.4x partials and rated rough.
- Slow attacks. Measured 10 to 90 percent rise: ticks 9 to 10 ms, chimes 21 to 29 ms. The first ticks rose in 3 ms and read as clicks.
- Keep the main energy between 400 Hz and 2 kHz. Phone speakers cut below about 300 Hz and ageing ears lose highs.
- Keep the 2.5 to 5 kHz band at least 26 dB under the body. The ear is most sensitive and tires fastest around 2 to 5 kHz.
- Low-pass each file at 5 kHz. Fade to exactly zero at both ends.
- Add a short dark room: a decaying noise tail kept under 1.8 kHz, mixed in quietly.
- Scale each file to a peak chosen from the loudness measurement, so the file carries its level. The player then plays at volume 1.0.
- Claims about 432 Hz or 528 Hz are not backed by listening studies. Choose notes for the scale and the beds.

## Generator rules

- One script, numpy only, no randomness without a fixed seed. Constants for each cue's peak at the top.
- Names carry the meaning and the file holds zero comments and docstrings: the repo check bans comments in every language, Python included, and fails the Xcode build phase.
- Write 16-bit mono WAV at 44.1 kHz.
- Render, then run the gate (step 4), then adjust the peak constants from the measured Mmax.

## Playback shape

- Preload every cue when the screen that uses them opens.
- Two players per rapid-fire cue, taken in turns, so a fast drag never cuts a tick off.

## Music beds and video

- Gate candidate beds per 20 second window before using one: loudness swing under 3.2 LU, drift under 2 LU, sharp onsets under 1 per second, centroid under 2 kHz, share above 6 kHz under 1 percent, window loudness range under 3.5 LU. `measure` reports sharp onsets, centroid, share above 6 kHz and LRA; cut windows with `ffmpeg -ss <start> -t 20`. Read swing and drift from `ffmpeg -i <file> -af ebur128=framelog=info -f null -`.
- Video mix: music scaled to -24 LUFS integrated on its own (an -18 first mix read about 6 dB too loud), app cues on top at file level, true peak at most -1.5 dBTP (video mix ceiling, not the cue gate), AAC 192 kbps stereo 48 kHz, 0.7 s fade in, 1.2 s fade out, video stream copied untouched.
- Store product page videos stay silent.
- Keep a CREDITS.md with each track's source and licence. A royalty-free track can still draw a false copyright claim on video platforms.
