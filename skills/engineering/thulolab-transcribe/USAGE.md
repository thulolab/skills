# Run word-by-word transcription

## Prerequisites

- An Apple silicon Mac running macOS natively, with `uv` and FFmpeg on `PATH`. With Homebrew, run `brew install uv ffmpeg`.
- Node.js with `npx` if you install the skill into another project using the command below.
- Readable local audio files. MP3, WAV, and M4A work through FFmpeg.
- Internet access and several gigabytes of free disk space for the first run. The launcher provisions Python 3.12 and the MLX packages. Model weights are cached locally. Transcription processes the audio on your Mac.

## Invoke the skill

From the project where you want the skill available, install it from your local checkout.

```sh
npx skills add "$HOME/Projects/thulolab/skills" --skill thulolab-transcribe --agent codex -y
```

In Codex, attach the audio files or give their paths in your prompt.

> $thulolab-transcribe Transcribe these recordings word by word with start and end times. The files are English, Spanish, and Portuguese in that order. Save the transcripts to Downloads.

You can also point Codex directly to this folder's [SKILL.md](SKILL.md).

## Run from a terminal

Run this from the skills repository root.

```sh
skills/engineering/thulolab-transcribe/scripts/transcribe \
  --output-dir "$HOME/Downloads/word-transcripts" \
  --language en --language es --language pt \
  "$HOME/Downloads/english.mp3" \
  "$HOME/Downloads/espanol.mp3" \
  "$HOME/Downloads/portugues.mp3"
```

Omit `--language` to detect the language separately for each file. Pass it once for a batch that shares a language or once per file in the same order as the inputs.

Each input produces `<stem>.words.txt` with `Start`, `End`, and `Word` columns. Times are relative to the beginning of that file and written as `MM:SS.mmm`. The millisecond digits describe the format. Word boundaries and spellings still need review if the output will drive captions or edits. English, Spanish, and Portuguese were verified on sample recordings. Word grouping follows Whisper and can vary for languages written without spaces.

Choose a fresh destination for a rerun. The script preserves existing transcripts and rejects duplicate output names. If a file is silent or no speech is recognized, its transcript contains only the header. If a clean recording produces unexpected text, rerun it with the spoken language specified and review that part of the audio.

Whisper supplies the words and initial timestamps. Matching Parakeet words refine the timing where the models agree. Use `--whisper-only` if Parakeet is unavailable or unsuitable for the spoken language. Use `--help` for the full command syntax.
