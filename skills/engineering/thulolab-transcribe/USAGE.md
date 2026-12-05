# Run word-by-word transcription

## Prerequisites

- An Apple silicon Mac running macOS natively, with `uv` and FFmpeg on `PATH`.
- Readable local audio files in a format FFmpeg can decode and a writable output location.
- Internet access and several gigabytes of free disk space for the first run. The launcher provisions Python 3.12 and the MLX packages. Model weights are cached locally. Transcription processes the audio on your Mac.

## Invoke the skill

Make the skill folder available to your agent through its skill installer or point the agent to [SKILL.md](SKILL.md).

Invoke `$thulolab-transcribe` and attach the recordings or provide their paths. Include the spoken language for each recording and the output destination if you have a preference.

## Run from a terminal

Run the [launcher](scripts/transcribe) from wherever the skill is installed. Pass one or more local audio paths and specify the destination with `--output-dir`. Use `--help` for the full syntax.

Omit `--language` to detect the language separately for each file. Pass it once for a batch that shares a language or once per file in the same order as the inputs.

Each input produces `<stem>.words.txt` with `Start`, `End`, and `Word` columns. Times are estimates relative to the beginning of that file and written as `MM:SS.mmm`. Review word boundaries and spelling when using the output for captions or edits. Word grouping follows Whisper and can vary for languages written without spaces.

Choose a fresh destination for a rerun. The script preserves existing transcripts and rejects duplicate output names. If a file is silent or no speech is recognized, its transcript contains only the header. If a clean recording produces unexpected text, rerun it with the spoken language specified and review that part of the audio.

Whisper supplies the words and initial timestamps. Matching Parakeet words refine the timing where the models agree. Use `--whisper-only` if Parakeet is unavailable or unsuitable for the spoken language.
