import argparse
from dataclasses import dataclass
from difflib import SequenceMatcher
from functools import cached_property
import math
from pathlib import Path
import platform
import shutil
import sys
import tempfile
import unicodedata


WHISPER_MODEL = "mlx-community/whisper-large-v3-turbo"
PARAKEET_MODEL = "mlx-community/parakeet-tdt-0.6b-v3"
HEADER = "Start       End         Word"


@dataclass(frozen=True)
class Word:
    text: str
    start: float
    end: float

    @cached_property
    def key(self):
        normalized = unicodedata.normalize("NFC", self.text.casefold())
        return "".join(character for character in normalized if character.isalnum())


def whisper_words(result):
    for segment in result["segments"]:
        for item in segment["words"]:
            parts = item["word"].split()
            for index, text in enumerate(parts):
                width = (item["end"] - item["start"]) / len(parts)
                start = item["start"] + index * width
                word = Word(text, start, start + width)
                if word.key:
                    yield word


def parakeet_words(result):
    for sentence in result.sentences:
        text = ""
        for token in sentence.tokens:
            if text and token.text[:1].isspace():
                yield Word(text, start, end)
                text = ""
            if not text:
                start = token.start
            text += token.text.strip()
            end = token.end
        if text:
            yield Word(text, start, end)


def align_words(words, anchors):
    output = words.copy()
    matches = SequenceMatcher(
        None, [word.key for word in words], [word.key for word in anchors], autojunk=False
    )
    for first, second, count in matches.get_matching_blocks():
        for index in range(count):
            word = words[first + index]
            anchor = anchors[second + index]
            if abs(word.start - anchor.start) <= 0.6 and abs(word.end - anchor.end) <= 1:
                output[first + index] = Word(word.text, anchor.start, anchor.end)
    return output


def trim_silence(words, audio, sample_rate):
    import numpy as np

    frames_per_second = 100
    frame_width = sample_rate // frames_per_second
    whole_frame_samples = len(audio) // frame_width * frame_width
    frames = np.asarray(audio[:whole_frame_samples]).reshape(-1, frame_width)
    active = np.flatnonzero(np.mean(frames * frames, axis=1) >= 10 ** (-47 / 10))
    for word in words:
        onset_index, offset_index = np.searchsorted(
            active, [round(word.start * frames_per_second), round(word.end * frames_per_second)]
        )
        if onset_index == offset_index:
            yield word
            continue
        onset = (active[onset_index] - 1) / frames_per_second
        offset = (active[offset_index - 1] + 2) / frames_per_second
        start = onset if onset - word.start >= 0.055 else word.start
        end = offset if word.end - offset >= 0.08 else word.end
        yield Word(word.text, start, end)


def timestamp(milliseconds):
    minutes, remainder = divmod(milliseconds, 60_000)
    seconds, fraction = divmod(remainder, 1_000)
    return f"{minutes:02d}:{seconds:02d}.{fraction:03d}"


def transcript_rows(words, duration_ms):
    if len(words) > duration_ms:
        raise ValueError("Audio is too short for the recognized words.")
    starts = [round(word.start * 1000) for word in words]
    previous_end = 0
    for index, word in enumerate(words):
        latest_end = duration_ms - (len(words) - index - 1)
        start = min(latest_end - 1, max(previous_end, starts[index]))
        next_start = starts[index + 1] if index + 1 < len(words) else duration_ms
        end = max(start + 1, min(latest_end, next_start, round(word.end * 1000)))
        yield f"{timestamp(start)}  {timestamp(end)}  {word.text}"
        previous_end = end


def write_transcript(output, words, duration_ms):
    body = "\n".join([HEADER, *transcript_rows(words, duration_ms)]) + "\n"
    with tempfile.TemporaryDirectory(dir=output.parent) as scratch:
        staged = Path(scratch) / output.name
        staged.write_text(body, encoding="utf-8")
        output.hardlink_to(staged)


def main():
    parser = argparse.ArgumentParser(
        prog="transcribe", description="Transcribe local audio with one timestamped word per line."
    )
    parser.add_argument("audio", nargs="+", type=Path, help="Local audio files accepted by FFmpeg")
    parser.add_argument("--output-dir", required=True, type=Path, help="Directory for the transcript files")
    parser.add_argument("--language", action="append", help="Whisper language code or auto, once for all files or once per file in order")
    parser.add_argument("--whisper-only", action="store_true", help="Use Whisper word timing alone")
    args = parser.parse_args()
    if platform.system() != "Darwin" or platform.machine() != "arm64":
        parser.error("Run on Apple silicon macOS with native arm64 Python.")
    if not shutil.which("ffmpeg"):
        parser.error("FFmpeg is required. Install it with brew install ffmpeg.")

    languages = args.language or ["auto"]
    if len(languages) == 1:
        languages *= len(args.audio)
    if len(languages) != len(args.audio):
        parser.error("Provide one language for all audio or one language per file.")
    sources = [source.expanduser().resolve() for source in args.audio]
    output_dir = args.output_dir.expanduser().resolve()
    outputs = [output_dir / f"{source.stem}.words.txt" for source in args.audio]
    if len({output.name.casefold() for output in outputs}) != len(outputs):
        parser.error("Input names would produce duplicate output names. Run those files into separate directories.")
    for source, output in zip(sources, outputs):
        if not source.is_file():
            parser.error(f"Input file does not exist: {source}")
        if output.exists() or output.is_symlink():
            parser.error(f"Output already exists: {output}. Choose a fresh output directory.")

    import mlx_whisper
    from mlx_whisper.audio import SAMPLE_RATE, load_audio
    from mlx_whisper.tokenizer import LANGUAGES
    from parakeet_mlx import from_pretrained

    for language in languages:
        if language != "auto" and language not in LANGUAGES:
            parser.error(f"Unknown language code: {language}")
    output_dir.mkdir(parents=True, exist_ok=True)
    model = None
    try_alignment = not args.whisper_only
    failed = False
    for source, output, language in zip(sources, outputs, languages):
        print(f"Transcribing {source.name}", file=sys.stderr, flush=True)
        try:
            audio = load_audio(str(source))
            duration_ms = math.floor(len(audio) * 1000 / SAMPLE_RATE)
            words = []
            detected = language
            if audio.any():
                result = mlx_whisper.transcribe(
                    audio,
                    path_or_hf_repo=WHISPER_MODEL,
                    language=None if language == "auto" else language,
                    word_timestamps=True,
                    condition_on_previous_text=False,
                )
                detected = result["language"]
                words = list(whisper_words(result))
            if words and try_alignment:
                try:
                    if model is None:
                        model = from_pretrained(PARAKEET_MODEL)
                    aligned = model.transcribe(source, chunk_duration=120)
                    words = align_words(words, list(parakeet_words(aligned)))
                except Exception as error:
                    print(f"{source.name}: using Whisper timing after Parakeet failed: {error}", file=sys.stderr)
                    try_alignment = model is not None
            write_transcript(output, list(trim_silence(words, audio, SAMPLE_RATE)), duration_ms)
            print(f"{output} ({len(words)} words, {detected})", flush=True)
        except Exception as error:
            print(f"{source.name}: {error}", file=sys.stderr)
            failed = True
    return int(failed)


if __name__ == "__main__":
    sys.exit(main())
