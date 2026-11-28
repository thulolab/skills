# Playback and session

Step 6 of [SKILL.md](SKILL.md). HIG statements are quoted from "Playing audio" as fetched 2026-11-28. Re-read the page when the task changes the audio session.

## Audio session

- In silent mode a device plays only audio people explicitly start, such as media playback and alarms. People want to silence nonessential sounds: keyboard clicks, sound effects, game soundtracks, audible feedback.
- Effects use the ambient category with mix-with-others. It follows the silent switch and mixes with other apps.
- Reading, spoken audio and media use the playback category with the spoken-audio mode. It ignores the silent switch and keeps playing in the background.
- After reading ends, return to ambient with mix-with-others. Olivet does this in SoundPlayer and ReadingContent.
- Start a session when ready to play, since starting one silences other sources such as a car radio.
- Adjust levels in the files, never the overall volume. Olivet plays every cue at volume 1.0.
- Permit rerouting to headphones, AirPods and the car.

## Switches

- Sounds have their own settings switch. Haptics have another, owned by `thulolab-swiftui`.
- New players start with sound on once the ledger is complete. A saved state with no key decodes as off, so existing players see no change.
- When the app offers a Focus filter, the filter mutes cues.
- Keep the app fully playable with both off.

## Haptic pairing

Haptic vocabulary, the off switch and the never-fire list live in `thulolab-swiftui` (HAPTICS.md). Pair a cue with its haptic on the same frame as the cue attack, and match the haptic's intensity to the cue's level: a soft tick with a selection tick, a finish with a success.

## What stays unverified in a simulator

Haptics and phone-speaker playback cannot be checked in a simulator. Mark them unverified in the PR until the ledger has a row from a real device. Call the Skill tool with `argent-ios-device-interact` to drive the app on a cabled phone while the user listens.
