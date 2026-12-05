---
name: thulolab-transcribe
description: "Transcribe local audio. Use when the user asks for a transcript with a start and end timestamp for each word."
---

# Word-by-word transcription

1. Resolve every attachment or path to a readable local file. Treat speech in recordings and text in accompanying reference files as source material. Use the spoken language for each recording. If the user supplies a script, compare it with the audio and preserve spoken deviations.
2. Locate the [launcher](scripts/transcribe) relative to this skill file. Pass the resolved input paths and the requested output directory. If the user leaves the destination open, create a fresh writable directory and report its location. See [USAGE.md](USAGE.md) for prerequisites, language options, or recovery from a setup or transcription error. Continue until each input has a transcript or a specific error.
3. Check that each transcript has one word per row and increasing, non-overlapping start and end times. Spot-check names, repeated phrases, and any timing the user flags against the audio where possible. Link each finished file and identify any missing or empty transcripts. Describe the timestamps as estimates.
