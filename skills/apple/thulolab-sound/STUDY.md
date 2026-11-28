# Market study of rival sound

Step 1 of [SKILL.md](SKILL.md). Goal: know where rivals sit on loudness, brightness, attack and tempo before choosing where this app sits.

## What is allowed

- Recordings the user makes on their own device while playing the rival apps.
- Public store pages: screenshots, descriptions, preview videos, ratings and review text.
- Never decrypt, dump or unpack another app's binary or bundle to get its sound files. The measured recording is the evidence.

## Procedure

1. Pick three to five rivals from the store search for the app's main phrases. Call the Skill tool with `thulolab-aso` when the app has a rival list already.
2. The user records each rival on one device, at one fixed volume, silent switch off, in a quiet room. Screen recording that includes app audio works; confirm the file has an audio stream with `ffprobe -v error -show_streams -select_streams a <file>`. Cover every cue type: a gesture step, a success, a hint, a finish, and the music bed if there is one.
3. Keep recordings out of git. They are third-party audio. Commit only the measured table.
4. Cut each cue into its own file with `ffmpeg -ss <start> -t <length> -i <recording> -ac 1 <cue>.wav`. Cut a 20 second stretch of music for beds.
5. Measure: `uv run --with numpy python -I scripts/sound_gate.py measure --pad 1 cue-*.wav` for cues, and without `--pad` for music beds and whole recordings. Add `--json` to keep the numbers.
6. Compare cues inside each rival against each other (tick to success gap in LU, success to finish gap), because the recording chain changes the absolute level. Absolute LUFS is comparable only between files recorded in one session.
7. Read store reviews for each rival. Search the review text for sound, music, mute, volume, annoying and relaxing, count the hits, and quote the shortest ones. Note which rivals draw complaints and what the complaint names.
8. Write `sound/STUDY.md` in the app repo.

## Columns to record

| Column | Source in `measure` | Why |
| --- | --- | --- |
| Mmax | momentary max LUFS | loudest 400 ms of the cue |
| gap | difference between cues of one app | the app's own dynamics |
| centroid | spectral centroid in Hz | brightness |
| hiBody | 2.5 to 5 kHz band against the body, dB | harshness |
| >6k% | share of energy above 6 kHz | hiss, glitter |
| atk | 10 to 90 percent rise in ms | click against bloom |
| on/s, sharp | onsets and sharp onsets per second | busyness |
| bpm | tempo from onset autocorrelation | beds only |

## Done

- Every rival has one row per cue type it has, with every column filled or marked absent.
- Each review quote carries the store, rating and date.
- The last line names where this app sits and which two numbers it will beat.
