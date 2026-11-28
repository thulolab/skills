# Gate

Step 4 of [SKILL.md](SKILL.md). The gate measures; it never listens.

## Commands

```
uv run --with numpy python -I scripts/sound_gate.py gate <sounds-dir> --profile <repo>/sound/gate-profile.json
uv run --with numpy python -I scripts/sound_gate.py sheet <out.png> <sounds-dir>/*.wav
uv run --with numpy python -I scripts/sound_gate.py ledger <sounds-dir> sound/LISTENING-LEDGER.md
uv run --with numpy python -I scripts/sound_gate.py measure --pad 1 <file>...
```

Every command decodes through ffmpeg to mono at 44.1 kHz, so wav, caf, m4a, mp3 and phone recordings all work. `--json` on `gate` and `measure` prints the numbers for a log. Pass the profile path through `--profile`; without it the gate reads this skill's [assets/gate-profile.json](assets/gate-profile.json).

## Starting defaults

Role is chosen from the file name by the profile's `assign` list, first match wins. A file that matches no role fails. Rename the patterns to the repo's file names.

| Check | tick | hint | chime | finish |
| --- | --- | --- | --- | --- |
| Momentary max, LUFS (file padded to 1 s) | -38.5 to -35.5 | -27.2 to -24.2 | -24.2 to -21.2 | -22.2 to -19.2 |
| Length | 120 ms | 1.6 s | 1.6 s | 1.6 s |
| Attack, 10 to 90 percent | 7 to 14 ms | 18 to 32 ms | 18 to 32 ms | 18 to 32 ms |

Every role also meets these:

| Check | Limit |
| --- | --- |
| Sample peak | at most -6 dBFS (olivet's gate) |
| True peak | at most -6 dBTP (starting default of this skill, olivet gated sample peak only) |
| Energy above 8 kHz | at most -50 dB under the whole file |
| First and last sample | within 0.001 of zero |
| 2.5 to 5 kHz band against the louder of the 250 to 1000 Hz and 1 to 2.5 kHz bands | at most -25.5 dB |
| Roughness, Plomp-Levelt, worst 250 ms frame | at most 0.075 |
| Spectral centroid | 500 to 1400 Hz |
| Role order | mean Mmax rises tick, hint, chime, finish |

Where the numbers come from. Olivet's point values are -37.0, -25.7, -22.7 and -20.7 LUFS; the profile's plus or minus 1.5 LU range around each is a tolerance this skill chose. The band limit is olivet's 26 dB with 0.5 dB of measurement slack, because olivet's tick-8 measures -26.0. The roughness limit is olivet's 0.07 with slack, because its finish measures 0.068. The true-peak ceiling and the centroid range are the skill's choices from olivet's measured spread (525 to 1322 Hz).

Checked on olivet's shipped set, read only: all eleven files pass, and the measured Mmax, centroid and band numbers match olivet's own README to 0.1.

## When a check fails

| Failure | Change |
| --- | --- |
| Momentary max out of range | scale that cue's peak constant in the generator, regenerate |
| Role order | lower the louder neighbour, not the quieter one |
| Attack too short | lengthen the rise envelope in the recipe |
| 2.5 to 5 kHz band | remove the partial near 4x the pitch, lower the low-pass corner |
| Roughness | make partials exactly harmonic, space chord notes further apart |
| Centroid | move the note content toward 400 Hz to 2 kHz |
| Edges | extend the fade to exact zero |
| Peak | lower the file, then re-measure Mmax |

Change the recipe, not the profile. A profile edit needs the user's yes.

## Spectrogram review

Open the sheet with Read. Each file shows its notes and octave partial as the only bright lines. Anything bright between 2.5 and 5 kHz, a broadband smear at the start, or a note that stops without a taper sends the file back to step 3.

## Ledger check

`ledger` lists every audio file whose sha256 prefix and `approved` verdict are not in the ledger and prints a ready row for each. It exits 1 until none are missing.
