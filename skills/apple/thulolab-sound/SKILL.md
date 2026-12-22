---
name: thulolab-sound
description: "Sound for Apple apps: study rivals, design, generate, gate by measurement, sign off by ear. Use when adding or changing sound effects, adding music or a soundtrack, or choosing an audio session category."
---

Sound ships through a measured gate and a human ear, in that order. The gate catches what numbers can catch; the ledger records the listening that numbers cannot replace (a set can pass every synthesis check and the owner still asks for 4 dB less).

Run the script with `uv run --with numpy python -I <this folder>/scripts/sound_gate.py <command>`. It needs `ffmpeg` and `uv`. The system pythons carry no numpy, so `uv` supplies it.

## Steps

1. **Study the market.** Measure how rival apps sound, from recordings the user makes on their own device and from public store pages and reviews. Method and legal line in [STUDY.md](STUDY.md). Done when `sound/STUDY.md` in the app repo holds one measured row per rival cue plus review evidence, and ends with one sentence on where this app should sit (quieter, softer, rarer).
2. **Design the set.** Choose one scale against the app's music beds, name each cue's role (tick, chime, hint, finish, others), and give every cue a target loudness. Recipes and starting defaults in [DESIGN.md](DESIGN.md). Done when a table lists every cue with role, length, pitch content and target momentary LUFS, and the scale choice names the reason.
3. **Generate or record.** Tones (ticks, bells, chimes) come from one deterministic generator (numpy only) in the repo, recipe in [DESIGN.md](DESIGN.md). Physical events (a match, fire, paper, a door) come from CC0 recordings, recipe in [RECORDED.md](RECORDED.md). Done when two generator runs give byte-identical files and every recorded file has a row in the repo's `sound/RECORDED.md`.
4. **Gate by measurement.** Copy [assets/gate-profile.json](assets/gate-profile.json) into the repo, set its `assign` list to the repo's file names, then run `gate`. Numbers and what to change on each failure in [GATE.md](GATE.md). Make the spectrogram sheet and open it with Read. Done when `gate` exits 0 and the sheet shows none of the three patterns in [GATE.md](GATE.md#spectrogram-review).
5. **Sign off by ear.** The user listens on a phone speaker and writes one row per file into `sound/LISTENING-LEDGER.md`, from [assets/LISTENING-LEDGER.md](assets/LISTENING-LEDGER.md). Each row carries the file's sha256 prefix, so any edit to a file voids its row. Done when `ledger` exits 0. Until then ship with sounds off by default. Only the user's own words add an `approved` row; an agent writes `pending` rows only.
6. **Wire playback.** Audio session, silent switch, settings toggle, Focus and haptic pairing in [SESSION.md](SESSION.md); the haptics themselves belong to `thulolab-swiftui`. Done when the silent switch mutes effects on a device and the settings toggle mutes them in the app. When the app's website plays the game too, wire it from [WEB.md](WEB.md).

## Change rule

A changed or added file returns to step 4. A changed profile needs the user's yes and a line in the ledger saying why.

## Neighbours

- Call the Skill tool with `thulolab-ship` before release; its step 5 accepts an incomplete ledger only when sounds are off by default.
- Call the Skill tool with `thulolab-swiftui` for haptics (HAPTICS.md) and Reduce Motion behaviour inside views.
- Call the Skill tool with `thulolab-state-machines` when the pitch or cue choice is a rule over events (a rising tick is a pure state enum with a unit test).
